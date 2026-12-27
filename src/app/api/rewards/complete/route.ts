import { NextRequest, NextResponse } from "next/server";
import { rewardCompletionSchema } from "@/lib/validation/schemas";
import { getRequestUser } from "@/lib/auth/session";
import { verifyAndCreditCampaignReward } from "@/lib/rewards/engine";
import { checkRateLimit, getIpPrefix } from "@/lib/security/crypto";
import { isSupabaseAdminConfigured } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const ipPrefix = getIpPrefix(request.headers.get("x-forwarded-for"));
    const limit = checkRateLimit(`reward:${ipPrefix}`, 30, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Wait a moment and try again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = rewardCompletionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reward request." },
        { status: 400 }
      );
    }

    const user = await getRequestUser(request);

    // Require authenticated user when Supabase is configured (never allow anonymous live reward credits)
    if (isSupabaseAdminConfigured() && !user) {
      return NextResponse.json(
        { error: "Please sign in to claim campaign rewards." },
        { status: 401 }
      );
    }

    const result = await verifyAndCreditCampaignReward({
      userId: user?.uid || "preview-guest",
      campaignId: parsed.data.campaignId,
      taskId: parsed.data.taskId,
      watchedSeconds: parsed.data.watchedSeconds,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not process reward request." },
      { status: 500 }
    );
  }
}
