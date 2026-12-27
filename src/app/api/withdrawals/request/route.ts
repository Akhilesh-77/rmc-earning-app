import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { withdrawalRequestSchema } from "@/lib/validation/schemas";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getWithdrawalWindowStatus } from "@/lib/wallet/withdrawal-window";

/**
 * Server-enforced withdrawal request handler.
 * - Rejects new requests outside Monday–Friday, 9:00 AM–6:00 PM IST.
 * - Requires authenticated user, verified bank account ownership, idempotency key,
 *   and sufficient balance strictly inside `verified_rewards`.
 */
export async function POST(request: NextRequest) {
  try {
    const windowStatus = getWithdrawalWindowStatus();
    if (!windowStatus.isOpen) {
      return NextResponse.json(
        {
          error: windowStatus.message,
          code: "OUTSIDE_WITHDRAWAL_WINDOW",
          window: windowStatus,
        },
        { status: 403 }
      );
    }

    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to submit a withdrawal request." },
        { status: 401 }
      );
    }

    const json = await request.json();
    const parsed = withdrawalRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid withdrawal request." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database service is not configured yet." },
        { status: 503 }
      );
    }

    // Check bank account ownership & verification
    const { data: bank } = await supabase
      .from("bank_accounts")
      .select("id, verification_status")
      .eq("id", parsed.data.bankAccountId)
      .eq("user_id", user.uid)
      .eq("is_active", true)
      .maybeSingle();

    if (!bank) {
      return NextResponse.json({ error: "Bank account not found." }, { status: 404 });
    }
    if (bank.verification_status !== "verified") {
      return NextResponse.json(
        { error: "Your bank account must be verified before withdrawal." },
        { status: 403 }
      );
    }

    // Check eligible withdrawable balance strictly from `verified_rewards`
    const { data: wallet } = await supabase
      .from("wallet_accounts")
      .select("balance_paise")
      .eq("user_id", user.uid)
      .eq("bucket", "verified_rewards")
      .maybeSingle();

    const availablePaise = Number(wallet?.balance_paise || 0);
    if (parsed.data.amountPaise > availablePaise) {
      return NextResponse.json(
        {
          error:
            "Insufficient eligible verified rewards balance. Promotional and bonus credits cannot be withdrawn.",
        },
        { status: 400 }
      );
    }

    const refNo = `RMC-WD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const { data: created, error } = await supabase
      .from("withdrawal_requests")
      .insert({
        reference_no: refNo,
        user_id: user.uid,
        bank_account_id: parsed.data.bankAccountId,
        amount_paise: parsed.data.amountPaise,
        source_bucket: "verified_rewards",
        status: "requested",
        idempotency_key: parsed.data.idempotencyKey,
        is_sandbox: process.env.PAYMENT_PROVIDER === "sandbox",
      })
      .select("id, reference_no, amount_paise, status, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Duplicate withdrawal request ignored." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Could not create withdrawal request." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, withdrawal: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}
