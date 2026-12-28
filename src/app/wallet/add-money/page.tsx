"use client";

import React, { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { formatINRFromPaise } from "@/lib/utils";

export default function AddMoneyPage() {
  const { isAuthenticated, getAccessToken } = useApp();
  const [amountRupees, setAmountRupees] = useState("500");
  const [gateway, setGateway] = useState<"razorpay" | "phonepe">("razorpay");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [orderInfo, setOrderInfo] = useState<{
    orderId: string;
    provider: string;
    isSandbox: boolean;
  } | null>(null);

  const numericPaise = Math.max(0, Math.round(Number(amountRupees || 0) * 100));

  const handleAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setOrderInfo(null);
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/payments/intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          purpose: "coin_purchase",
          amountPaise: numericPaise || 10000,
          gateway,
          idempotencyKey: `ui-add-${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (data.providerOrderId) {
        setOrderInfo({
          orderId: data.providerOrderId,
          provider: data.provider,
          isSandbox: Boolean(data.isSandbox),
        });
      }
      setFeedback(
        data.message || data.error || "Coin purchases remain disabled pending review."
      );
    } catch {
      setFeedback("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageTitleBar title="Add Money" backHref="/wallet" />

      <PreviewNotice text="Payments run only through authorised merchant gateways (Razorpay / PhonePe Business) settling directly to RMC's verified business bank account. Personal UPI IDs are never used. Live coin purchases remain gated until legal & merchant KYC approvals finish." />

      <form onSubmit={handleAttempt} className="rmc-surface space-y-4 rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <RmcImage
            src={BRAND_ASSETS.rmcCoin}
            alt="RMC Coin"
            className="h-12 w-12"
          />
          <div>
            <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
              RMC Coin top-up
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Purchased coins are never withdrawable as cash.
            </p>
          </div>
          <div className="ml-auto">
            <StatusPill label="Sandbox" tone="gold" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {[
            { id: "razorpay" as const, label: "Razorpay", sub: "UPI / Cards / NetBanking" },
            { id: "phonepe" as const, label: "PhonePe PG", sub: "Authorised Merchant UPI" },
          ].map((gw) => (
            <button
              key={gw.id}
              type="button"
              onClick={() => setGateway(gw.id)}
              className={`rounded-2xl border p-3 text-left transition ${
                gateway === gw.id
                  ? "border-[#00D5E8] bg-cyan-400/15"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              }`}
            >
              <p className="m-0 flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                {gateway === gw.id ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#00D5E8]" />
                ) : null}
                {gw.label}
              </p>
              <p className="m-0 mt-0.5 text-[11px] text-[var(--text-muted)]">
                {gw.sub}
              </p>
            </button>
          ))}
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

        <p className="m-0 text-xs text-[var(--text-muted)]">
          Formatted:{" "}
          <span className="font-bold text-[#FFD447]">
            {formatINRFromPaise(numericPaise, true)}
          </span>
        </p>

        <div className="flex items-start gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-[11px] text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Orders are created server-side and verified via signed webhooks — never from browser redirects. Connect `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (or `PHONEPE_MERCHANT_ID` / `PHONEPE_SALT_KEY`) in Vercel after business KYC approval.
          </span>
        </div>

        {orderInfo ? (
          <div className="rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] p-3 text-xs">
            <p className="m-0 font-bold text-[#00D5E8]">
              Order: {orderInfo.orderId}
            </p>
            <p className="m-0 mt-0.5 text-[var(--text-secondary)]">
              Gateway: {orderInfo.provider} • {orderInfo.isSandbox ? "Sandbox" : "Live"}
            </p>
          </div>
        ) : null}

        {feedback ? (
          <div className="rounded-xl border border-pink-400/40 bg-pink-500/10 p-3 text-xs text-[var(--text-primary)]">
            {feedback}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || !isAuthenticated}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-gold)] disabled:opacity-50"
        >
          <Lock className="h-4 w-4 text-[#F6AA36]" />
          {busy
            ? "Checking gateway..."
            : isAuthenticated
              ? "Check merchant payment availability"
              : "Sign in to check payment availability"}
        </button>
      </form>
    </AppShell>
  );
}
