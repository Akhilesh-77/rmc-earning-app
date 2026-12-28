import crypto from "crypto";

export type SupportedGateway = "razorpay" | "phonepe" | "sandbox";

export interface PaymentIntentResult {
  intentId: string;
  provider: SupportedGateway | "disabled";
  providerOrderId: string;
  razorpayKeyId?: string;
  currency: "INR";
  amountPaise: number;
  status: "created" | "sandbox_ready" | "disabled";
  isSandbox: boolean;
  message: string;
}

export function getActivePaymentProvider(): SupportedGateway {
  const configured = (process.env.PAYMENT_PROVIDER || "").toLowerCase();
  if (configured === "razorpay") return "razorpay";
  if (configured === "phonepe") return "phonepe";
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return "razorpay";
  if (process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY) return "phonepe";
  return "sandbox";
}

export function getRazorpayKeySecret(): string | undefined {
  return (
    process.env.RAZORPAY_KEY_SECRET?.trim() ||
    process.env.PAYMENT_PROVIDER_SECRET_KEY?.trim() ||
    undefined
  );
}

export function getRazorpayWebhookSecret(): string | undefined {
  return (
    process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
    process.env.PAYMENT_WEBHOOK_SECRET?.trim() ||
    undefined
  );
}

export function getPhonePeSaltKey(): string | undefined {
  return (
    process.env.PHONEPE_SALT_KEY?.trim() ||
    process.env.PAYMENT_WEBHOOK_SECRET?.trim() ||
    undefined
  );
}

export function isLivePaymentsEnabled(): boolean {
  const provider = getActivePaymentProvider();
  if (process.env.NEXT_PUBLIC_ENABLE_LIVE_PAYMENTS !== "true") return false;
  if (provider === "razorpay") {
    return Boolean(process.env.RAZORPAY_KEY_ID && getRazorpayKeySecret());
  }
  if (provider === "phonepe") {
    return Boolean(process.env.PHONEPE_MERCHANT_ID && getPhonePeSaltKey());
  }
  return false;
}

/**
 * Verifies a merchant webhook HMAC-SHA256 signature for Razorpay or generic webhooks.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string
): boolean {
  const secret = secretOverride ?? getRazorpayWebhookSecret();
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
  const secret = params.keySecret ?? getRazorpayKeySecret();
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
  const saltKey = params.saltKey ?? getPhonePeSaltKey();
  const saltIndex = params.saltIndex ?? process.env.PHONEPE_SALT_INDEX ?? "1";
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
 * Settlements route directly through the verified merchant business bank account.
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
      currency: "INR",
      amountPaise: params.amountPaise,
      status: "disabled",
      isSandbox: true,
      message: "Coin purchases remain disabled pending legal and financial review.",
    };
  }

  const gateway = params.preferredGateway || getActivePaymentProvider();

  // Real Razorpay merchant order creation (activates only when merchant keys + live flag are set)
  if (
    gateway === "razorpay" &&
    isLivePaymentsEnabled() &&
    process.env.RAZORPAY_KEY_ID &&
    getRazorpayKeySecret()
  ) {
    const keyId = process.env.RAZORPAY_KEY_ID.trim();
    const keySecret = getRazorpayKeySecret()!;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: "INR",
        receipt: params.idempotencyKey.slice(0, 40),
        notes: {
          user_id: params.userId,
          purpose: params.purpose,
          plan_id: params.planId || "",
        },
      }),
    });

    if (!rzpRes.ok) {
      throw new Error("Could not create merchant order with Razorpay.");
    }

    const order = (await rzpRes.json()) as { id: string };
    return {
      intentId: order.id,
      provider: "razorpay",
      providerOrderId: order.id,
      razorpayKeyId: keyId,
      currency: "INR",
      amountPaise: params.amountPaise,
      status: "created",
      isSandbox: keyId.startsWith("rzp_test_"),
      message: keyId.startsWith("rzp_test_")
        ? "Razorpay test order created. No real money is charged."
        : "Razorpay merchant order created.",
    };
  }

  // Authorised merchant sandbox mode when credentials/approvals are pending
  const prefix =
    gateway === "razorpay"
      ? "SBX-RZP"
      : gateway === "phonepe"
        ? "SBX-PPE"
        : "SBX-RMC";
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
    currency: "INR",
    amountPaise: params.amountPaise,
    status: "sandbox_ready",
    isSandbox: true,
    message: `Authorised ${gateway} merchant sandbox ready. Add merchant API keys in Vercel (after KYC approval) to activate live UPI/card settlement to your business bank account.`,
  };
}
