import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  const supabase = getSupabaseAdminClient();
  if (!supabase || !user) {
    return NextResponse.json({ notifications: [], persisted: false });
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("id, category, title, body, action_href, is_read, created_at")
    .eq("user_id", user.uid)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
  return NextResponse.json({ notifications: data || [], persisted: true });
}

export async function PATCH(request: NextRequest) {
  const user = await getRequestUser(request);
  const supabase = getSupabaseAdminClient();
  if (!supabase || !user) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    markAllRead?: boolean;
  };

  if (body.markAllRead) {
    await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", user.uid)
      .is("deleted_at", null);
    return NextResponse.json({ ok: true, persisted: true });
  }

  if (body.id) {
    await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("id", body.id)
      .eq("user_id", user.uid);
    return NextResponse.json({ ok: true, persisted: true });
  }

  return NextResponse.json({ error: "Missing id or markAllRead." }, { status: 400 });
}

export async function DELETE(request: NextRequest) {
  const user = await getRequestUser(request);
  const supabase = getSupabaseAdminClient();
  if (!supabase || !user) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const id = request.nextUrl.searchParams.get("id");
  const all = request.nextUrl.searchParams.get("all") === "true";
  const now = new Date().toISOString();

  if (all) {
    await supabase
      .from("notifications")
      .update({ deleted_at: now })
      .eq("user_id", user.uid)
      .is("deleted_at", null);
    return NextResponse.json({ ok: true, persisted: true });
  }

  if (id) {
    await supabase
      .from("notifications")
      .update({ deleted_at: now })
      .eq("id", id)
      .eq("user_id", user.uid);
    return NextResponse.json({ ok: true, persisted: true });
  }

  return NextResponse.json({ error: "Provide id or all=true." }, { status: 400 });
}
