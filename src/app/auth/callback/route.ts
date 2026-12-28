import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getServerAppOrigin, safeRedirectPath } from "@/lib/auth/redirects";
import { isOfficialAdminEmail } from "@/lib/auth/session";

type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<NextResponse["cookies"]["set"]>[2];
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = getServerAppOrigin(request);
  const code = searchParams.get("code");
  const oauthError =
    searchParams.get("error_description") || searchParams.get("error");
  const requestedNext = searchParams.get("next");

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (
    code &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const cookieStore = await cookies();
    const pendingCookies: CookieToSet[] = [];

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              pendingCookies.push({ name, value, options });
              try {
                cookieStore.set(name, value, options);
              } catch {
                // Cookie will still be attached directly to the redirect response
              }
            });
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.session?.user) {
      const user = data.session.user;
      const email = (user.email || "").toLowerCase();
      const emailVerified = Boolean(user.email_confirmed_at);
      const isAdmin = isOfficialAdminEmail(email, emailVerified);
      let isProfileComplete = false;

      const admin = getSupabaseAdminClient();
      if (admin) {
        // Check existing profile before upsert so we never overwrite completed fields
        const { data: existingProfile } = await admin
          .from("profiles")
          .select("user_id, phone_optional, registration_completed")
          .eq("user_id", user.id)
          .maybeSingle();

        isProfileComplete = Boolean(
          existingProfile?.registration_completed &&
            existingProfile?.phone_optional
        );

        if (!existingProfile) {
          const memberCode = `RMC-${user.id.slice(0, 6).toUpperCase()}`;
          await admin.from("profiles").insert({
            user_id: user.id,
            member_code: memberCode,
            email: email || null,
            email_verified: emailVerified,
            full_name:
              (user.user_metadata?.full_name as string) ||
              (user.user_metadata?.name as string) ||
              "",
            avatar_url: (user.user_metadata?.avatar_url as string) || null,
            registration_completed: false,
            last_login_at: new Date().toISOString(),
          });
        } else {
          await admin
            .from("profiles")
            .update({
              email_verified: emailVerified,
              last_login_at: new Date().toISOString(),
            })
            .eq("user_id", user.id);
        }

        if (isAdmin) {
          await admin.from("admin_users").upsert(
            {
              user_id: user.id,
              role: "super_admin",
              is_active: true,
              granted_by: "verified_allowlist",
            },
            { onConflict: "user_id" }
          );
          await admin.from("audit_logs").insert({
            actor_user_id: user.id,
            actor_role: "super_admin",
            action: "admin_oauth_login",
            entity_type: "auth",
            entity_id: user.id,
            metadata: { email },
          });
        }
      }

      // Admin -> /admin | New/incomplete user -> /complete-profile | Existing completed -> /home
      const defaultDestination = isAdmin
        ? "/admin"
        : isProfileComplete
          ? "/home"
          : "/complete-profile";

      const safeNext = requestedNext
        ? safeRedirectPath(requestedNext, defaultDestination)
        : defaultDestination;

      const response = NextResponse.redirect(`${origin}${safeNext}`);
      // Explicitly attach all Supabase SSR auth cookies to the redirect response
      pendingCookies.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options);
      });
      response.cookies.set("rmc_sb_token", data.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60,
      });
      return response;
    }

    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}`
      );
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
