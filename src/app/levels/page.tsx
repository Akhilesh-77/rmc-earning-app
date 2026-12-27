"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, GitCompare, Plus, ShoppingBag, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  ModalSheet,
  PageTitleBar,
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import {
  MAX_QUANTITY_PER_LEVEL,
  PROPOSED_MEMBERSHIP_PLANS,
  type MembershipPlanConfig,
} from "@/config/membership-plans";
import { formatINRFromPaise, formatINRLakhFromPaise } from "@/lib/utils";

export default function LevelsPage() {
  const { t, membershipQuantities } = useApp();
  const [showOverview, setShowOverview] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlanConfig | null>(
    null
  );

  // Highest owned level number (used to label Buy vs Upgrade)
  const highestOwnedLevel = PROPOSED_MEMBERSHIP_PLANS.reduce((max, p) => {
    const qty = membershipQuantities[p.id] || 0;
    return qty > 0 && p.levelNumber > max ? p.levelNumber : max;
  }, 0);

  return (
    <AppShell>
      <PageTitleBar
        title={t("levels.title")}
        rightSlot={
          <Link
            href="/levels/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[#00D5E8]"
          >
            <GitCompare className="h-3.5 w-3.5" />
            {t("levels.compare")}
          </Link>
        }
      />

      {/* Dedicated RMC LEVELS identity banner */}
      <section className="rmc-surface-elevated mb-4 flex items-center gap-4 overflow-hidden rounded-3xl p-4">
        <RmcImage
          src={BRAND_ASSETS.logoRound}
          alt="RMC"
          className="h-16 w-16 shrink-0 rounded-full drop-shadow-[0_0_14px_rgba(0,213,232,0.4)]"
        />
        <div className="min-w-0">
          <h2 className="rmc-gold-text m-0 text-xl font-black tracking-wide sm:text-2xl">
            RMC LEVELS
          </h2>
          <p className="m-0 mt-0.5 text-xs font-bold tracking-[0.2em] text-[#00D5E8]">
            WATCH • EARN • ENJOY
          </p>
        </div>
      </section>

      <PreviewNotice
        text={`Max ${MAX_QUANTITY_PER_LEVEL} quantity per level per user. Daily, monthly, and annual figures below are illustrative maximums conditional on funded sponsor campaign availability, eligibility, and completion — not guaranteed income.`}
      />

      {/* Full-width numeric level rows (no support-tier clutter) */}
      <div className="space-y-3.5 pb-20">
        {PROPOSED_MEMBERSHIP_PLANS.map((plan) => {
          const qty = membershipQuantities[plan.id] || 0;
          const isMaxed = qty >= MAX_QUANTITY_PER_LEVEL;
          const fullAmount = formatINRFromPaise(plan.proposedPricePaise);
          const lakhAmount =
            plan.proposedPricePaise >= 10000000
              ? ` (${formatINRLakhFromPaise(plan.proposedPricePaise)})`
              : "";

          const dailyPaise =
            plan.videosPerDay !== null && plan.rewardPerVideoPaise !== null
              ? plan.videosPerDay * plan.rewardPerVideoPaise
              : null;
          const monthlyPaise = dailyPaise !== null ? dailyPaise * 30 : null;
          const yearlyPaise = dailyPaise !== null ? dailyPaise * 365 : null;

          const primaryAction = isMaxed
            ? "Max 6/6"
            : qty > 0
              ? "Add"
              : highestOwnedLevel > 0 && plan.levelNumber > highestOwnedLevel
                ? "Upgrade"
                : "Buy";

          return (
            <div
              key={plan.id}
              className="rmc-surface rounded-2xl p-3.5 transition hover:border-[var(--border-accent)]"
            >
              {/* Top row: Badge + Name + Amount + Qty */}
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-tile-bg)] p-1.5">
                  <RmcImage
                    src={plan.badgeUrl}
                    alt={`${plan.id} ${plan.name}`}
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
                    <h2 className="m-0 truncate text-base font-bold text-[var(--text-primary)]">
                      {plan.name}
                    </h2>
                    <StatusPill
                      label={`${qty}/${MAX_QUANTITY_PER_LEVEL}`}
                      tone={isMaxed ? "pink" : qty > 0 ? "green" : "cyan"}
                    />
                  </div>

                  <p className="m-0 mt-1 text-base font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {fullAmount}
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                      {lakhAmount}
                    </span>
                  </p>
                </div>
              </div>

              {/* Clean numeric metrics grid (Illustrative max — conditional on campaign availability) */}
              <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-2">
                  <p className="m-0 text-[10px] font-medium text-[var(--text-muted)]">
                    Videos/day
                  </p>
                  <p className="m-0 mt-0.5 text-xs font-extrabold text-[var(--text-primary)]">
                    {plan.videosPerDay !== null ? plan.videosPerDay : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-2">
                  <p className="m-0 text-[10px] font-medium text-[var(--text-muted)]">
                    Daily max*
                  </p>
                  <p className="m-0 mt-0.5 text-xs font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {dailyPaise !== null ? formatINRFromPaise(dailyPaise) : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-2">
                  <p className="m-0 text-[10px] font-medium text-[var(--text-muted)]">
                    Monthly max*
                  </p>
                  <p className="m-0 mt-0.5 text-xs font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {monthlyPaise !== null ? formatINRFromPaise(monthlyPaise) : "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-2">
                  <p className="m-0 text-[10px] font-medium text-[var(--text-muted)]">
                    Annual max*
                  </p>
                  <p className="m-0 mt-0.5 text-xs font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {yearlyPaise !== null ? formatINRFromPaise(yearlyPaise) : "—"}
                  </p>
                </div>
              </div>
              <p className="m-0 mt-1.5 text-[10px] text-[var(--text-muted)]">
                *Illustrative maximum only; depends on funded campaign availability & completion.
              </p>

              {/* Action buttons: Buy / Add / Upgrade + Details */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isMaxed}
                  onClick={() => setSelectedPlan(plan)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                    isMaxed
                      ? "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                      : primaryAction === "Upgrade"
                        ? "rmc-gradient-btn"
                        : "rmc-gold-btn"
                  }`}
                >
                  {primaryAction === "Add" ? (
                    <Plus className="h-3.5 w-3.5" />
                  ) : primaryAction === "Upgrade" ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <ShoppingBag className="h-3.5 w-3.5" />
                  )}
                  {primaryAction}
                </button>

                <Link
                  href={`/levels/${plan.slug}`}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-cyan-400"
                >
                  {t("levels.details")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Prominent floating button ABOVE the customer-support icon */}
      <button
        type="button"
        onClick={() => setShowOverview(true)}
        className="rmc-gold-btn fixed bottom-[calc(env(safe-area-inset-bottom,0px)+150px)] right-3 z-40 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-xl transition hover:scale-105 active:scale-95 sm:right-6"
      >
        <Eye className="h-4 w-4" />
        {t("levels.viewActual")}
      </button>

      {/* Large readable modal for Actual RMC Levels overview artwork */}
      <ModalSheet
        open={showOverview}
        onClose={() => setShowOverview(false)}
        title={t("levels.actualTitle")}
      >
        <div className="max-h-[75dvh] overflow-auto rounded-2xl bg-[#111521] p-2">
          <img
            src={BRAND_ASSETS.levelsOverview}
            alt="Actual RMC Levels Overview"
            className="h-auto w-full rounded-xl object-contain"
          />
        </div>
      </ModalSheet>

      {/* Buy / Add / Upgrade Checkout Status Modal */}
      <ModalSheet
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={
          selectedPlan
            ? `${selectedPlan.id} — ${selectedPlan.name}`
            : "Membership"
        }
      >
        {selectedPlan ? (
          <div className="space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center justify-between">
              <span>Membership amount</span>
              <span className="text-sm font-extrabold text-[#FFD447]">
                {formatINRFromPaise(selectedPlan.proposedPricePaise)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Quantity limit</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {membershipQuantities[selectedPlan.id] || 0} /{" "}
                {MAX_QUANTITY_PER_LEVEL} max
              </span>
            </div>
            <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 text-[var(--text-primary)]">
              Online checkout is currently <strong>Coming Soon</strong> until PhonePe/UPI merchant credentials, Supabase connection, and legal approvals are completed. No money is charged.
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="rmc-gradient-btn flex-1 rounded-xl py-2.5 text-xs font-semibold"
              >
                Got it
              </button>
              <Link
                href={`/levels/${selectedPlan.slug}`}
                onClick={() => setSelectedPlan(null)}
                className="flex-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] py-2.5 text-center text-xs font-semibold text-[var(--text-primary)]"
              >
                Full details
              </Link>
            </div>
          </div>
        ) : null}
      </ModalSheet>
    </AppShell>
  );
}
