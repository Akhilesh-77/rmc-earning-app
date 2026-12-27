import { NextRequest, NextResponse } from "next/server";
import { otpVerifySchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  getIpPrefix,
} from "@/lib/security/crypto";
import { getSupabaseAnonServerClient } from "@/lib/supabase/server";

/**
 * Verifies an Email OTP token via Supabase Auth (`verifyOtp`).
 * No Firebase dependencies.
 */
export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = otpVerifySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { email, code } = parsed.data;
    const ipPrefix = getIpPrefix(request.headers.get("x-forwarded-for"));
    const limit = checkRateLimit(
      `otp:verify:${ipPrefix}:${email}`,
      8,
      10 * 60 * 1000
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Try again later." },
        { status: 429 }
      );
    }

    const supabase = getSupabaseAnonServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase Auth is not configured on this server." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });

    if (error || !data?.session) {
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: {
        id: data.user?.id,
        email: data.user?.email,
      },
    });

    response.cookies.set("rmc_sb_token", data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Verification failed." }, { status: 400 });
  }
}
