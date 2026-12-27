import { NextRequest } from "next/server";
import {
  getSupabaseAdminClient,
  getSupabaseAnonServerClient,
} from "@/lib/supabase/server";
import type { AdminRole } from "@/types/domain";

export interface AuthenticatedContext {
  uid: string;
  email: string;
  emailVerified: boolean;
  isDemoSession: boolean;
}

export function getAdminAllowlistEmails(): string[] {
  const raw = process.env.ADMIN_EMAIL_ALLOWLIST || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Resolves the authenticated caller strictly from Supabase Auth JWT
 * (Authorization Bearer token or HttpOnly `rmc_sb_token` cookie).
 * Never trusts client-supplied user IDs.
 */
export async function getRequestUser(
  request: NextRequest
): Promise<AuthenticatedContext | null> {
  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const cookieToken = request.cookies.get("rmc_sb_token")?.value || null;
  const token = bearer || cookieToken;
  if (!token) return null;

  const client = getSupabaseAdminClient() || getSupabaseAnonServerClient();
  if (!client) return null;

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;

  return {
    uid: data.user.id,
    email: (data.user.email || "").toLowerCase(),
    emailVerified: Boolean(data.user.email_confirmed_at),
    isDemoSession: false,
  };
}

export async function getAdminRole(
  user: AuthenticatedContext | null
): Promise<AdminRole | null> {
  if (!user) return null;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { data } = await supabase
      .from("admin_users")
      .select("role, is_active")
      .eq("user_id", user.uid)
      .maybeSingle();

    if (data?.is_active && data.role) {
      return data.role as AdminRole;
    }
  }

  // Bootstrap allowlist requires verified email
  if (
    user.emailVerified &&
    user.email &&
    getAdminAllowlistEmails().includes(user.email)
  ) {
    return "super_admin";
  }

  return null;
}

export function hasAdminPermission(
  role: AdminRole | null,
  allowed: AdminRole[]
): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return allowed.includes(role);
}
