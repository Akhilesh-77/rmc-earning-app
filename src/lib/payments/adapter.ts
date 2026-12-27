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
 * Payment provider boundary.
 * Live collection remains disabled until provider onboarding and legal sign-off are complete.
 */
export async function createPaymentIntentAdapter(params: {
  userId: string;
  purpose: "membership" | "coin_purchase";
  amountPaise: number;
  idempotencyKey: string;
  planId?: string;
}): Promise<PaymentIntentResult> {
  if (params.purpose === "coin_purchase" && process.env.NEXT_PUBLIC_ENABLE_COIN_CONVERSION !== "true") {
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
    const orderId = `SBX-${crypto.createHash("sha256").update(params.idempotencyKey).digest("hex").slice(0, 10).toUpperCase()}`;
    return {
      intentId: `sbx_${crypto.randomUUID()}`,
      provider: "sandbox",
      providerOrderId: orderId,
      status: "sandbox_ready",
      isSandbox: true,
      message: "Sandbox mode active. No real money is charged.",
    };
  }

  // Real gateway adapter (e.g. Razorpay/Cashfree) plugs in here after provider onboarding.
  return {
    intentId: `pending_adapter`,
    provider: process.env.PAYMENT_PROVIDER || "unconfigured",
    providerOrderId: "",
    status: "disabled",
    isSandbox: false,
    message: "Live payment adapter requires provider API integration before activation.",
  };
}
