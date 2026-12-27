import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = subSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
    }

    const user = await getRequestUser(request);
    const supabase = getSupabaseAdminClient();
    if (!supabase || !user) {
      return NextResponse.json({
        ok: true,
        persisted: false,
        note: "Sign in and configure Supabase + VAPID keys to store push subscriptions.",
      });
    }

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: user.uid,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth_key: parsed.data.keys.auth,
        user_agent: request.headers.get("user-agent")?.slice(0, 200) || null,
        is_active: true,
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return NextResponse.json({ error: "Failed to save subscription." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, persisted: true });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
