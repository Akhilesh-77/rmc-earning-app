"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Share2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { ACCOUNT_ICON_ASSETS } from "@/config/assets";
import { formatDateIN } from "@/lib/utils";

interface ReferralRow {
  id: string;
  referred_user_id: string;
  referral_code: string;
  status: string;
  created_at: string;
}

export default function ReferralsPage() {
  const { profile, getAccessToken, isAuthenticated, t } = useApp();
  const [serverCode, setServerCode] = useState<string | null>(null);
  const [history, setHistory] = useState<ReferralRow[]>([]);
  const [stats, setStats] = useState({ totalAttributed: 0, verified: 0 });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch("/api/referrals/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (active && data.code) {
        setServerCode(data.code);
        setHistory(data.history || []);
        setStats(data.stats || { totalAttributed: 0, verified: 0 });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, getAccessToken]);

  const activeCode = serverCode || profile.memberCode;
  const referralUrl = `https://rmcearningapp.vercel.app/register?ref=${activeCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator
        .share({
          title: "RMC Earning App",
          text: `Join RMC Earning App using code: ${activeCode}`,
          url: referralUrl,
        })
        .catch(() => {});
    } else {
      await handleCopy();
    }
  };

  return (
    <AppShell>
      <PageTitleBar title={t("account.referrals")} backHref="/account" />

      <PreviewNotice text="No multi-level commissions. Referral rewards apply only from approved, genuinely funded marketing budgets—never from membership payments." />

      <section className="rmc-surface-elevated mb-4 rounded-3xl p-4 text-center">
        <p className="m-0 text-xs text-[var(--text-secondary)]">
          Your unique referral code
        </p>
        <p className="rmc-gold-text m-0 mt-1 font-mono text-2xl font-extrabold tracking-widest">
          {activeCode}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">Attributed</p>
            <p className="m-0 text-lg font-bold text-[var(--text-primary)]">
              {stats.totalAttributed}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">Verified</p>
            <p className="m-0 text-lg font-bold text-[#FFD447]">
              {stats.verified}
            </p>
          </div>
        </div>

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
          className="mt-3 inline-block text-xs font-semibold text-[#00D5E8]"
        >
          Read Referral Policy
        </Link>
      </section>

      {history.length === 0 ? (
        <EmptyStateCard
          icon={ACCOUNT_ICON_ASSETS.referrals}
          title="No referred accounts recorded yet."
        />
      ) : (
        <div className="space-y-2">
          {history.map((row) => (
            <div
              key={row.id}
              className="rmc-surface flex items-center justify-between rounded-2xl p-3 text-xs"
            >
              <div>
                <p className="m-0 font-mono font-semibold text-[var(--text-primary)]">
                  {row.referred_user_id.slice(0, 8)}...
                </p>
                <p className="m-0 text-[var(--text-muted)]">
                  {formatDateIN(row.created_at)}
                </p>
              </div>
              <StatusPill label={row.status} tone="cyan" />
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
