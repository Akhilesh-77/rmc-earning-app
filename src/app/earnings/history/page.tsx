"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { EARNINGS_ICON_ASSETS } from "@/config/assets";
import { formatDateTimeIN, formatINRFromPaise } from "@/lib/utils";

export default function EarningsHistoryPage() {
  const { rewardLedger } = useApp();
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "pending" | "reversed">("all");

  const rows = useMemo(
    () =>
      rewardLedger.filter((r) =>
        statusFilter === "all" ? true : r.status === statusFilter
      ),
    [rewardLedger, statusFilter]
  );

  return (
    <AppShell>
      <PageTitleBar title="Earnings History" backHref="/earnings" />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {(["all", "verified", "pending", "reversed"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition ${
              statusFilter === status
                ? "border-cyan-400 bg-cyan-400/20 text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyStateCard
          icon={EARNINGS_ICON_ASSETS.history}
          title="No ledger entries yet."
          actionLabel="Open Watch"
          actionHref="/watch"
        />
      ) : (
        <div className="space-y-2.5">
          {rows.map((entry) => (
            <div key={entry.id} className="rmc-surface rounded-2xl p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="m-0 font-bold text-[var(--text-primary)]">
                    {entry.campaignTitle}
                  </p>
                  <p className="m-0 mt-0.5 text-[var(--text-secondary)]">
                    {entry.description}
                  </p>
                  <p className="m-0 mt-1 text-[11px] text-[var(--text-muted)]">
                    {formatDateTimeIN(entry.date)} • {entry.referenceNo}
                  </p>
                </div>
                <div className="text-right">
                  <p className="m-0 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {entry.direction === "credit" ? "+" : "-"}
                    {formatINRFromPaise(entry.amountPaise, true)}
                  </p>
                  <div className="mt-1 flex justify-end gap-1">
                    <StatusPill
                      label={entry.status}
                      tone={
                        entry.status === "verified"
                          ? "green"
                          : entry.status === "pending"
                            ? "gold"
                            : "pink"
                      }
                    />
                    {entry.isDemo ? <StatusPill label="Demo" tone="neutral" /> : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
