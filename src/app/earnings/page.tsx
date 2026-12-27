"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
} from "@/components/shared/UiPrimitives";
import { EARNINGS_SHORTCUTS } from "@/config/site";
import { formatINRFromPaise } from "@/lib/utils";

export default function EarningsPage() {
  const { rewardLedger } = useApp();

  const stats = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);
    const yearKey = String(now.getFullYear());

    let total = 0;
    let today = 0;
    let month = 0;
    let year = 0;
    let pending = 0;
    let verifiedNonDemo = 0;

    for (const entry of rewardLedger) {
      const signed = entry.direction === "credit" ? entry.amountPaise : -entry.amountPaise;
      if (entry.status === "pending") {
        pending += Math.max(signed, 0);
        continue;
      }
      if (entry.status === "verified") {
        total += signed;
        if (!entry.isDemo) verifiedNonDemo += signed;
        if (entry.date.startsWith(todayKey)) today += signed;
        if (entry.date.startsWith(monthKey)) month += signed;
        if (entry.date.startsWith(yearKey)) year += signed;
      }
    }

    return {
      total,
      today,
      month,
      year,
      pending,
      withdrawable: Math.max(verifiedNonDemo, 0),
    };
  }, [rewardLedger]);

  return (
    <AppShell>
      <PageTitleBar title="Earnings" />

      <PreviewNotice text="Totals are calculated strictly from recorded ledger entries. No estimated or guaranteed returns are displayed." />

      {/* Summary metrics */}
      <section className="rmc-surface-elevated rounded-3xl p-4">
        <p className="m-0 text-xs font-medium text-[var(--text-secondary)]">
          Total verified earnings
        </p>
        <p className="rmc-gold-text m-0 mt-1 text-3xl font-extrabold">
          {formatINRFromPaise(stats.total, true)}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[10px] text-[var(--text-muted)]">Today</p>
            <p className="m-0 mt-0.5 text-xs font-bold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.today, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[10px] text-[var(--text-muted)]">This month</p>
            <p className="m-0 mt-0.5 text-xs font-bold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.month, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[10px] text-[var(--text-muted)]">This year</p>
            <p className="m-0 mt-0.5 text-xs font-bold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.year, true)}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3">
            <p className="m-0 text-[10px] font-medium text-emerald-300 [html[data-theme=light]_&]:text-emerald-800">
              Available to withdraw
            </p>
            <p className="m-0 mt-0.5 text-sm font-extrabold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.withdrawable, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-accent)] bg-cyan-500/10 p-3">
            <p className="m-0 text-[10px] font-medium text-cyan-300 [html[data-theme=light]_&]:text-cyan-800">
              Pending rewards
            </p>
            <p className="m-0 mt-0.5 text-sm font-extrabold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.pending, true)}
            </p>
          </div>
        </div>
      </section>

      {/* Exact 12 Earnings shortcuts from Part 7 */}
      <section className="mt-4">
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {EARNINGS_SHORTCUTS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="rmc-surface flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center transition hover:border-[var(--border-accent)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                <RmcImage src={item.icon} alt={item.label} className="h-9 w-9" />
              </div>
              <span className="text-[11px] font-semibold leading-tight text-[var(--text-primary)]">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
