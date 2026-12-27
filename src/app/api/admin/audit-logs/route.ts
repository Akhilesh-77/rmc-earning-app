import { NextRequest, NextResponse } from "next/server";
import {
  getAdminRole,
  getRequestUser,
  hasAdminPermission,
} from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  const role = await getAdminRole(user);
  if (!hasAdminPermission(role, ["finance_admin", "compliance_reviewer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ logs: [], mode: "unconfigured" });
  }

  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, actor_user_id, actor_role, action, entity_type, entity_id, reason, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "Failed to load audit logs." }, { status: 500 });
  }

  return NextResponse.json({ logs: data || [], mode: "live" });
}
