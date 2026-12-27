"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { formatINRFromPaise } from "@/lib/utils";

export default function AddMoneyPage() {
  const [amountRupees, setAmountRupees] = useState("500");
  const [feedback, setFeedback] = useState<string | null>(null);

  const numericPaise = Math.max(0, Math.round(Number(amountRupees || 0) * 100));

  const handleAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/payments/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose: "coin_purchase",
        amountPaise: numericPaise || 10000,
        idempotencyKey: `ui-add-${Date.now()}`,
      }),
    });
    const data = await res.json();
    setFeedback(data.message || data.error || "Coin purchases are currently disabled.");
  };

  return (
    <AppShell>
      <PageTitleBar title="Add Money" backHref="/wallet" />

      <PreviewNotice text="Live payments and the proposed ₹1 = 1 RMC Coin conversion stay disabled until financial and legal reviews are complete. Sandbox mode only." />

      <form onSubmit={handleAttempt} className="rmc-surface rounded-3xl p-4">
        <div className="mb-4 flex items-center gap-3">
          <RmcImage
            src={BRAND_ASSETS.rmcCoin}
            alt="RMC Coin"
            className="h-12 w-12"
          />
          <div>
            <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
              RMC Coin top-up (disabled)
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Purchased coins are never withdrawable as cash.
            </p>
          </div>
        </div>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Amount (INR)
          <input
            type="number"
            min={100}
            step={50}
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </label>

        <p className="m-0 mt-2 text-xs text-[var(--text-muted)]">
          Formatted: {formatINRFromPaise(numericPaise, true)}
        </p>

        {feedback ? (
          <div className="mt-3 rounded-xl border border-pink-400/40 bg-pink-500/10 p-3 text-xs text-[var(--text-primary)]">
            {feedback}
          </div>
        ) : null}

        <button
          type="submit"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-gold)]"
        >
          <Lock className="h-4 w-4 text-[#F6AA36]" />
          Check payment availability
        </button>
      </form>
    </AppShell>
  );
}
