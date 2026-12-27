"use client";

import React from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { EMPTY_WALLET_BUCKETS } from "@/lib/demo/data";
import { formatINRFromPaise } from "@/lib/utils";

export default function WalletPage() {
  return (
    <AppShell>
      <PageTitleBar title="My Wallet" backHref="/account" />

      <PreviewNotice text="Wallet buckets stay strictly separated. Purchased coins, bonus coins, and pending rewards cannot be merged or withdrawn as cash." />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Link
          href="/wallet/add-money"
          className="rmc-surface flex items-center justify-center gap-2 rounded-2xl p-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-accent)]"
        >
          <ArrowDownLeft className="h-4 w-4 text-[#00D5E8]" />
          Add Money
        </Link>
        <Link
          href="/wallet/withdraw"
          className="rmc-gold-btn flex items-center justify-center gap-2 rounded-2xl p-3.5 text-xs font-bold"
        >
          <ArrowUpRight className="h-4 w-4" />
          Withdraw
        </Link>
      </div>

      <div className="space-y-3">
        {EMPTY_WALLET_BUCKETS.map((b) => (
          <div key={b.bucket} className="rmc-surface rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {b.bucket.includes("coin") ? (
                  <RmcImage
                    src={BRAND_ASSETS.rmcCoin}
                    alt="RMC Coin"
                    className="h-9 w-9 rounded-full"
                  />
                ) : null}
                <div>
                  <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                    {b.label}
                  </h2>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {b.isWithdrawable ? (
                      <StatusPill label="Withdrawable" tone="green" />
                    ) : (
                      <StatusPill label="Non-withdrawable" tone="neutral" />
                    )}
                    {!b.isEnabled ? (
                      <StatusPill label="Disabled" tone="pink" />
                    ) : null}
                  </div>
                </div>
              </div>
              <p className="m-0 text-base font-extrabold text-[var(--text-primary)]">
                {formatINRFromPaise(b.balancePaise, true)}
              </p>
            </div>
            <p className="m-0 mt-2.5 flex items-start gap-1.5 text-xs text-[var(--text-secondary)]">
              {!b.isEnabled ? (
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-400" />
              ) : null}
              <span>{b.note}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs font-semibold">
        <Link
          href="/wallet/transactions"
          className="rmc-surface rounded-2xl p-3 text-[var(--text-primary)]"
        >
          Transaction History
        </Link>
        <Link
          href="/wallet/payments"
          className="rmc-surface rounded-2xl p-3 text-[var(--text-primary)]"
        >
          Payment History
        </Link>
      </div>
    </AppShell>
  );
}
