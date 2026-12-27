import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getLegalDocument, legalDocumentContentText } from "@/config/legal-docs";
import { getIpPrefix, sha256Hex } from "@/lib/security/crypto";

/** Normalises an Indian mobile number to strict 10 digits or null if invalid. */
export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? ten : null;
}

const completeProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  mobile: z.string().trim().min(10, "Enter a valid 10-digit Indian mobile number."),
  language: z.enum(["en", "hi", "ta", "te", "mr", "kn"]).default("en"),
  acceptAgreement: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the User Agreement and Privacy Policy.",
    }),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to complete your registration." },
        { status: 401 }
      );
    }

    const json = await request.json();
    const parsed = completeProfileSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Check your profile details." },
        { status: 400 }
      );
    }

    const normalizedMobile = normalizeIndianMobile(parsed.data.mobile);
    if (!normalizedMobile) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database service is not configured." },
        { status: 503 }
      );
    }

    // Check if another user already owns this mobile number
    const { data: existingOwner } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("phone_optional", normalizedMobile)
      .neq("user_id", user.uid)
      .maybeSingle();

    if (existingOwner) {
      return NextResponse.json(
        {
          error:
            "This mobile number is already registered to another RMC account.",
          code: "DUPLICATE_MOBILE",
        },
        { status: 409 }
      );
    }

    // Safe profile update/upsert (never allows changing admin roles or overwriting another user)
    const memberCode = `RMC-${user.uid.slice(0, 6).toUpperCase()}`;
    const { error: upsertErr } = await supabase.from("profiles").upsert(
      {
        user_id: user.uid,
        member_code: memberCode,
        email: user.email || null,
        email_verified: user.emailVerified,
        full_name: parsed.data.fullName,
        phone_optional: normalizedMobile,
        preferred_language: parsed.data.language,
        registration_completed: true,
        onboarded_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (upsertErr) {
      if (upsertErr.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This mobile number is already registered to another RMC account.",
            code: "DUPLICATE_MOBILE",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Could not save profile. Please try again." },
        { status: 500 }
      );
    }

    await supabase.from("user_preferences").upsert(
      { user_id: user.uid, language: parsed.data.language },
      { onConflict: "user_id" }
    );

    const ua = getLegalDocument("user-agreement");
    const pp = getLegalDocument("privacy-policy");
    const hash = sha256Hex(
      `${ua ? legalDocumentContentText(ua) : ""}\n---\n${pp ? legalDocumentContentText(pp) : ""}`
    );

    await supabase.from("user_consents").upsert(
      {
        user_id: user.uid,
        agreement_version: ua?.version || "0.1-draft",
        agreement_sha256: hash,
        accepted_user_agreement: true,
        accepted_privacy_policy: true,
        accepted_at: new Date().toISOString(),
        ip_prefix: getIpPrefix(request.headers.get("x-forwarded-for")),
        user_agent: request.headers.get("user-agent")?.slice(0, 200) || null,
      },
      { onConflict: "user_id,agreement_version" }
    );

    await supabase.rpc("ensure_user_referral_code", { p_user_id: user.uid });

    return NextResponse.json({
      ok: true,
      registrationCompleted: true,
      redirectTo: "/home",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
