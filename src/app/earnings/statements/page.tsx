"use client";

import React from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
} from "@/components/shared/UiPrimitives";
import { EARNINGS_ICON_ASSETS } from "@/config/assets";
import { sanitizeCsvCell } from "@/lib/utils";

export default function EarningsStatementsPage() {
  const { rewardLedger, profile } = useApp();

  const downloadCsv = () => {
    const header = [
      "Reference No",
      "Date",
      "Campaign",
      "Category",
      "Direction",
      "Amount INR",
      "Status",
      "Demo Flag",
    ]
      .map(sanitizeCsvCell)
      .join(",");

    const lines = rewardLedger.map((e) =>
      [
        e.referenceNo,
        e.date,
        e.campaignTitle,
        e.category,
        e.direction,
        (e.amountPaise / 100).toFixed(2),
        e.status,
        e.isDemo ? "DEMO" : "LIVE",
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );

    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rmc-statement-${profile.memberCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <PageTitleBar title="Earnings Statements" backHref="/earnings" />

      <PreviewNotice text="Statements contain actual recorded ledger transactions only. No projected or hypothetical earnings are included." />

      {rewardLedger.length === 0 ? (
        <EmptyStateCard
          icon={EARNINGS_ICON_ASSETS.statement}
          title="No transactions available to export yet."
        />
      ) : (
        <div className="rmc-surface rounded-2xl p-4">
          <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
            {rewardLedger.length} ledger entry(ies) ready
          </p>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            Includes demo flags where applicable.
          </p>
          <button
            type="button"
            onClick={downloadCsv}
            className="rmc-gradient-btn mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        </div>
      )}
    </AppShell>
  );
}
