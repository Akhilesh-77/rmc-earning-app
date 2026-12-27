import crypto from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { PREVIEW_CAMPAIGNS } from "@/lib/demo/data";

export interface RewardVerificationResult {
  ok: boolean;
  status:
    | "credited"
    | "already_credited"
    | "already_completed"
    | "completed_no_reward"
    | "rejected"
    | "demo_credited";
  referenceNo?: string;
  amountPaise?: number;
  message: string;
  isDemo: boolean;
}

export function validateWatchRequirement(params: {
  watchedSeconds: number;
  minWatchSeconds: number;
  isFunded: boolean;
  remainingBudgetPaise: number;
  rewardPaise: number;
}): { eligible: boolean; reason?: string } {
  if (!params.isFunded) {
    return { eligible: false, reason: "Campaign is not funded yet." };
  }
  if (params.rewardPaise <= 0) {
    return { eligible: false, reason: "No reward configured for this campaign." };
  }
  if (params.remainingBudgetPaise < params.rewardPaise) {
    return { eligible: false, reason: "Campaign reward budget is exhausted." };
  }
  if (params.watchedSeconds < params.minWatchSeconds) {
    return {
      eligible: false,
      reason: `Watch at least ${params.minWatchSeconds} seconds to qualify.`,
    };
  }
  return { eligible: true };
}

/**
 * Deterministic-per-user seeded random order for demo/preview fallback.
 * Guarantees different users see different randomized orders AND completed IDs never repeat.
 */
export function pickNextUnseenPreviewCampaign(params: {
  userId: string;
  completedIds: string[];
}) {
  const completedSet = new Set(params.completedIds);
  const eligible = PREVIEW_CAMPAIGNS.filter((c) => !completedSet.has(c.id));
  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const hashA = crypto
      .createHash("sha256")
      .update(`${params.userId}:${a.id}`)
      .digest("hex");
    const hashB = crypto
      .createHash("sha256")
      .update(`${params.userId}:${b.id}`)
      .digest("hex");
    return hashA.localeCompare(hashB);
  });

  return eligible[0];
}

export async function verifyAndCreditCampaignReward(params: {
  userId: string;
  campaignId: string;
  taskId?: string;
  watchedSeconds: number;
  idempotencyKey: string;
}): Promise<RewardVerificationResult> {
  const supabase = getSupabaseAdminClient();

  if (supabase) {
    const rpcName = params.taskId
      ? "credit_verified_campaign_reward"
      : "complete_assigned_video";
    const rpcArgs = params.taskId
      ? {
          p_user_id: params.userId,
          p_campaign_id: params.campaignId,
          p_task_id: params.taskId,
          p_task_session_id: null,
          p_idempotency_key: params.idempotencyKey,
          p_watched_seconds: params.watchedSeconds,
        }
      : {
          p_user_id: params.userId,
          p_campaign_id: params.campaignId,
          p_watched_seconds: params.watchedSeconds,
          p_idempotency_key: params.idempotencyKey,
        };

    const { data, error } = await supabase.rpc(rpcName, rpcArgs);
    if (error) {
      return {
        ok: false,
        status: "rejected",
        message: mapRpcError(error.message),
        isDemo: false,
      };
    }

    const row = data as {
      status: RewardVerificationResult["status"];
      reference_no?: string;
      amount_paise?: number;
      is_demo?: boolean;
    };

    return {
      ok: true,
      status: row.status,
      referenceNo: row.reference_no,
      amountPaise: row.amount_paise ?? 0,
      message:
        row.status === "already_credited" || row.status === "already_completed"
          ? "Already completed and processed."
          : row.status === "completed_no_reward"
            ? "Video marked completed."
            : "Reward verified and added to your ledger.",
      isDemo: Boolean(row.is_demo),
    };
  }

  // Preview/sandbox verification path when Supabase is not configured locally
  const campaign = PREVIEW_CAMPAIGNS.find((c) => c.id === params.campaignId);
  if (!campaign) {
    return {
      ok: false,
      status: "rejected",
      message: "Campaign not found.",
      isDemo: true,
    };
  }

  if (!campaign.isFunded || campaign.rewardPaise <= 0) {
    return {
      ok: true,
      status: "completed_no_reward",
      amountPaise: 0,
      message: "Preview clip marked completed (informational, no reward).",
      isDemo: true,
    };
  }

  const check = validateWatchRequirement({
    watchedSeconds: params.watchedSeconds,
    minWatchSeconds: campaign.minWatchSeconds,
    isFunded: campaign.isFunded,
    remainingBudgetPaise: campaign.remainingBudgetPaise,
    rewardPaise: campaign.rewardPaise,
  });

  if (!check.eligible) {
    return {
      ok: false,
      status: "rejected",
      message: check.reason || "Campaign requirements not met.",
      isDemo: true,
    };
  }

  const refSuffix = crypto
    .createHash("sha256")
    .update(params.idempotencyKey)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();

  return {
    ok: true,
    status: "demo_credited",
    referenceNo: `DEMO-RW-${refSuffix}`,
    amountPaise: campaign.rewardPaise,
    message:
      "Demo verification passed. Connect Supabase to record real ledger entries.",
    isDemo: true,
  };
}

function mapRpcError(raw: string): string {
  if (raw.includes("campaign_not_active")) return "This campaign is not active.";
  if (raw.includes("campaign_not_funded")) return "Campaign funding is not confirmed.";
  if (raw.includes("campaign_outside_schedule")) return "Campaign is outside its active dates.";
  if (raw.includes("watch_requirement_not_met")) return "Watch requirement was not completed.";
  if (raw.includes("user_reward_limit_reached")) return "You have already earned the maximum reward for this campaign.";
  if (raw.includes("campaign_budget_exhausted")) return "Campaign reward budget has been used up.";
  return "Could not verify this reward right now.";
}
