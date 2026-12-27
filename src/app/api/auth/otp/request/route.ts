import { NextRequest, NextResponse } from "next/server";
import { otpRequestSchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  generateNumericOtp,
  getIpPrefix,
  hashOtp,
} from "@/lib/security/crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Server-backed Email OTP request handler.
 * - Generates 6-digit OTP server-side
 * - Stores ONLY HMAC-SHA256 hash in Supabase `email_otp_records`
 * - Enforces rate limits and 10-minute expiry
 * - NEVER returns production OTP values in API responses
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
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds)
            ),
          },
        }
      );
    }

    const otp = generateNumericOtp(6);
    const otpHash = hashOtp(email, otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Email OTP storage is not configured yet. Set Supabase credentials and EMAIL_PROVIDER in .env.local.",
        },
        { status: 503 }
      );
    }

    const { error } = await supabase.from("email_otp_records").insert({
      email,
      otp_hash: otpHash,
      expires_at: expiresAt,
      request_ip_prefix: ipPrefix,
    });

    if (error) {
      return NextResponse.json(
        { error: "Could not create OTP request." },
        { status: 500 }
      );
    }

    const provider = process.env.EMAIL_PROVIDER || "console";
    if (provider === "console" && process.env.NODE_ENV !== "production") {
      // Development server log only — never exposed in HTTP response
      console.info(`[RMC DEV OTP] email=${email} expires=${expiresAt} code=${otp}`);
    } else if (provider === "resend" && process.env.EMAIL_PROVIDER_API_KEY) {
      const fromAddress =
        process.env.EMAIL_FROM_ADDRESS || "noreply@example.com";
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.EMAIL_PROVIDER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: email,
          subject: "Your RMC verification code",
          text: `Your 6-digit RMC sign-in code is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
        }),
      });
    } else {
      return NextResponse.json(
        {
          error:
            "Transactional email provider is not configured for this environment.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "If the email is eligible, a 6-digit code has been sent.",
      expiresInSeconds: 600,
    });
  } catch {
    return NextResponse.json({ error: "Request failed." }, { status: 400 });
  }
}
