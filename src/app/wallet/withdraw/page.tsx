"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { formatDateTimeIN, formatINRFromPaise } from "@/lib/utils";

export default function WithdrawPage() {
  const { bankAccounts, withdrawals } = useApp();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const availablePaise = 0; // Only live verified non-demo rewards qualify

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = Math.round(Number(amount || 0) * 100);
    if (paise <= 0) {
      setError("Enter a valid withdrawal amount.");
      return;
    }
    if (paise > availablePaise) {
      setError(
        "Insufficient eligible verified reward balance. Coins and bonus credits cannot be withdrawn."
      );
      return;
    }
    setError("Live payouts are disabled pending approval.");
  };

  return (
    <AppShell>
      <PageTitleBar title="Withdraw" backHref="/wallet" />

      <PreviewNotice text="Withdrawals are restricted strictly to Verified Campaign Rewards sent to a verified bank account. Purchased and promotional coins cannot be withdrawn." />

      <div className="rmc-surface-elevated mb-4 rounded-3xl p-4">
        <p className="m-0 text-xs text-[var(--text-secondary)]">
          Eligible withdrawable balance
        </p>
        <p className="rmc-gold-text m-0 mt-1 text-3xl font-extrabold">
          {formatINRFromPaise(availablePaise, true)}
        </p>
      </div>

      {bankAccounts.length === 0 ? (
        <EmptyStateCard
          title="Add a bank account before requesting a withdrawal."
          actionLabel="Add Bank Account"
          actionHref="/account/bank-accounts"
        />
      ) : (
        <form onSubmit={handleSubmit} className="rmc-surface rounded-3xl p-4">
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Amount (INR)
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
            />
          </label>
          {error ? (
            <p className="m-0 mt-2 text-xs text-pink-400">{error}</p>
          ) : null}
          <button
            type="submit"
            className="rmc-gold-btn mt-4 w-full rounded-xl px-4 py-3 text-xs font-bold"
          >
            Request withdrawal
          </button>
        </form>
      )}

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Withdrawal history
          </h2>
          <Link
            href="/legal/withdrawal-policy"
            className="text-xs font-semibold text-[#00D5E8]"
          >
            Policy
          </Link>
        </div>
        {withdrawals.length === 0 ? (
          <EmptyStateCard title="No withdrawal requests yet." />
        ) : (
          <div className="space-y-2">
            {withdrawals.map((w) => (
              <div
                key={w.id}
                className="rmc-surface flex items-center justify-between rounded-2xl p-3 text-xs"
              >
                <div>
                  <p className="m-0 font-bold text-[var(--text-primary)]">
                    {w.referenceNo}
                  </p>
                  <p className="m-0 text-[var(--text-muted)]">
                    {w.maskedBank} • {formatDateTimeIN(w.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="m-0 font-bold">{formatINRFromPaise(w.amountPaise, true)}</p>
                  <StatusPill label={w.status} tone="gold" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
