"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { EmptyStateCard, PageTitleBar } from "@/components/shared/UiPrimitives";
import { formatINRFromPaise } from "@/lib/utils";

export default function EarningsCalendarPage() {
  const { rewardLedger } = useApp();
  const now = new Date();
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(now);

  const selectedDateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;

  const byDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of rewardLedger) {
      if (entry.status !== "verified") continue;
      const key = entry.date.slice(0, 10);
      const signed = entry.direction === "credit" ? entry.amountPaise : -entry.amountPaise;
      map.set(key, (map.get(key) || 0) + signed);
    }
    return map;
  }, [rewardLedger]);

  const selectedEntries = rewardLedger.filter((e) =>
    e.date.startsWith(selectedDateKey)
  );

  return (
    <AppShell>
      <PageTitleBar title="Earnings Calendar" backHref="/earnings" />

      <div className="rmc-surface rounded-3xl p-4">
        <h2 className="m-0 mb-3 text-center text-sm font-bold text-[var(--text-primary)]">
          {monthLabel}
        </h2>

        <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold text-[var(--text-muted)]">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <div key={`pad-${idx}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const totalPaise = byDate.get(key) || 0;
            const isSelected = day === selectedDay;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs transition ${
                  isSelected
                    ? "border-[#00D5E8] bg-cyan-400/20 font-bold text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                <span>{day}</span>
                {totalPaise > 0 ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FFD447]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="m-0 mb-2 text-sm font-bold text-[var(--text-primary)]">
          Records for {selectedDateKey}
        </h3>
        {selectedEntries.length === 0 ? (
          <EmptyStateCard title="No verified earnings recorded on this date." />
        ) : (
          <div className="space-y-2">
            {selectedEntries.map((entry) => (
              <div
                key={entry.id}
                className="rmc-surface flex items-center justify-between rounded-2xl p-3 text-xs"
              >
                <div>
                  <p className="m-0 font-bold text-[var(--text-primary)]">
                    {entry.campaignTitle}
                  </p>
                  <p className="m-0 text-[var(--text-muted)]">
                    Ref: {entry.referenceNo}
                    {entry.isDemo ? " • demo" : ""}
                  </p>
                </div>
                <span className="font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                  {formatINRFromPaise(entry.amountPaise, true)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
