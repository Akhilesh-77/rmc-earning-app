import { NextRequest, NextResponse } from "next/server";
import { getAdminRole, getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Server-verified identity, role & registration status endpoint.
 * Frontend uses this strictly for UI visibility & hydration; every protected API
 * enforces role and ownership checks independently on the server.
 */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({
      authenticated: false,
      uid: null,
      email: null,
      emailVerified: false,
      isAdmin: false,
      role: null,
      registrationCompleted: false,
      profile: null,
    });
  }

  const role = await getAdminRole(user);
  let registrationCompleted = false;
  let profileData: {
    memberCode: string;
    fullName: string;
    phoneOptional: string | null;
    preferredLanguage: string;
    kycStatus: string;
    accountStatus: string;
    avatarUrl: string | null;
    createdAt: string | null;
  } | null = null;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    if (role === "super_admin") {
      await supabase.from("admin_users").upsert(
        {
          user_id: user.uid,
          role: "super_admin",
          is_active: true,
          granted_by: "verified_allowlist",
        },
        { onConflict: "user_id" }
      );
    }

    const { data: row } = await supabase
      .from("profiles")
      .select(
        "member_code, full_name, phone_optional, preferred_language, registration_completed, kyc_status, account_status, avatar_url, created_at"
      )
      .eq("user_id", user.uid)
      .maybeSingle();

    if (row) {
      registrationCompleted = Boolean(
        row.registration_completed && row.phone_optional
      );
      profileData = {
        memberCode: row.member_code,
        fullName: row.full_name || "",
        phoneOptional: row.phone_optional || null,
        preferredLanguage: row.preferred_language || "en",
        kycStatus: row.kyc_status || "not_started",
        accountStatus: row.account_status || "active",
        avatarUrl: row.avatar_url || null,
        createdAt: row.created_at || null,
      };
    }
  }

  return NextResponse.json({
    authenticated: true,
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    isAdmin: Boolean(role),
    role,
    registrationCompleted,
    profile: profileData,
  });
}
