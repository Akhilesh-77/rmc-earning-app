import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/server";
import { pickNextUnseenPreviewCampaign } from "@/lib/rewards/engine";

/**
 * Returns the next randomized eligible unseen video for the authenticated user.
 * - Uses Supabase RPC `assign_next_eligible_video` when connected (advisory-locked against duplicates).
 * - Never repeats completed videos for the same user across devices/refreshes.
 * - Returns `{ status: 'all_completed' }` when no unseen eligible videos remain.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      completedPreviewIds?: string[];
      previewUserKey?: string;
    };

    const user = await getRequestUser(request);
    if (isSupabaseAdminConfigured() && !user) {
      return NextResponse.json(
        { error: "Please sign in to load assigned videos." },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (supabase && user) {
      const { data, error } = await supabase.rpc("assign_next_eligible_video", {
        p_user_id: user.uid,
      });

      if (error) {
        return NextResponse.json(
          { error: "Could not assign next video." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        source: "supabase",
        ...data,
      });
    }

    // Preview fallback when Supabase is not configured locally
    const nextCampaign = pickNextUnseenPreviewCampaign({
      userId: user?.uid || body.previewUserKey || "preview-guest",
      completedIds: Array.isArray(body.completedPreviewIds)
        ? body.completedPreviewIds
        : [],
    });

    if (!nextCampaign) {
      return NextResponse.json({
        ok: true,
        source: "preview",
        status: "all_completed",
        assignment: null,
        campaign: null,
      });
    }

    return NextResponse.json({
      ok: true,
      source: "preview",
      status: "assigned",
      assignment: {
        campaign_id: nextCampaign.id,
        last_position_seconds: 0,
        watch_duration_seconds: 0,
        status: "assigned",
      },
      campaign: nextCampaign,
    });
  } catch {
    return NextResponse.json({ error: "Request failed." }, { status: 400 });
  }
}
