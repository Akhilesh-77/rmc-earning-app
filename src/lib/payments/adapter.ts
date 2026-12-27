import crypto from "crypto";

export interface PaymentIntentResult {
  intentId: string;
  provider: string;
  providerOrderId: string;
  status: "created" | "sandbox_ready" | "disabled";
  isSandbox: boolean;
  message: string;
}

export function isLivePaymentsEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_ENABLE_LIVE_PAYMENTS === "true" &&
    process.env.PAYMENT_PROVIDER !== "sandbox" &&
    Boolean(process.env.PAYMENT_PROVIDER_SECRET_KEY)
  );
}

/**
 * Verifies a merchant webhook HMAC signature (PhonePe / UPI gateway boundary).
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  const cleanHeader = signatureHeader.trim();
  if (expected.length !== cleanHeader.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(cleanHeader, "hex")
  );
}

/**
 * Authorised PhonePe/UPI merchant gateway boundary.
 * Never uses personal UPI IDs. Keeps sandbox mode until merchant keys & approvals exist.
 */
export async function createPaymentIntentAdapter(params: {
  userId: string;
  purpose: "membership" | "coin_purchase";
  amountPaise: number;
  idempotencyKey: string;
  planId?: string;
}): Promise<PaymentIntentResult> {
  if (
    params.purpose === "coin_purchase" &&
    process.env.NEXT_PUBLIC_ENABLE_COIN_CONVERSION !== "true"
  ) {
    return {
      intentId: `blocked-${params.idempotencyKey.slice(0, 12)}`,
      provider: "disabled",
      providerOrderId: "",
      status: "disabled",
      isSandbox: true,
      message: "RMC Coin conversion is disabled pending legal and financial review.",
    };
  }

  if (!isLivePaymentsEnabled()) {
    const orderId = `SBX-UPI-${crypto
      .createHash("sha256")
      .update(params.idempotencyKey)
      .digest("hex")
      .slice(0, 10)
      .toUpperCase()}`;
    return {
      intentId: `sbx_${crypto.randomUUID()}`,
      provider: "phonepe_sandbox",
      providerOrderId: orderId,
      status: "sandbox_ready",
      isSandbox: true,
      message:
        "Merchant UPI/PhonePe sandbox ready. No real money is charged.",
    };
  }

  return {
    intentId: "pending_merchant_adapter",
    provider: process.env.PAYMENT_PROVIDER || "phonepe",
    providerOrderId: "",
    status: "disabled",
    isSandbox: false,
    message:
      "Connect merchant PhonePe/UPI credentials and verify webhook secret before enabling live payments.",
  };
}
