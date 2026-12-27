import { NextRequest, NextResponse } from "next/server";
import { sandboxPaymentIntentSchema } from "@/lib/validation/schemas";
import { createPaymentIntentAdapter } from "@/lib/payments/adapter";
import { getRequestUser } from "@/lib/auth/session";
import { isSupabaseAdminConfigured } from "@/lib/supabase/server";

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
            "Membership plans L1–L14 are currently drafts and not available for live purchase.",
          status: "disabled",
        },
        { status: 403 }
      );
    }

    const result = await createPaymentIntentAdapter({
      userId: user?.uid || "preview-guest",
      purpose: parsed.data.purpose,
      amountPaise: parsed.data.amountPaise,
      idempotencyKey: parsed.data.idempotencyKey,
      planId: parsed.data.planId,
    });

    if (result.status === "disabled") {
      return NextResponse.json(result, { status: 403 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not create payment intent." },
      { status: 500 }
    );
  }
}
