import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAdminRole,
  getRequestUser,
  hasAdminPermission,
} from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const createCampaignSchema = z.object({
  sponsorName: z.string().trim().min(2).max(100),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(1000),
  category: z.string().trim().min(2).max(60),
  videoUrl: z.string().trim().url("Enter a valid ImageKit video URL.").or(z.literal("")),
  posterUrl: z.string().trim().url().or(z.literal("")).optional(),
  durationSeconds: z.number().int().min(5).max(120).default(15),
  minWatchSeconds: z.number().int().min(3).max(120).default(10),
  rewardPaise: z.number().int().min(0).max(500000),
  totalBudgetPaise: z.number().int().min(0).max(1000000000),
  requiredPlanId: z.string().nullable().optional(),
  status: z.enum(["draft", "active", "paused", "ended", "archived"]).default("draft"),
  isFunded: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  const role = await getAdminRole(user);
  if (!hasAdminPermission(role, ["campaign_admin", "finance_admin"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ campaigns: [], mode: "unconfigured" });
  }

  const { data, error } = await supabase
    .from("campaigns")
    .select(
      "id, slug, sponsor_name, title, category, status, reward_per_completion_paise, total_budget_paise, spent_budget_paise, completed_views_count, is_funded, required_plan_id, video_url, poster_url, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(350);

  if (error) {
    return NextResponse.json({ error: "Failed to load campaigns." }, { status: 500 });
  }

  return NextResponse.json({ campaigns: data || [], mode: "live" });
}

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  const role = await getAdminRole(user);
  if (!hasAdminPermission(role, ["campaign_admin"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const json = await request.json();
  const parsed = createCampaignSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign fields." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const slug = `${parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48)}-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      slug,
      sponsor_name: parsed.data.sponsorName,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      video_url: parsed.data.videoUrl || null,
      poster_url: parsed.data.posterUrl || null,
      duration_seconds: parsed.data.durationSeconds,
      min_watch_seconds: parsed.data.minWatchSeconds,
      reward_per_completion_paise: parsed.data.rewardPaise,
      total_budget_paise: parsed.data.totalBudgetPaise,
      required_plan_id: parsed.data.requiredPlanId || null,
      status: parsed.data.status,
      is_funded: parsed.data.isFunded,
      created_by: user?.uid || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to create campaign." }, { status: 500 });
  }

  await supabase.from("audit_logs").insert({
    actor_user_id: user?.uid || null,
    actor_role: role,
    action: "campaign_created",
    entity_type: "campaign",
    entity_id: data.id,
    metadata: { title: data.title, budget_paise: data.total_budget_paise },
  });

  return NextResponse.json({ ok: true, campaign: data }, { status: 201 });
}
