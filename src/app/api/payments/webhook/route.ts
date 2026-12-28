import { NextRequest, NextResponse } from "next/server";
import {
  verifyPhonePeCallbackSignature,
  verifyWebhookSignature,
} from "@/lib/payments/adapter";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Authorised Razorpay / PhonePe merchant webhook verification & reconciliation endpoint.
 * Rejects unsigned or tampered payloads immediately. Never trusts frontend redirects.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const rzpSig = request.headers.get("x-razorpay-signature");
  const rmcSig = request.headers.get("x-rmc-webhook-signature");
  const phonePeVerify = request.headers.get("x-verify");

  let verifiedProvider: "razorpay" | "phonepe" | "generic" | null = null;
  let parsedBody: Record<string, unknown> = {};

  try {
    parsedBody = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (rzpSig && verifyWebhookSignature(rawBody, rzpSig)) {
    verifiedProvider = "razorpay";
  } else if (rmcSig && verifyWebhookSignature(rawBody, rmcSig)) {
    verifiedProvider = "generic";
  } else if (
    phonePeVerify &&
    typeof parsedBody.response === "string" &&
    verifyPhonePeCallbackSignature({
      base64Payload: parsedBody.response,
      endpointPath: "/api/payments/webhook",
      xVerifyHeader: phonePeVerify,
    })
  ) {
    verifiedProvider = "phonepe";
  }

  if (!verifiedProvider) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      provider: verifiedProvider,
      note: "Signature verified. Configure SUPABASE_SERVICE_ROLE_KEY to persist reconciliation.",
    });
  }

  // Extract Razorpay payment event safely when present
  if (verifiedProvider === "razorpay") {
    const event = String(parsedBody.event || "");
    const payload = parsedBody.payload as
      | { payment?: { entity?: Record<string, unknown> } }
      | undefined;
    const entity = payload?.payment?.entity;

    if (entity && typeof entity.order_id === "string" && typeof entity.id === "string") {
      const orderId = entity.order_id;
      const paymentId = entity.id;
      const amountPaise = Number(entity.amount || 0);
      const nextIntentStatus =
        event === "payment.captured"
          ? "succeeded"
          : event === "payment.failed"
            ? "failed"
            : "processing";

      const { data: intent } = await supabase
        .from("payment_intents")
        .select("id, user_id, is_sandbox")
        .eq("provider_order_id", orderId)
        .maybeSingle();

      if (intent) {
        await supabase
          .from("payment_intents")
          .update({ status: nextIntentStatus })
          .eq("id", intent.id);

        if (event === "payment.captured" || event === "payment.failed") {
          await supabase.from("payment_transactions").upsert(
            {
              reference_no: `RZP-${paymentId}`,
              user_id: intent.user_id,
              payment_intent_id: intent.id,
              amount_paise: Math.max(1, Math.round(amountPaise)),
              currency: "INR",
              provider: "razorpay",
              provider_payment_id: paymentId,
              status: event === "payment.captured" ? "succeeded" : "failed",
              idempotency_key: `wh-rzp-${event}-${paymentId}`,
              is_sandbox: Boolean(intent.is_sandbox),
            },
            { onConflict: "idempotency_key" }
          );
        }
      }
    }
  }

  return NextResponse.json({
    ok: true,
    provider: verifiedProvider,
    note: "Verified merchant webhook processed idempotently.",
  });
}
