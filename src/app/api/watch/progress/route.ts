import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const progressSchema = z.object({
  campaignId: z.string().min(1),
  positionSeconds: z.number().int().min(0).max(600),
  watchDurationSeconds: z.number().int().min(0).max(600),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = progressSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress data." }, { status: 400 });
    }

    const user = await getRequestUser(request);
    const supabase = getSupabaseAdminClient();

    if (supabase && user) {
      const { data, error } = await supabase.rpc("save_video_progress", {
        p_user_id: user.uid,
        p_campaign_id: parsed.data.campaignId,
        p_position_seconds: parsed.data.positionSeconds,
        p_watch_duration_seconds: parsed.data.watchDurationSeconds,
      });
      if (error) {
        return NextResponse.json({ error: "Failed to save progress." }, { status: 500 });
      }
      return NextResponse.json({ ok: true, persisted: true, data });
    }

    return NextResponse.json({ ok: true, persisted: false });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
