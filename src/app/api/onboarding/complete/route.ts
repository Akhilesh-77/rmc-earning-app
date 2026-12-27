import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  const body = (await request.json().catch(() => ({}))) as {
    skipped?: boolean;
    lastStep?: number;
  };

  const supabase = getSupabaseAdminClient();
  if (supabase && user) {
    await supabase.from("onboarding_progress").upsert(
      {
        user_id: user.uid,
        completed: !body.skipped,
        skipped: Boolean(body.skipped),
        last_step: Math.max(0, Number(body.lastStep || 0)),
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    return NextResponse.json({ ok: true, persisted: true });
  }

  return NextResponse.json({ ok: true, persisted: false });
}
