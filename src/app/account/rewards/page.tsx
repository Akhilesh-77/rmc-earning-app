"use client";

import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { EmptyStateCard, PageTitleBar, StatusPill } from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";
import { formatDateTimeIN, formatINRFromPaise } from "@/lib/utils";

export default function RewardsPage() {
  const { rewardLedger } = useApp();

  return (
    <AppShell>
      <PageTitleBar
        title="Rewards"
        backHref="/account"
        rightSlot={
          <Link href="/earnings/history" className="text-xs font-semibold text-[#00D5E8]">
            Full history
          </Link>
        }
      />

      {rewardLedger.length === 0 ? (
        <EmptyStateCard
          icon={ACCOUNT_ICON_ASSETS.rewards}
          title="No campaign rewards credited yet."
          actionLabel="Go to Watch"
          actionHref="/watch"
        />
      ) : (
        <div className="space-y-2.5">
          {rewardLedger.map((r) => (
            <div key={r.id} className="rmc-surface flex items-center justify-between rounded-2xl p-3.5 text-xs">
              <div>
                <p className="m-0 font-bold text-[var(--text-primary)]">{r.campaignTitle}</p>
                <p className="m-0 text-[var(--text-muted)]">{formatDateTimeIN(r.date)}</p>
              </div>
              <div className="text-right">
                <p className="m-0 font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                  {formatINRFromPaise(r.amountPaise, true)}
                </p>
                <StatusPill label={r.isDemo ? "Demo" : r.status} tone="green" />
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
