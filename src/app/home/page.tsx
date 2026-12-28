"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, PlayCircle, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  ModalSheet,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { GoogleSignInButton } from "@/components/shared/GoogleSignInButton";
import { BRAND_ASSETS, HOME_SHORTCUT_ASSETS, SAMPLE_PORTRAITS } from "@/config/assets";
import { HOME_SHORTCUTS } from "@/config/site";
import { EMPTY_MEMBERSHIPS, PREVIEW_CAMPAIGNS } from "@/lib/demo/data";
import { formatINRFromPaise } from "@/lib/utils";
import type { AnnouncementItem } from "@/types/domain";

const SHORTCUT_KEY_MAP: Record<string, string> = {
  watch: "home.shortcut.watch",
  levels: "home.shortcut.levels",
  "daily-tasks": "home.shortcut.dailyTasks",
  earnings: "home.shortcut.earnings",
  invite: "home.shortcut.invite",
  download: "home.shortcut.download",
  membership: "home.shortcut.membership",
  wallet: "home.shortcut.wallet",
};

export default function HomePage() {
  const {
    announcements,
    acknowledgedAnnouncementIds,
    acknowledgeAnnouncement,
    promptInstallPwa,
    isAuthenticated,
    profile,
    t,
  } = useApp();

  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [authError, setAuthError] = useState<string | null>(null);

  // Cycle announcements one by one cleanly
  useEffect(() => {
    if (announcements.length <= 1) return;
    const id = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % announcements.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [announcements.length]);

  const activeAnnouncement = announcements[tickerIdx] || announcements[0];

  const urgentPending = announcements.find(
    (a) =>
      a.priority === "urgent" &&
      a.requiresAcknowledgement &&
      !acknowledgedAnnouncementIds.includes(a.id)
  );

  const featuredCampaigns = PREVIEW_CAMPAIGNS.slice(0, 2);

  return (
    <AppShell>
      {/* Prominent urgent announcement panel */}
      {urgentPending ? (
        <div className="mb-3.5 flex min-h-[76px] items-center justify-between gap-3 rounded-2xl border border-pink-400/45 bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-cyan-500/15 p-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <StatusPill label={t("home.announcements.urgent")} tone="pink" />
              <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                {urgentPending.title}
              </span>
            </div>
            <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {urgentPending.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedAnnouncement(urgentPending)}
            className="shrink-0 rounded-xl border border-pink-400/40 bg-pink-500/20 px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            {t("home.announcements.read")}
          </button>
        </div>
      ) : null}

      {/* Main mission banner (no duplicate tagline overlaid on supplied artwork) */}
      <section className="rmc-surface-elevated relative overflow-hidden rounded-3xl">
        <div className="relative h-48 w-full sm:h-60">
          <img
            src={BRAND_ASSETS.bannerMain}
            alt="RMC — Real Movie Company"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111521]/92 via-[#171B27]/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <p className="m-0 max-w-md text-sm font-semibold leading-snug text-white sm:text-base">
              {t("home.mission")}
            </p>
          </div>
        </div>
      </section>

      {/* Prominent front-page Google Sign-In CTA for signed-out visitors */}
      {!isAuthenticated ? (
        <section
          aria-label="Sign in"
          className="rmc-surface-elevated mt-3 rounded-3xl border border-[#00D5E8]/40 p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <StatusPill label="New & Existing Members" tone="gold" />
              </div>
              <h2 className="m-0 mt-1.5 text-base font-extrabold text-[var(--text-primary)]">
                Sign in or create your RMC account
              </h2>
              <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Continue with Google to watch eligible campaigns and track verified rewards.
              </p>
            </div>
            <div className="w-full shrink-0 sm:w-64">
              <GoogleSignInButton
                label="Sign in with Google"
                onError={setAuthError}
              />
            </div>
          </div>
          {authError ? (
            <p className="m-0 mt-2 text-xs text-pink-400">{authError}</p>
          ) : null}
        </section>
      ) : null}

      {/* Taller one-by-one announcement panel */}
      {activeAnnouncement ? (
        <section className="rmc-surface mt-3 flex min-h-[82px] items-center gap-3.5 rounded-2xl px-4 py-3">
          <Link
            href="/announcements"
            aria-label={t("home.announcements.allNotices")}
            className="flex shrink-0 items-center"
          >
            <RmcImage
              src={BRAND_ASSETS.announceIcon}
              alt="Announcements"
              className="h-10 w-10 rounded-xl"
            />
          </Link>

          <button
            type="button"
            onClick={() => setSelectedAnnouncement(activeAnnouncement)}
            className="min-w-0 flex-1 text-left transition hover:opacity-90"
          >
            <div className="flex items-center gap-2">
              <StatusPill
                label={activeAnnouncement.priority}
                tone={
                  activeAnnouncement.priority === "urgent"
                    ? "pink"
                    : activeAnnouncement.priority === "important"
                      ? "gold"
                      : "cyan"
                }
              />
              <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                {activeAnnouncement.title}
              </span>
            </div>
            <p className="m-0 mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {activeAnnouncement.summary}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              {announcements.map((a, i) => (
                <span
                  key={a.id}
                  className={`h-1.5 rounded-full transition-all ${
                    i === tickerIdx
                      ? "w-5 bg-[#FFD447]"
                      : "w-1.5 bg-[var(--border-subtle)]"
                  }`}
                />
              ))}
            </div>
          </button>

          <Link
            href="/announcements"
            className="shrink-0 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[#00D5E8]"
          >
            {t("system.viewAll")}
          </Link>
        </section>
      ) : null}

      {/* Two-column homepage shortcut grid */}
      <section className="mt-4" aria-label="Quick shortcuts">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HOME_SHORTCUTS.map((item) => {
            const label = t(SHORTCUT_KEY_MAP[item.id] || item.label);
            const borderTone = {
              cyan: "hover:border-cyan-400/60",
              gold: "hover:border-amber-400/60",
              pink: "hover:border-pink-400/60",
              amber: "hover:border-orange-400/60",
              blue: "hover:border-blue-400/60",
              purple: "hover:border-purple-400/60",
            }[item.accent];

            const inner = (
              <div
                className={`rmc-surface group flex items-center gap-3 rounded-2xl p-3 transition active:scale-[0.98] ${borderTone}`}
              >
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                  <RmcImage
                    src={item.icon}
                    alt={label}
                    className="h-11 w-11 transition-transform group-hover:scale-105"
                  />
                </div>
                <span className="min-w-0 text-sm font-bold leading-tight text-[var(--text-primary)]">
                  {label}
                </span>
              </div>
            );

            if ("isInstallAction" in item && item.isInstallAction) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void promptInstallPwa()}
                  className="text-left"
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link key={item.id} href={item.href}>
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Membership summary */}
      <section className="rmc-surface mt-4 rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
              {t("home.membership.title")}
            </h2>
            <p className="m-0 mt-0.5 text-xs text-[var(--text-secondary)]">
              {EMPTY_MEMBERSHIPS.length === 0
                ? t("home.membership.none")
                : `${EMPTY_MEMBERSHIPS.length} ${t("home.membership.active")}`}
            </p>
          </div>
          <StatusPill label={t("system.comingSoon")} tone="gold" />
        </div>

        {/* Clean progress track */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00D5E8] via-[#168BFF] to-[#FFD447]"
            style={{ width: EMPTY_MEMBERSHIPS.length > 0 ? "45%" : "0%" }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
          <span className="text-[var(--text-muted)]">
            {isAuthenticated
              ? `ID: ${profile.memberCode}`
              : t("home.membership.signInToLink")}
          </span>
          <Link
            href={isAuthenticated ? "/levels" : "/login"}
            className="inline-flex items-center gap-0.5 font-semibold text-[#00D5E8]"
          >
            {isAuthenticated
              ? t("home.membership.viewPlans")
              : t("system.signIn")}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Full-width tight Add Levels & Upgrade Levels buttons with subtle animated border */}
      <section className="mt-2.5 flex flex-col gap-2" aria-label="Level actions">
        <div className="rmc-animated-ring">
          <Link
            href="/levels?view=add"
            aria-label={t("levels.addLevel")}
            className="block w-full overflow-hidden rounded-full bg-[#111521] transition hover:brightness-110 active:scale-[0.99]"
          >
            <RmcImage
              src={HOME_SHORTCUT_ASSETS.addLevels}
              alt="Add Levels"
              className="block h-auto w-full object-contain"
            />
          </Link>
        </div>

        <div className="rmc-animated-ring">
          <Link
            href="/levels?view=upgrade"
            aria-label={t("levels.upgradeLevel")}
            className="block w-full overflow-hidden rounded-full bg-[#111521] transition hover:brightness-110 active:scale-[0.99]"
          >
            <RmcImage
              src={HOME_SHORTCUT_ASSETS.upgradeLevels}
              alt="Upgrade Levels"
              className="block h-auto w-full object-contain"
            />
          </Link>
        </div>
      </section>

      {/* Featured campaigns */}
      <section className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
            {t("home.featured")}
          </h2>
          <Link href="/watch" className="text-xs font-semibold text-[#00D5E8]">
            {t("home.openWatch")}
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {featuredCampaigns.map((camp) => (
            <Link
              key={camp.id}
              href={`/watch?clip=${camp.slug}`}
              className="rmc-surface group overflow-hidden rounded-2xl transition hover:border-[var(--border-accent)]"
            >
              <div className="relative h-36 w-full overflow-hidden bg-[#171B27]">
                {camp.posterUrl ? (
                  <img
                    src={camp.posterUrl}
                    alt={camp.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#111521]/90 via-transparent to-transparent" />
                <PlayCircle className="absolute bottom-2.5 right-2.5 h-8 w-8 text-white/90" />
              </div>
              <div className="p-3">
                <p className="m-0 truncate text-xs font-semibold text-[#F6AA36]">
                  {camp.sponsorName}
                </p>
                <h3 className="m-0 mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
                  {camp.title}
                </h3>
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>{camp.durationSeconds}s clip</span>
                  <span className="font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                    {camp.rewardPaise > 0
                      ? formatINRFromPaise(camp.rewardPaise)
                      : "Info"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tutorial & Company cards */}
      <section className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          href="/tutorial"
          className="rmc-surface flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-[var(--border-accent)]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#00D5E8]/25 to-[#168BFF]/25 text-[#00D5E8]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
              {t("home.tutorial")}
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              {t("home.tutorialSub")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        </Link>

        <Link
          href="/about"
          className="rmc-surface flex items-center gap-3 rounded-2xl p-3.5 transition hover:border-[var(--border-gold)]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-[#FFD447]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-sm font-bold text-[var(--text-primary)]">
              {t("home.company")}
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              {t("home.companySub")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        </Link>
      </section>

      {/* Top 3 Monthly Leaderboard Podium (verified Supabase ledger entries only) */}
      <section className="rmc-surface mt-5 rounded-3xl p-4" aria-label="Monthly top 3 leaderboard">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#FFD447]" />
            <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
              Top 3 This Month
            </h2>
          </div>
          <StatusPill label="Verified ledger" tone="cyan" />
        </div>

        <div className="grid grid-cols-3 items-end gap-2 text-center">
          {[
            { rank: 2, ring: "border-slate-300", label: "#2", height: "pt-3 pb-3", img: SAMPLE_PORTRAITS[1] },
            { rank: 1, ring: "border-[#FFD447]", label: "#1", height: "pt-4 pb-4", img: SAMPLE_PORTRAITS[0] },
            { rank: 3, ring: "border-amber-600", label: "#3", height: "pt-2.5 pb-2.5", img: SAMPLE_PORTRAITS[2] },
          ].map((slot) => (
            <div
              key={slot.rank}
              className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 ${slot.height}`}
            >
              <span className="text-xs font-extrabold text-[#FFD447]">
                {slot.label}
              </span>
              <div
                className={`mx-auto mt-1.5 h-12 w-12 overflow-hidden rounded-full border-2 ${slot.ring} bg-[var(--icon-tile-bg)]`}
              >
                <RmcImage
                  src={slot.img}
                  alt={`Rank ${slot.rank} slot`}
                  className="h-full w-full object-cover opacity-80"
                />
              </div>
              <p className="m-0 mt-1.5 truncate text-[11px] font-semibold text-[var(--text-secondary)]">
                Pending data
              </p>
              <p className="m-0 mt-0.5 text-xs font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                —
              </p>
            </div>
          ))}
        </div>

        <p className="m-0 mt-3 text-center text-[11px] leading-relaxed text-[var(--text-muted)]">
          Rankings populate automatically from real monthly verified reward ledger totals once live campaigns run and privacy consent is enabled.
        </p>
      </section>

      <ModalSheet
        open={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || "Announcement"}
      >
        {selectedAnnouncement ? (
          <div className="space-y-4 text-sm">
            <StatusPill
              label={selectedAnnouncement.priority}
              tone={
                selectedAnnouncement.priority === "urgent"
                  ? "pink"
                  : selectedAnnouncement.priority === "important"
                    ? "gold"
                    : "cyan"
              }
            />
            <p className="m-0 leading-relaxed text-[var(--text-secondary)]">
              {selectedAnnouncement.body}
            </p>
            <div className="flex gap-2">
              {selectedAnnouncement.requiresAcknowledgement ? (
                <button
                  type="button"
                  onClick={() => {
                    acknowledgeAnnouncement(selectedAnnouncement.id);
                    setSelectedAnnouncement(null);
                  }}
                  className="rmc-gradient-btn flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  {t("home.announcements.acknowledge")}
                </button>
              ) : null}
              <Link
                href="/announcements"
                onClick={() => setSelectedAnnouncement(null)}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-primary)]"
              >
                {t("home.announcements.allNotices")}
              </Link>
            </div>
          </div>
        ) : null}
      </ModalSheet>
    </AppShell>
  );
}
