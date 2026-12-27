"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Copy, Share2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
} from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";

export default function ReferralsPage() {
  const { profile } = useApp();
  const [copied, setCopied] = useState(false);

  const referralUrl = `https://rmc.app/register?ref=${profile.memberCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator
        .share({
          title: "RMC Earning App",
          text: `Check out RMC Earning App. Invite code: ${profile.memberCode}`,
          url: referralUrl,
        })
        .catch(() => {});
    } else {
      await handleCopy();
    }
  };

  return (
    <AppShell>
      <PageTitleBar title="Referrals" backHref="/account" />

      <PreviewNotice text="No multi-level commissions. Referral rewards apply only when a funded, approved marketing campaign is active—never from membership purchases." />

      <section className="rmc-surface-elevated mb-4 rounded-3xl p-4 text-center">
        <p className="m-0 text-xs text-[var(--text-secondary)]">
          Your referral code
        </p>
        <p className="rmc-gold-text m-0 mt-1 font-mono text-2xl font-extrabold tracking-widest">
          {profile.memberCode}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] py-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="rmc-gradient-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold"
          >
            <Share2 className="h-3.5 w-3.5" />
            Invite
          </button>
        </div>
        <Link
          href="/legal/referral-policy"
          className="mt-3 inline-block text-[11px] font-semibold text-[#00D5E8]"
        >
          Read Referral Policy
        </Link>
      </section>

      <EmptyStateCard
        icon={ACCOUNT_ICON_ASSETS.referrals}
        title="No referred accounts recorded yet."
      />
    </AppShell>
  );
}
