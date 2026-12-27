"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { EmptyStateCard, PageTitleBar } from "@/components/shared/UiPrimitives";
import { EARNINGS_ICON_ASSETS } from "@/config/assets";
import { formatINRFromPaise } from "@/lib/utils";

export default function EarningsAnalyticsPage() {
  const { rewardLedger } = useApp();

  const categoryData = useMemo(() => {
    const map = new Map<string, { category: string; rupees: number; count: number }>();
    for (const entry of rewardLedger) {
      if (entry.status !== "verified") continue;
      const cur = map.get(entry.category) || {
        category: entry.category,
        rupees: 0,
        count: 0,
      };
      cur.rupees += entry.amountPaise / 100;
      cur.count += 1;
      map.set(entry.category, cur);
    }
    return Array.from(map.values());
  }, [rewardLedger]);

  return (
    <AppShell>
      <PageTitleBar title="Earnings Analytics" backHref="/earnings" />

      {categoryData.length === 0 ? (
        <EmptyStateCard
          icon={EARNINGS_ICON_ASSETS.analytics}
          title="No verified reward activity to chart yet."
          actionLabel="Explore Watch"
          actionHref="/watch"
        />
      ) : (
        <div className="space-y-4">
          <div className="rmc-surface rounded-3xl p-4">
            <h2 className="m-0 mb-3 text-sm font-bold text-[var(--text-primary)]">
              Verified rewards by category (INR)
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="rupees" fill="#00D5E8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rmc-surface overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="p-3">Category</th>
                  <th className="p-3 text-right">Entries</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {categoryData.map((row) => (
                  <tr key={row.category}>
                    <td className="p-3 font-medium text-[var(--text-primary)]">
                      {row.category}
                    </td>
                    <td className="p-3 text-right">{row.count}</td>
                    <td className="p-3 text-right font-bold">
                      {formatINRFromPaise(Math.round(row.rupees * 100), true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
