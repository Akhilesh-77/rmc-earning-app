import { NextRequest, NextResponse } from "next/server";
import {
  getAdminRole,
  getRequestUser,
  hasAdminPermission,
} from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * RBAC-protected operational user records endpoint for Admin Console.
 * Never returns plaintext passwords, tokens, secret keys, or full payment details.
 */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  const role = await getAdminRole(user);
  if (!hasAdminPermission(role, ["support_agent", "compliance_reviewer", "finance_admin"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ users: [], total: 0, mode: "unconfigured" });
  }

  const search = request.nextUrl.searchParams.get("q")?.trim() || "";
  const status = request.nextUrl.searchParams.get("status")?.trim() || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(10, Number(request.nextUrl.searchParams.get("limit") || "25")));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("profiles")
    .select(
      "user_id, member_code, email, email_verified, full_name, phone_optional, phone_verified, account_status, kyc_status, created_at, last_login_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (status) {
    query = query.eq("account_status", status);
  }
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,email.ilike.%${search}%,member_code.ilike.%${search}%`
    );
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
  }

  await supabase.from("audit_logs").insert({
    actor_user_id: user?.uid || null,
    actor_role: role,
    action: "admin_viewed_users",
    entity_type: "profiles",
    metadata: { page, pageSize, hasSearch: Boolean(search) },
  });

  return NextResponse.json({
    users: data || [],
    total: count || 0,
    page,
    pageSize,
    mode: "live",
  });
}
