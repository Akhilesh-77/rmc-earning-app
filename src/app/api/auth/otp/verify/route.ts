import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { otpVerifySchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  getIpPrefix,
  hashOtp,
  timingSafeEqualHex,
} from "@/lib/security/crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { createOrGetFirebaseCustomToken } from "@/lib/firebase/admin";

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
    const limit = checkRateLimit(`otp:verify:${ipPrefix}:${email}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Try again later." },
        { status: 429 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase service connection is not configured." },
        { status: 503 }
      );
    }

    const { data: record, error } = await supabase
      .from("email_otp_records")
      .select("id, otp_hash, attempts, max_attempts, expires_at, consumed_at")
      .eq("email", email)
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !record) {
      return NextResponse.json(
        { error: "Invalid or expired code." },
        { status: 401 }
      );
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Code expired." }, { status: 401 });
    }

    if (record.attempts >= record.max_attempts) {
      return NextResponse.json(
        { error: "Maximum attempts reached. Request a new code." },
        { status: 429 }
      );
    }

    const expectedHash = hashOtp(email, code);
    const isMatch = timingSafeEqualHex(record.otp_hash, expectedHash);

    await supabase
      .from("email_otp_records")
      .update({
        attempts: record.attempts + 1,
        ...(isMatch ? { consumed_at: new Date().toISOString() } : {}),
      })
      .eq("id", record.id);

    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid verification code." },
        { status: 401 }
      );
    }

    // Deterministic Firebase UID mapping for email OTP accounts
    const uid = `email_${crypto
      .createHash("sha256")
      .update(email)
      .digest("hex")
      .slice(0, 24)}`;

    const customToken = await createOrGetFirebaseCustomToken(uid, {
      email,
      email_verified: true,
    });

    if (!customToken) {
      return NextResponse.json(
        { error: "Firebase Admin is required to complete email OTP sign-in." },
        { status: 503 }
      );
    }

    return NextResponse.json({ ok: true, customToken, email });
  } catch {
    return NextResponse.json({ error: "Verification failed." }, { status: 400 });
  }
}
