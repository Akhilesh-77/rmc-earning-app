"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SITE } from "@/config/site";
import { useApp } from "@/components/providers/AppProviders";

const STEPS = [
  {
    title: "Welcome to RMC",
    body: "Real Movie Company connects brands and users through short video campaigns and member services.",
  },
  {
    title: "Choose Your Language",
    body: "Tap the language icon in the top-left corner anytime to switch between English, Hindi, Tamil, Telugu, Marathi, and Kannada.",
  },
  {
    title: "Easy Navigation",
    body: "Use the bottom bar to move between Home, Watch, Levels, Earnings, and Account.",
  },
  {
    title: "Watch Eligible Videos",
    body: "Open Watch Reels to play licensed sponsor videos. Finish the required watch timer to unlock the reward check.",
  },
  {
    title: "Verified Campaign Rewards",
    body: "Rewards are confirmed by our backend against funded sponsor budgets and written to your immutable ledger.",
  },
  {
    title: "Membership Service Levels",
    body: "Explore L1 Starter through L14 RMC Legend on the Levels page to compare service tiers and benefits.",
  },
  {
    title: "Referrals",
    body: "Share your unique referral code from Account → Referrals. Referral bonuses apply only to funded marketing campaigns.",
  },
  {
    title: "Wallet & Withdrawals",
    body: "Balances stay strictly separated. Withdrawal requests open Monday–Friday, 9:00 AM–6:00 PM IST for verified rewards.",
  },
  {
    title: "Customer Support",
    body: `Need help? Tap the floating support button or email ${SITE.supportEmail}. You can replay this tutorial anytime from Help.`,
  },
];

export function OnboardingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { getAccessToken } = useApp();
  const [step, setStep] = useState(0);

  if (!open) return null;

  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  const persistCompletion = async (skipped: boolean) => {
    try {
      localStorage.setItem("rmc_onboarding_done", "true");
    } catch {}
    const token = await getAccessToken();
    await fetch("/api/onboarding/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ skipped, lastStep: step }),
    }).catch(() => {});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="RMC Onboarding Tutorial"
    >
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6 text-center">
        <div className="mb-3 flex items-center justify-between">
          <StatusPill
            label={`Step ${step + 1} / ${STEPS.length}`}
            tone="cyan"
          />
          <button
            type="button"
            onClick={() => void persistCompletion(true)}
            className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Skip tutorial
          </button>
        </div>

        <RmcImage
          src={BRAND_ASSETS.logoRound}
          alt="RMC"
          className="mx-auto mb-3 h-16 w-16 rounded-full"
        />

        <div className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-[#FFD447]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{SITE.tagline}</span>
        </div>

        <h2 className="m-0 text-lg font-extrabold text-[var(--text-primary)]">
          {current.title}
        </h2>
        <p className="m-0 mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {current.body}
        </p>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {STEPS.map((s, idx) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all ${
                idx === step
                  ? "w-6 bg-[#FFD447]"
                  : "w-1.5 bg-[var(--border-subtle)]"
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="rmc-gradient-btn inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-bold"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void persistCompletion(false)}
              className="rmc-gold-btn flex-1 rounded-xl py-2.5 text-xs font-bold"
            >
              Finish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
