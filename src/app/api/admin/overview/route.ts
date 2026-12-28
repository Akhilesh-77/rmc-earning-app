import { NextRequest, NextResponse } from "next/server";
import { getAdminRole, getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const role = await getAdminRole(user);
  if (!role) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      role,
      mode: "unconfigured",
      counts: {
        users: 0,
        activeMemberships: 0,
        plans: 14,
        campaigns: 0,
        pendingWithdrawals: 0,
        openTickets: 0,
        referrals: 0,
        announcements: 0,
      },
    });
  }

  const [
    users,
    memberships,
    plans,
    campaigns,
    withdrawals,
    tickets,
    referrals,
    announcements,
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase
      .from("memberships")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    supabase.from("membership_plans").select("*", { count: "exact", head: true }),
    supabase.from("campaigns").select("*", { count: "exact", head: true }),
    supabase
      .from("withdrawal_requests")
      .select("*", { count: "exact", head: true })
      .in("status", ["requested", "under_review", "processing"]),
    supabase
      .from("support_tickets")
      .select("*", { count: "exact", head: true })
      .in("status", ["open", "in_progress", "escalated"]),
    supabase
      .from("referral_attributions")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("announcements")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
  ]);

  const schemaErrorCode = users.error?.code || null;

  return NextResponse.json({
    role,
    mode: schemaErrorCode === "42P01" ? "schema_missing" : "live",
    schemaErrorCode,
    counts: {
      users: users.count || 0,
      activeMemberships: memberships.count || 0,
      plans: plans.count || 0,
      campaigns: campaigns.count || 0,
      pendingWithdrawals: withdrawals.count || 0,
      openTickets: tickets.count || 0,
      referrals: referrals.count || 0,
      announcements: announcements.count || 0,
    },
  });
}
