"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, GitCompare } from "lucide-react";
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
import { PROPOSED_MEMBERSHIP_PLANS } from "@/config/membership-plans";
import { formatINRFromPaise, formatINRLakhFromPaise } from "@/lib/utils";

export default function LevelsPage() {
  const { t } = useApp();
  const [showOverview, setShowOverview] = useState(false);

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

      <PreviewNotice text={t("levels.notice")} />

      {/* Full-width mobile rows for L1–L14 */}
      <div className="space-y-3 pb-16">
        {PROPOSED_MEMBERSHIP_PLANS.map((plan) => {
          const fullAmount = formatINRFromPaise(plan.proposedPricePaise);
          const lakhAmount =
            plan.proposedPricePaise >= 10000000
              ? ` (${formatINRLakhFromPaise(plan.proposedPricePaise)})`
              : "";

          return (
            <div
              key={plan.id}
              className="rmc-surface flex items-center gap-3.5 rounded-2xl p-3.5 transition hover:border-[var(--border-accent)]"
            >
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
                  <StatusPill label={t("system.comingSoon")} tone="cyan" />
                </div>

                <p className="m-0 mt-1 text-sm font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                  {fullAmount}
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {lakhAmount}
                  </span>
                </p>
                <p className="m-0 mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                  {plan.supportTier} • {plan.campaignCategories.length} categories
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-1.5">
                <Link
                  href={`/levels/${plan.slug}`}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-cyan-400"
                >
                  {t("levels.details")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Prominent floating button ABOVE the floating customer-support icon */}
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
    </AppShell>
  );
}
