"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";
import { formatDateTimeIN, formatINRFromPaise } from "@/lib/utils";

interface PaymentTxRow {
  id: string;
  reference_no: string;
  amount_paise: number;
  provider: string;
  status: string;
  is_sandbox: boolean;
  created_at: string;
}

export default function PaymentHistoryPage() {
  const { isAuthenticated, getAccessToken } = useApp();
  const [rows, setRows] = useState<PaymentTxRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isAuthenticated) {
        if (active) setLoading(false);
        return;
      }
      const token = await getAccessToken();
      const res = await fetch("/api/payments/history", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null);
      if (active) {
        if (res?.ok) {
          const data = await res.json();
          setRows(Array.isArray(data.transactions) ? data.transactions : []);
        }
        setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, getAccessToken]);

  return (
    <AppShell>
      <PageTitleBar title="Payment History" backHref="/wallet" />

      {loading ? (
        <div className="rmc-surface rounded-2xl p-5 text-center text-xs text-[var(--text-muted)]">
          Loading payment records...
        </div>
      ) : rows.length === 0 ? (
        <EmptyStateCard
          icon={ACCOUNT_ICON_ASSETS.paymentHistory}
          title="No confirmed payments recorded yet."
          actionLabel="Back to Wallet"
          actionHref="/wallet"
        />
      ) : (
        <div className="space-y-2.5">
          {rows.map((tx) => (
            <div
              key={tx.id}
              className="rmc-surface flex items-center justify-between gap-3 rounded-2xl p-3.5 text-xs"
            >
              <div className="min-w-0">
                <p className="m-0 truncate font-mono font-bold text-[var(--text-primary)]">
                  {tx.reference_no}
                </p>
                <p className="m-0 mt-0.5 text-[var(--text-muted)]">
                  {tx.provider.toUpperCase()} • {formatDateTimeIN(tx.created_at)}
                </p>
                <div className="mt-1.5 flex gap-1.5">
                  <StatusPill
                    label={tx.status}
                    tone={
                      tx.status === "succeeded"
                        ? "green"
                        : tx.status === "failed"
                          ? "pink"
                          : "gold"
                    }
                  />
                  {tx.is_sandbox ? <StatusPill label="Sandbox" tone="cyan" /> : null}
                </div>
              </div>
              <p className="m-0 shrink-0 text-sm font-extrabold text-[#FFD447]">
                {formatINRFromPaise(tx.amount_paise, true)}
              </p>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
