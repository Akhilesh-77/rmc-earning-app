import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getLegalDocument, legalDocumentContentText } from "@/config/legal-docs";
import { getIpPrefix, sha256Hex } from "@/lib/security/crypto";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  language: z.enum(["en", "hi", "ta", "te", "mr", "kn"]).default("en"),
  acceptAgreement: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the User Agreement and Privacy Policy.",
    }),
  }),
  referralCode: z.string().trim().max(24).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parsed = registerSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Registration service is not connected yet. Configure Supabase keys in Vercel or .env.local.",
        },
        { status: 503 }
      );
    }

    const { fullName, email, mobile, password, language, referralCode } =
      parsed.data;

    // 1. Create Supabase Auth user (email verification enabled via Supabase settings)
    const { data: authData, error: authErr } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
        user_metadata: {
          full_name: fullName,
          mobile,
          preferred_language: language,
        },
      });

    if (authErr || !authData?.user) {
      const msg = authErr?.message?.toLowerCase().includes("already")
        ? "An account with this email already exists."
        : authErr?.message || "Could not create account.";
      return NextResponse.json({ error: msg }, { status: 409 });
    }

    const userId = authData.user.id;
    const memberCode = `RMC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    // 2. Upsert profile (prevents duplicate profile rows)
    await supabase.from("profiles").upsert(
      {
        user_id: userId,
        member_code: memberCode,
        email,
        email_verified: false,
        full_name: fullName,
        phone_optional: mobile,
        phone_verified: false,
      },
      { onConflict: "user_id" }
    );

    // 3. Save language preference
    await supabase.from("user_preferences").upsert(
      { user_id: userId, language },
      { onConflict: "user_id" }
    );

    // 4. Record mandatory agreement consent (version + hash + timestamp)
    const ua = getLegalDocument("user-agreement");
    const pp = getLegalDocument("privacy-policy");
    const combinedText = `${ua ? legalDocumentContentText(ua) : ""}\n---\n${pp ? legalDocumentContentText(pp) : ""}`;
    const consentHash = sha256Hex(combinedText);

    await supabase.from("user_consents").upsert(
      {
        user_id: userId,
        agreement_version: ua?.version || "0.1-draft",
        agreement_sha256: consentHash,
        accepted_user_agreement: true,
        accepted_privacy_policy: true,
        accepted_at: new Date().toISOString(),
        ip_prefix: getIpPrefix(request.headers.get("x-forwarded-for")),
        user_agent: request.headers.get("user-agent")?.slice(0, 200) || null,
      },
      { onConflict: "user_id,agreement_version" }
    );

    // 5. Generate unique referral code & optionally attribute inviter
    await supabase.rpc("ensure_user_referral_code", { p_user_id: userId });
    if (referralCode) {
      await supabase.rpc("attribute_referral_code", {
        p_referred_user_id: userId,
        p_code: referralCode,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        userId,
        memberCode,
        message: "Account created. Verify your email before signing in.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 400 });
  }
}
