"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { bankAccountSchema } from "@/lib/validation/schemas";
import { maskAccountNumber } from "@/lib/utils";

export default function BankAccountsPage() {
  const { bankAccounts, addBankAccountLocal, removeBankAccountLocal } = useApp();
  const [holder, setHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [accNum, setAccNum] = useState("");
  const [upiId, setUpiId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = bankAccountSchema.safeParse({
      accountHolderName: holder,
      bankName,
      ifscCode: ifsc,
      accountNumber: accNum,
      upiId,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid bank details.");
      return;
    }

    // Store ONLY the masked account number in UI state (never log or keep plaintext)
    addBankAccountLocal({
      id: `bank-${Date.now()}`,
      accountHolderName: parsed.data.accountHolderName,
      bankName: parsed.data.bankName,
      ifscCode: parsed.data.ifscCode,
      maskedAccountNumber: maskAccountNumber(parsed.data.accountNumber),
      verificationStatus: "pending",
      isPrimary: bankAccounts.length === 0,
    });
    setHolder("");
    setBankName("");
    setIfsc("");
    setAccNum("");
    setUpiId("");
  };

  return (
    <AppShell>
      <PageTitleBar title="Bank Accounts" backHref="/account" />

      <PreviewNotice text="Full account numbers are never stored or displayed in logs or normal UI. Only masked numbers and provider payout tokens are retained in production." />

      <form onSubmit={handleAdd} className="rmc-surface mb-4 space-y-3 rounded-3xl p-4">
        <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          Add bank account
        </h2>
        <input
          type="text"
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Account holder name"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <input
          type="text"
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          placeholder="Bank name"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase())}
            placeholder="IFSC code (e.g. HDFC0001234)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="password"
            inputMode="numeric"
            value={accNum}
            onChange={(e) => setAccNum(e.target.value.replace(/\D/g, ""))}
            placeholder="Account number"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </div>
        <input
          type="text"
          value={upiId}
          onChange={(e) => setUpiId(e.target.value.trim())}
          placeholder="UPI ID (optional, e.g. name@bank)"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <p className="m-0 text-[11px] text-[var(--text-muted)]">
          Never enter UPI PIN, OTP, card CVV, or banking passwords. Bank details are never saved in browser localStorage.
        </p>
        {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
        <button
          type="submit"
          className="rmc-gradient-btn w-full rounded-xl py-2.5 text-xs font-semibold"
        >
          Add Account
        </button>
      </form>

      {bankAccounts.length === 0 ? (
        <EmptyStateCard title="No bank accounts added yet." />
      ) : (
        <div className="space-y-2.5">
          {bankAccounts.map((acc) => (
            <div
              key={acc.id}
              className="rmc-surface flex items-center justify-between gap-3 rounded-2xl p-3.5 text-xs"
            >
              <div>
                <p className="m-0 font-bold text-[var(--text-primary)]">
                  {acc.bankName}
                </p>
                <p className="m-0 text-[var(--text-secondary)]">
                  {acc.accountHolderName} • {acc.maskedAccountNumber}
                </p>
                <p className="m-0 text-[var(--text-muted)]">IFSC: {acc.ifscCode}</p>
                <div className="mt-1.5 flex gap-1.5">
                  <StatusPill label={acc.verificationStatus} tone="gold" />
                  {acc.isPrimary ? <StatusPill label="Primary" tone="cyan" /> : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeBankAccountLocal(acc.id)}
                aria-label="Remove bank account"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-pink-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
