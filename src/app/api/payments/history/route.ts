import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Returns the authenticated member's real payment transactions and orders.
 */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ transactions: [], intents: [], mode: "unconfigured" });
  }

  const [txRes, intentRes] = await Promise.all([
    supabase
      .from("payment_transactions")
      .select("id, reference_no, amount_paise, currency, provider, provider_payment_id, status, receipt_url, is_sandbox, created_at")
      .eq("user_id", user.uid)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("payment_intents")
      .select("id, purpose, amount_paise, currency, provider, provider_order_id, status, is_sandbox, created_at")
      .eq("user_id", user.uid)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return NextResponse.json({
    transactions: txRes.data || [],
    intents: intentRes.data || [],
    mode: "live",
  });
}
