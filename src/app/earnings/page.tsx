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
import { formatINRFromPaise, formatINRLakhFromPaise } from "@/lib/utils";

const EARNINGS_KEY_MAP: Record<string, string> = {
  calendar: "earnings.calendar",
  history: "earnings.history",
  statement: "earnings.statement",
  membership: "earnings.membership",
  pending: "earnings.pendingRewards",
  referrals: "earnings.referrals",
  rewards: "earnings.rewards",
  coins: "earnings.walletCoins",
  withdraw: "earnings.withdraw",
  support: "earnings.support",
  analytics: "earnings.analytics",
  profile: "earnings.profile",
};

export default function EarningsPage() {
  const { rewardLedger, t } = useApp();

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
      const signed =
        entry.direction === "credit" ? entry.amountPaise : -entry.amountPaise;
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
      <PageTitleBar title={t("earnings.title")} />

      <PreviewNotice text={t("earnings.notice")} />

      <section className="rmc-surface-elevated rounded-3xl p-4">
        <p className="m-0 text-xs font-medium text-[var(--text-secondary)]">
          {t("earnings.total")}
        </p>
        <p className="rmc-gold-text m-0 mt-1 text-3xl font-extrabold">
          {formatINRFromPaise(stats.total, true)}
        </p>
        {stats.total >= 10000000 ? (
          <p className="m-0 text-xs font-semibold text-[#FFD447]">
            {formatINRLakhFromPaise(stats.total)}
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">
              {t("earnings.today")}
            </p>
            <p className="m-0 mt-0.5 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              {formatINRFromPaise(stats.today, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">
              {t("earnings.month")}
            </p>
            <p className="m-0 mt-0.5 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              {formatINRFromPaise(stats.month, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">
              {t("earnings.year")}
            </p>
            <p className="m-0 mt-0.5 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              {formatINRFromPaise(stats.year, true)}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3">
            <p className="m-0 text-[11px] font-medium text-emerald-300 [html[data-theme=light]_&]:text-emerald-800">
              {t("earnings.withdrawable")}
            </p>
            <p className="m-0 mt-0.5 text-base font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              {formatINRFromPaise(stats.withdrawable, true)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-accent)] bg-cyan-500/10 p-3">
            <p className="m-0 text-[11px] font-medium text-cyan-300 [html[data-theme=light]_&]:text-cyan-800">
              {t("earnings.pending")}
            </p>
            <p className="m-0 mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
              {formatINRFromPaise(stats.pending, true)}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-4">
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {EARNINGS_SHORTCUTS.map((item) => {
            const label = t(EARNINGS_KEY_MAP[item.id] || item.label);
            return (
              <Link
                key={item.id}
                href={item.href}
                className="rmc-surface flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center transition hover:border-[var(--border-accent)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                  <RmcImage src={item.icon} alt={label} className="h-10 w-10" />
                </div>
                <span className="text-xs font-semibold leading-tight text-[var(--text-primary)]">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
