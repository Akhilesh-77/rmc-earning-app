import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Resolves the public origin behind Vercel / reverse proxies safely.
 */
function resolveRedirectOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";

  if (!isLocal && forwardedHost) {
    const cleanHost = forwardedHost.split(",")[0]?.trim();
    if (cleanHost && /^[a-z0-9.-]+(:\d+)?$/i.test(cleanHost)) {
      return `https://${cleanHost}`;
    }
  }
  return url.origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = resolveRedirectOrigin(request);
  const code = searchParams.get("code");
  const oauthError =
    searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next") ?? "/home";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/home";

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
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.session?.user) {
      const user = data.session.user;

      // Ensure member profile record exists (idempotent, never duplicates)
      const admin = getSupabaseAdminClient();
      if (admin) {
        const memberCode = `RMC-${user.id.slice(0, 6).toUpperCase()}`;
        await admin.from("profiles").upsert(
          {
            user_id: user.id,
            member_code: memberCode,
            email: (user.email || "").toLowerCase() || null,
            email_verified: Boolean(user.email_confirmed_at),
            full_name:
              (user.user_metadata?.full_name as string) ||
              (user.user_metadata?.name as string) ||
              "",
            avatar_url: (user.user_metadata?.avatar_url as string) || null,
            last_login_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
      }

      const response = NextResponse.redirect(`${origin}${safeNext}`);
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
