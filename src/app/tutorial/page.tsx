"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Film, PlayCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import {
  PageTitleBar,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";

export default function TutorialPage() {
  const [openModal, setOpenModal] = useState(false);

  return (
    <AppShell>
      <PageTitleBar title="How to Use RMC" backHref="/home" />

      <div className="rmc-surface overflow-hidden rounded-3xl">
        <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-[#111521] p-6 text-center">
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC Logo"
            className="mb-3 h-16 w-16 opacity-95"
          />
          <StatusPill label="Interactive Guide Ready" tone="cyan" />
          <button
            type="button"
            onClick={() => setOpenModal(true)}
            className="rmc-gold-btn mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
          >
            <PlayCircle className="h-4 w-4" />
            Replay Tutorial
          </button>
        </div>

        <div className="space-y-3 p-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-start gap-2.5">
            <Film className="mt-0.5 h-4 w-4 shrink-0 text-[#00D5E8]" />
            <div>
              <p className="m-0 font-bold text-[var(--text-primary)]">
                Quick guide
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>Create an account with Google or Email and accept the terms.</li>
                <li>Pick your preferred language from the top-left header.</li>
                <li>Open Watch Reels to complete eligible sponsor clips.</li>
                <li>Check verified earnings and separate wallet buckets.</li>
                <li>Submit withdrawals Mon–Fri, 9:00 AM–6:00 PM IST.</li>
              </ol>
            </div>
          </div>
          <Link
            href="/watch"
            className="rmc-gradient-btn inline-flex rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Go to Watch
          </Link>
        </div>
      </div>

      <OnboardingModal open={openModal} onClose={() => setOpenModal(false)} />
    </AppShell>
  );
}
