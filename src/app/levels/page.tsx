"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, GitCompare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import {
  formatPaiseToINR,
  PROPOSED_MEMBERSHIP_PLANS,
} from "@/config/membership-plans";

export default function LevelsPage() {
  return (
    <AppShell>
      <PageTitleBar
        title="RMC Levels"
        rightSlot={
          <Link
            href="/levels/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[#00D5E8]"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Link>
        }
      />

      <PreviewNotice text="Proposed plans L1–L14 are currently in draft status. Live sales stay disabled until legal, service, and payment reviews are approved. Memberships are service tiers, not deposits or guaranteed-return plans." />

      <div className="rmc-surface mb-4 overflow-hidden rounded-3xl">
        <img
          src={BRAND_ASSETS.levelsOverview}
          alt="RMC 14 membership levels overview"
          className="h-36 w-full object-cover sm:h-44"
        />
      </div>

      {/* Full-width single-column membership rows on mobile */}
      <div className="space-y-3">
        {PROPOSED_MEMBERSHIP_PLANS.map((plan) => (
          <div
            key={plan.id}
            className="rmc-surface flex items-center gap-3 rounded-2xl p-3 transition hover:border-[var(--border-accent)]"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-tile-bg)] p-1.5">
              <RmcImage
                src={plan.badgeUrl}
                alt={`${plan.id} ${plan.name} badge`}
                className="h-14 w-14"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: plan.accentHex }}
                >
                  {plan.id}
                </span>
                <h2 className="m-0 truncate text-sm font-bold text-[var(--text-primary)]">
                  {plan.name}
                </h2>
                <StatusPill label="Draft" tone="gold" />
              </div>

              <p className="m-0 mt-1 text-xs font-semibold text-[var(--text-primary)]">
                Proposed: {formatPaiseToINR(plan.proposedPricePaise)} / yr
              </p>
              <p className="m-0 mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                {plan.supportTier} • {plan.campaignCategories.length} categories
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-1.5">
              <Link
                href={`/levels/${plan.slug}`}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-cyan-400"
              >
                Details
                <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                href={`/levels/${plan.slug}?action=add`}
                className="rounded-xl bg-amber-400/15 px-3 py-1 text-center text-[11px] font-semibold text-[#FFD447] [html[data-theme=light]_&]:bg-amber-100 [html[data-theme=light]_&]:text-amber-800"
              >
                Add / Info
              </Link>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
