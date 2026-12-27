import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAdminRole,
  getRequestUser,
  hasAdminPermission,
} from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const bulkRowSchema = z.object({
  sponsorName: z.string().trim().min(2).max(100),
  title: z.string().trim().min(3).max(140),
  category: z.string().trim().min(2).max(60).default("Brand Clip"),
  videoUrl: z.string().trim().url("Valid HTTPS video URL required."),
  posterUrl: z.string().trim().url().optional().or(z.literal("")),
  durationSeconds: z.number().int().min(5).max(180).default(20),
  minWatchSeconds: z.number().int().min(3).max(180).default(15),
  rewardPaise: z.number().int().min(0).max(500000).default(0),
  totalBudgetPaise: z.number().int().min(0).max(1000000000).default(0),
  requiredPlanId: z.string().nullable().optional(),
  isFunded: z.boolean().default(false),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
});

const bulkPayloadSchema = z.object({
  campaigns: z.array(bulkRowSchema).min(1).max(500),
});

/**
 * RBAC-protected bulk video campaign importer (supports 300+ licensed ImageKit URLs at once).
 */
export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  const role = await getAdminRole(user);
  if (!hasAdminPermission(role, ["campaign_admin"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bulkPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid bulk import payload." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase service role is not configured yet." },
      { status: 503 }
    );
  }

  const stamp = Date.now().toString(36);
  const rows = parsed.data.campaigns.map((c, idx) => ({
    slug: `${c.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40)}-${stamp}-${idx}`,
    sponsor_name: c.sponsorName,
    title: c.title,
    description: `${c.sponsorName} licensed video campaign`,
    category: c.category,
    video_url: c.videoUrl,
    poster_url: c.posterUrl || null,
    duration_seconds: c.durationSeconds,
    min_watch_seconds: c.minWatchSeconds,
    reward_per_completion_paise: c.rewardPaise,
    total_budget_paise: c.totalBudgetPaise,
    required_plan_id: c.requiredPlanId || null,
    status: c.status,
    is_funded: c.isFunded,
    created_by: user?.uid || null,
  }));

  const { data, error } = await supabase
    .from("campaigns")
    .insert(rows)
    .select("id");

  if (error) {
    return NextResponse.json(
      { error: "Bulk import failed. Check URLs and database schema." },
      { status: 500 }
    );
  }

  await supabase.from("audit_logs").insert({
    actor_user_id: user?.uid || null,
    actor_role: role,
    action: "campaigns_bulk_imported",
    entity_type: "campaign",
    metadata: { count: data?.length || 0 },
  });

  return NextResponse.json(
    { ok: true, importedCount: data?.length || 0 },
    { status: 201 }
  );
}
