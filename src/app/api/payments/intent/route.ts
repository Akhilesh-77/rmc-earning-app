import { NextRequest, NextResponse } from "next/server";
import { sandboxPaymentIntentSchema } from "@/lib/validation/schemas";
import {
  createPaymentIntentAdapter,
  type SupportedGateway,
} from "@/lib/payments/adapter";
import { getRequestUser } from "@/lib/auth/session";
import {
  getSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = sandboxPaymentIntentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment request." },
        { status: 400 }
      );
    }

    const user = await getRequestUser(request);
    if (isSupabaseAdminConfigured() && !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    if (
      parsed.data.purpose === "membership" &&
      process.env.NEXT_PUBLIC_ENABLE_LIVE_MEMBERSHIP_SALES !== "true"
    ) {
      return NextResponse.json(
        {
          error:
            "Membership plans L1–L14 are currently not open for live purchase until merchant onboarding and approvals are complete.",
          status: "disabled",
        },
        { status: 403 }
      );
    }

    const requestedGw =
      body.gateway === "razorpay" || body.gateway === "phonepe"
        ? (body.gateway as SupportedGateway)
        : undefined;

    const result = await createPaymentIntentAdapter({
      userId: user?.uid || "preview-guest",
      purpose: parsed.data.purpose,
      amountPaise: parsed.data.amountPaise,
      idempotencyKey: parsed.data.idempotencyKey,
      planId: parsed.data.planId,
      preferredGateway: requestedGw,
    });

    if (result.status === "disabled") {
      return NextResponse.json(result, { status: 403 });
    }

    // Persist intent in Supabase idempotently when signed in & DB configured
    const supabase = getSupabaseAdminClient();
    if (supabase && user) {
      await supabase.from("payment_intents").upsert(
        {
          user_id: user.uid,
          purpose: parsed.data.purpose,
          amount_paise: parsed.data.amountPaise,
          currency: "INR",
          provider: result.provider,
          provider_order_id: result.providerOrderId,
          status: "created",
          idempotency_key: parsed.data.idempotencyKey,
          is_sandbox: result.isSandbox,
          metadata: parsed.data.planId ? { plan_id: parsed.data.planId } : {},
        },
        { onConflict: "idempotency_key" }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[payments/intent] error:", err);
    return NextResponse.json(
      { error: "Could not create payment order. Check merchant gateway configuration." },
      { status: 500 }
    );
  }
}
