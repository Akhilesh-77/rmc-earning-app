import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/adapter";

/**
 * Authorised PhonePe / UPI merchant webhook verification endpoint.
 * Rejects unsigned or invalid webhook payloads immediately.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-rmc-webhook-signature") ||
    request.headers.get("x-verify");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  // Verified merchant webhook processing activates once PAYMENT_PROVIDER keys are configured.
  return NextResponse.json({
    ok: true,
    note: "Webhook signature verified. Live reconciliation activates with merchant onboarding.",
  });
}
