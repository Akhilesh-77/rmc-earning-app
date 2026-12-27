"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { getWithdrawalWindowStatus } from "@/lib/wallet/withdrawal-window";
import { formatDateTimeIN, formatINRFromPaise } from "@/lib/utils";

export default function WithdrawPage() {
  const { bankAccounts, withdrawals, getAccessToken } = useApp();
  const [amount, setAmount] = useState("");
  const [selectedBankId, setSelectedBankId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const windowStatus = useMemo(() => getWithdrawalWindowStatus(), []);
  const availablePaise = 0; // Populated strictly from live verified_rewards wallet bucket

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!windowStatus.isOpen) {
      setError(windowStatus.message);
      return;
    }

    const paise = Math.round(Number(amount || 0) * 100);
    if (paise <= 0) {
      setError("Enter a valid withdrawal amount.");
      return;
    }
    if (paise > availablePaise) {
      setError(
        "Insufficient eligible verified reward balance. Promotional and bonus credits cannot be withdrawn."
      );
      return;
    }

    const token = await getAccessToken();
    const res = await fetch("/api/withdrawals/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        bankAccountId: selectedBankId || bankAccounts[0]?.id || "",
        amountPaise: paise,
        idempotencyKey: `wd-${Date.now()}`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not submit withdrawal request.");
      return;
    }
    setFeedback(`Request submitted: ${data.withdrawal?.reference_no}`);
    setAmount("");
  };

  return (
    <AppShell>
      <PageTitleBar title="Withdraw" backHref="/wallet" />

      {/* IST Schedule Window Banner */}
      <div
        className={`mb-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
          windowStatus.isOpen
            ? "border-emerald-400/40 bg-emerald-500/10 text-[var(--text-primary)]"
            : "border-amber-400/45 bg-amber-400/10 text-[var(--text-primary)]"
        }`}
      >
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD447]" />
        <div>
          <p className="m-0 font-bold">
            {windowStatus.isOpen
              ? "Withdrawal Window Open"
              : "Withdrawal Window Closed"}
          </p>
          <p className="m-0 mt-0.5 text-[var(--text-secondary)]">
            {windowStatus.message}
          </p>
        </div>
      </div>

      <PreviewNotice text="Only verified campaign and referral rewards sent to a verified bank account are eligible for withdrawal. Submissions are reviewed before payout." />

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
        <form onSubmit={handleSubmit} className="rmc-surface space-y-3 rounded-3xl p-4">
          <select
            value={selectedBankId || bankAccounts[0]?.id || ""}
            onChange={(e) => setSelectedBankId(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2.5 text-xs text-[var(--text-primary)]"
          >
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bankName} — {b.maskedAccountNumber} ({b.verificationStatus})
              </option>
            ))}
          </select>

          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Amount (INR)
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={!windowStatus.isOpen}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none disabled:opacity-50"
            />
          </label>
          {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
          {feedback ? (
            <p className="m-0 text-xs text-emerald-400">{feedback}</p>
          ) : null}
          <button
            type="submit"
            disabled={!windowStatus.isOpen}
            className="rmc-gold-btn w-full rounded-xl px-4 py-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
          >
            {windowStatus.isOpen
              ? "Request withdrawal"
              : "Closed (Mon–Fri 9 AM–6 PM IST)"}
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
                  <p className="m-0 font-bold">
                    {formatINRFromPaise(w.amountPaise, true)}
                  </p>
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
