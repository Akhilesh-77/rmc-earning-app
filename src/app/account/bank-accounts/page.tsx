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

export default function BankAccountsPage() {
  const {
    bankAccounts,
    isAuthenticated,
    getAccessToken,
    refreshUserData,
    removeBankAccountLocal,
  } = useApp();
  const [holder, setHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [accNum, setAccNum] = useState("");
  const [upiId, setUpiId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isAuthenticated) {
      setError("Please sign in with Google to save a bank account.");
      return;
    }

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

    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/account/bank-accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save bank account.");
        return;
      }
      await refreshUserData();
      setMessage("Bank account saved securely.");
      setHolder("");
      setBankName("");
      setIfsc("");
      setAccNum("");
      setUpiId("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (id: string) => {
    const token = await getAccessToken();
    const res = await fetch(`/api/account/bank-accounts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => null);
    if (res?.ok) {
      removeBankAccountLocal(id);
      await refreshUserData();
    }
  };

  return (
    <AppShell>
      <PageTitleBar title="Bank Accounts" backHref="/account" />

      <PreviewNotice text="Full account numbers are never stored or displayed in logs or normal UI. Only masked numbers and secure verification hashes are retained in the database." />

      <form onSubmit={handleAdd} className="rmc-surface mb-4 space-y-3 rounded-3xl p-4">
        <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          Add bank account
        </h2>
        <input
          type="text"
          required
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Account holder name"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <input
          type="text"
          required
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          placeholder="Bank name"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            maxLength={11}
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="IFSC code (e.g. HDFC0001234)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm font-mono uppercase text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="password"
            required
            inputMode="numeric"
            maxLength={18}
            value={accNum}
            onChange={(e) => setAccNum(e.target.value.replace(/\D/g, ""))}
            placeholder="Account number"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm font-mono text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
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
        {message ? <p className="m-0 text-xs text-emerald-400">{message}</p> : null}
        <button
          type="submit"
          disabled={busy || !isAuthenticated}
          className="rmc-gradient-btn w-full rounded-xl py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          {busy ? "Saving..." : "Add Account"}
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
                onClick={() => void handleRemove(acc.id)}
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
