import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getLegalDocument, legalDocumentContentText } from "@/config/legal-docs";
import { getIpPrefix, sha256Hex } from "@/lib/security/crypto";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { completeProfileSchema, normalizeIndianMobile } from "@/lib/validation/schemas";
import { maskAccountNumber } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in with Google to complete your account." },
        { status: 401 }
      );
    }

    const json = await request.json();
    const humanCheck = await verifyTurnstileToken({
      token: typeof json?.turnstileToken === "string" ? json.turnstileToken : null,
      remoteIp: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    });
    if (!humanCheck.ok) {
      return NextResponse.json(
        { error: humanCheck.error || "Please complete the human verification check." },
        { status: 400 }
      );
    }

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

    const fullName = [parsed.data.firstName.trim(), (parsed.data.lastName || "").trim()]
      .filter(Boolean)
      .join(" ");

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Missing SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in Vercel Environment Variables. Add it from Supabase → Settings → API Keys and redeploy.",
        },
        { status: 503 }
      );
    }

    // 1. Ensure unique mobile number across all users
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

    // 2. Safely upsert profile (never modifies admin roles or overwrites another user)
    const memberCode = `RMC-${user.uid.slice(0, 6).toUpperCase()}`;
    const baseProfile = {
      user_id: user.uid,
      member_code: memberCode,
      email: user.email || null,
      email_verified: user.emailVerified,
      full_name: fullName,
      phone_optional: normalizedMobile,
      onboarded_at: new Date().toISOString(),
    };

    let profileResult = await supabase.from("profiles").upsert(
      {
        ...baseProfile,
        preferred_language: parsed.data.language,
        registration_completed: true,
      },
      { onConflict: "user_id" }
    );

    // Graceful retry if migration 0008 columns haven't been run yet
    if (profileResult.error?.code === "42703") {
      profileResult = await supabase
        .from("profiles")
        .upsert(baseProfile, { onConflict: "user_id" });
    }

    if (profileResult.error) {
      console.error("[profile/complete] profiles upsert error:", profileResult.error.code);
      if (profileResult.error.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This mobile number is already registered to another RMC account.",
            code: "DUPLICATE_MOBILE",
          },
          { status: 409 }
        );
      }
      if (profileResult.error.code === "42P01") {
        return NextResponse.json(
          {
            error:
              "Database tables are not created yet. Run Supabase migrations 0001–0008 in Supabase SQL Editor.",
            code: "SCHEMA_MISSING",
          },
          { status: 503 }
        );
      }
      return NextResponse.json(
        {
          error: `Could not save your profile (${profileResult.error.code || "db_error"}). Please try again.`,
        },
        { status: 500 }
      );
    }

    // 3. Save language preference
    await supabase.from("user_preferences").upsert(
      { user_id: user.uid, language: parsed.data.language },
      { onConflict: "user_id" }
    );

    // 4. Save masked bank account details (never plaintext account number!)
    const maskedAccount = maskAccountNumber(parsed.data.accountNumber);
    const payoutToken = `sha256:${sha256Hex(
      `${parsed.data.ifscCode}:${parsed.data.accountNumber}`
    )}`;

    const { data: existingBank } = await supabase
      .from("bank_accounts")
      .select("id")
      .eq("user_id", user.uid)
      .eq("payout_token", payoutToken)
      .eq("is_active", true)
      .maybeSingle();

    if (!existingBank) {
      await supabase
        .from("bank_accounts")
        .update({ is_primary: false })
        .eq("user_id", user.uid)
        .eq("is_primary", true);

      const baseBank: Record<string, unknown> = {
        user_id: user.uid,
        account_holder_name: parsed.data.accountHolderName,
        bank_name: parsed.data.bankName,
        ifsc_code: parsed.data.ifscCode,
        masked_account_number: maskedAccount,
        payout_token: payoutToken,
        verification_status: "pending",
        is_primary: true,
        is_active: true,
      };

      const insertBank: Record<string, unknown> = parsed.data.upiId
        ? { ...baseBank, upi_id: parsed.data.upiId }
        : baseBank;

      let bankRes = await supabase
        .from("bank_accounts")
        .insert(insertBank);

      if (bankRes.error?.code === "42703") {
        bankRes = await supabase.from("bank_accounts").insert(baseBank);
      }

      if (bankRes.error) {
        console.error("[profile/complete] bank_accounts insert error:", bankRes.error.code);
        return NextResponse.json(
          {
            error:
              bankRes.error.code === "42P01"
                ? "bank_accounts table is missing. Run Supabase migrations 0001–0008 in SQL Editor."
                : `Profile saved, but bank details could not be stored (${bankRes.error.code || "db_error"}).`,
          },
          { status: 500 }
        );
      }
    }

    // 5. Record versioned consent acceptance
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

    // 6. Generate unique backend referral code (best-effort)
    try {
      await supabase.rpc("ensure_user_referral_code", { p_user_id: user.uid });
    } catch {
      // Optional if RPC migration not yet run
    }

    return NextResponse.json({
      ok: true,
      registrationCompleted: true,
      fullName,
      maskedAccountNumber: maskedAccount,
      redirectTo: "/home",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
