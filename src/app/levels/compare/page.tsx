"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
} from "@/components/shared/UiPrimitives";
import {
  formatPaiseToINR,
  PROPOSED_MEMBERSHIP_PLANS,
} from "@/config/membership-plans";

export default function CompareLevelsPage() {
  const [selected, setSelected] = useState<string[]>(["L1", "L4", "L10"]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const plans = PROPOSED_MEMBERSHIP_PLANS.filter((p) => selected.includes(p.id));

  return (
    <AppShell>
      <PageTitleBar title="Compare Levels" backHref="/levels" />

      <PreviewNotice text="Select up to 3 plans to compare services, limits, and membership amounts." />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {PROPOSED_MEMBERSHIP_PLANS.map((plan) => (
          <button
            key={plan.id}
            type="button"
            onClick={() => toggle(plan.id)}
            className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
              selected.includes(plan.id)
                ? "border-cyan-400 bg-cyan-400/20 text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            {plan.id}
          </button>
        ))}
      </div>

      <div className="rmc-surface overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[480px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)]">
              <th className="p-3 text-[var(--text-muted)]">Feature</th>
              {plans.map((p) => (
                <th key={p.id} className="p-3 text-center">
                  <RmcImage
                    src={p.badgeUrl}
                    alt={p.name}
                    className="mx-auto mb-1 h-12 w-12"
                  />
                  <div className="font-bold text-[var(--text-primary)]">
                    {p.id} {p.name}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Membership amount
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                  {formatPaiseToINR(p.proposedPricePaise)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Duration
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center">
                  {p.durationDays} days
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Support tier
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center">
                  {p.supportTier}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Campaign limit
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center">
                  {p.maxConcurrentCampaigns} concurrent
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Categories
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center text-[var(--text-secondary)]">
                  {p.campaignCategories.join(", ")}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-3 font-semibold text-[var(--text-secondary)]">
                Sale status
              </td>
              {plans.map((p) => (
                <td key={p.id} className="p-3 text-center uppercase text-[var(--text-muted)]">
                  Coming Soon
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
