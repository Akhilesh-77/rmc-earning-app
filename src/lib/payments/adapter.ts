import crypto from "crypto";

export type SupportedGateway = "razorpay" | "phonepe" | "sandbox";

export interface PaymentIntentResult {
  intentId: string;
  provider: SupportedGateway | "disabled";
  providerOrderId: string;
  status: "created" | "sandbox_ready" | "disabled";
  isSandbox: boolean;
  message: string;
}

export function getActivePaymentProvider(): SupportedGateway {
  const configured = (process.env.PAYMENT_PROVIDER || "sandbox").toLowerCase();
  if (configured === "razorpay") return "razorpay";
  if (configured === "phonepe") return "phonepe";
  return "sandbox";
}

export function isLivePaymentsEnabled(): boolean {
  const provider = getActivePaymentProvider();
  return (
    process.env.NEXT_PUBLIC_ENABLE_LIVE_PAYMENTS === "true" &&
    provider !== "sandbox" &&
    Boolean(process.env.PAYMENT_PROVIDER_SECRET_KEY)
  );
}

/**
 * Verifies a merchant webhook HMAC-SHA256 signature for Razorpay or generic webhooks.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string
): boolean {
  const secret = secretOverride ?? process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  const cleanHeader = signatureHeader.trim();
  if (expected.length !== cleanHeader.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(cleanHeader, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Verifies Razorpay order payment signature:
 * HMAC-SHA256(order_id + "|" + payment_id, key_secret)
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret?: string;
}): boolean {
  const secret = params.keySecret ?? process.env.PAYMENT_PROVIDER_SECRET_KEY;
  if (!secret || !params.signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`, "utf8")
    .digest("hex");
  if (expected.length !== params.signature.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(params.signature, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Verifies PhonePe X-VERIFY callback checksum header:
 * SHA256(base64Payload + endpoint + saltKey) + "###" + saltIndex
 */
export function verifyPhonePeCallbackSignature(params: {
  base64Payload: string;
  endpointPath: string;
  saltKey?: string;
  saltIndex?: string;
  xVerifyHeader: string | null;
}): boolean {
  const saltKey = params.saltKey ?? process.env.PAYMENT_WEBHOOK_SECRET;
  const saltIndex = params.saltIndex ?? "1";
  if (!saltKey || !params.xVerifyHeader) return false;
  const digest = crypto
    .createHash("sha256")
    .update(`${params.base64Payload}${params.endpointPath}${saltKey}`, "utf8")
    .digest("hex");
  const expected = `${digest}###${saltIndex}`;
  const clean = params.xVerifyHeader.trim();
  if (expected.length !== clean.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(clean));
}

/**
 * Authorised Razorpay / PhonePe merchant gateway boundary.
 * Never uses personal UPI IDs or cryptocurrency conversion.
 * Stays strictly in sandbox until merchant onboarding & approvals are complete.
 */
export async function createPaymentIntentAdapter(params: {
  userId: string;
  purpose: "membership" | "coin_purchase";
  amountPaise: number;
  idempotencyKey: string;
  planId?: string;
  preferredGateway?: SupportedGateway;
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
      message: "Coin purchases remain disabled pending legal and financial review.",
    };
  }

  const gateway = params.preferredGateway || getActivePaymentProvider();
  if (!isLivePaymentsEnabled()) {
    const prefix = gateway === "razorpay" ? "SBX-RZP" : gateway === "phonepe" ? "SBX-PPE" : "SBX-RMC";
    const orderId = `${prefix}-${crypto
      .createHash("sha256")
      .update(params.idempotencyKey)
      .digest("hex")
      .slice(0, 10)
      .toUpperCase()}`;
    return {
      intentId: `sbx_${crypto.randomUUID()}`,
      provider: gateway,
      providerOrderId: orderId,
      status: "sandbox_ready",
      isSandbox: true,
      message: `Authorised ${gateway} merchant sandbox ready. No real money is charged.`,
    };
  }

  return {
    intentId: "pending_merchant_adapter",
    provider: gateway,
    providerOrderId: "",
    status: "disabled",
    isSandbox: false,
    message:
      "Merchant API credentials and compliance approval are required before live payment activation.",
  };
}
