import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { bankAccountSchema } from "@/lib/validation/schemas";
import { sha256Hex } from "@/lib/security/crypto";
import { maskAccountNumber } from "@/lib/utils";

/**
 * Private authenticated bank account CRUD.
 * Stores ONLY masked account number + SHA-256 fingerprint (no plaintext account no).
 */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("bank_accounts")
    .select(
      "id, account_holder_name, bank_name, ifsc_code, masked_account_number, verification_status, rejection_reason, is_primary, created_at"
    )
    .eq("user_id", user.uid)
    .eq("is_active", true)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Could not load bank accounts." }, { status: 500 });
  }

  return NextResponse.json({
    accounts: (data || []).map((row) => ({
      id: row.id,
      accountHolderName: row.account_holder_name,
      bankName: row.bank_name,
      ifscCode: row.ifsc_code,
      maskedAccountNumber: row.masked_account_number,
      verificationStatus: row.verification_status,
      rejectionReason: row.rejection_reason || undefined,
      isPrimary: Boolean(row.is_primary),
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    const json = await request.json();
    const parsed = bankAccountSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bank details." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database not configured." }, { status: 503 });
    }

    const { count } = await supabase
      .from("bank_accounts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.uid)
      .eq("is_active", true);

    const isPrimary = (count || 0) === 0;
    const masked = maskAccountNumber(parsed.data.accountNumber);
    const payoutToken = `sha256:${sha256Hex(`${parsed.data.ifscCode}:${parsed.data.accountNumber}`)}`;

    const baseRow: Record<string, unknown> = {
      user_id: user.uid,
      account_holder_name: parsed.data.accountHolderName,
      bank_name: parsed.data.bankName,
      ifsc_code: parsed.data.ifscCode,
      masked_account_number: masked,
      payout_token: payoutToken,
      verification_status: "pending",
      is_primary: isPrimary,
      is_active: true,
    };

    const insertRow: Record<string, unknown> = parsed.data.upiId
      ? { ...baseRow, upi_id: parsed.data.upiId }
      : baseRow;

    let inserted = await supabase
      .from("bank_accounts")
      .insert(insertRow)
      .select(
        "id, account_holder_name, bank_name, ifsc_code, masked_account_number, verification_status, is_primary"
      )
      .single();

    // Graceful retry if migration 0008 (upi_id column) is not yet applied
    if (inserted.error?.code === "42703") {
      inserted = await supabase
        .from("bank_accounts")
        .insert(baseRow)
        .select(
          "id, account_holder_name, bank_name, ifsc_code, masked_account_number, verification_status, is_primary"
        )
        .single();
    }

    if (inserted.error || !inserted.data) {
      return NextResponse.json(
        { error: "Could not save bank account. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      account: {
        id: inserted.data.id,
        accountHolderName: inserted.data.account_holder_name,
        bankName: inserted.data.bank_name,
        ifscCode: inserted.data.ifsc_code,
        maskedAccountNumber: inserted.data.masked_account_number,
        verificationStatus: inserted.data.verification_status,
        isPrimary: Boolean(inserted.data.is_primary),
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing account ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { error } = await supabase
    .from("bank_accounts")
    .update({ is_active: false, is_primary: false })
    .eq("id", id)
    .eq("user_id", user.uid);

  if (error) {
    return NextResponse.json({ error: "Could not remove bank account." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
