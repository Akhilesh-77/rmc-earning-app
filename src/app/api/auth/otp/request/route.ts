import { NextRequest, NextResponse } from "next/server";
import { otpRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getIpPrefix } from "@/lib/security/crypto";
import { getSupabaseAnonServerClient } from "@/lib/supabase/server";

/**
 * Triggers a Supabase Auth Email OTP code (no Firebase).
 */
export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = otpRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email." },
        { status: 400 }
      );
    }

    const email = parsed.data.email;
    const ipPrefix = getIpPrefix(request.headers.get("x-forwarded-for"));
    const ipLimit = checkRateLimit(`otp:ip:${ipPrefix}`, 10, 15 * 60 * 1000);
    const emailLimit = checkRateLimit(`otp:email:${email}`, 3, 15 * 60 * 1000);

    if (!ipLimit.allowed || !emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429 }
      );
    }

    const supabase = getSupabaseAnonServerClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in Vercel or .env.local.",
        },
        { status: 503 }
      );
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });

    if (error) {
      return NextResponse.json(
        { error: "Could not send verification code." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "If the email is eligible, a verification code has been sent.",
    });
  } catch {
    return NextResponse.json({ error: "Request failed." }, { status: 400 });
  }
}
