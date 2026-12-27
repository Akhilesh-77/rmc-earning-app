"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, PlayCircle, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  ModalSheet,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS, HOME_SHORTCUT_ASSETS } from "@/config/assets";
import { HOME_SHORTCUTS, SITE } from "@/config/site";
import { EMPTY_MEMBERSHIPS, PREVIEW_CAMPAIGNS } from "@/lib/demo/data";
import { formatINRFromPaise } from "@/lib/utils";
import type { AnnouncementItem } from "@/types/domain";

export default function HomePage() {
  const {
    announcements,
    acknowledgedAnnouncementIds,
    acknowledgeAnnouncement,
    promptInstallPwa,
    isAuthenticated,
    profile,
  } = useApp();

  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null);

  const urgentPending = announcements.find(
    (a) =>
      a.priority === "urgent" &&
      a.requiresAcknowledgement &&
      !acknowledgedAnnouncementIds.includes(a.id)
  );

  const featuredCampaigns = PREVIEW_CAMPAIGNS.slice(0, 2);

  return (
    <AppShell>
      {/* Urgent unacknowledged notice */}
      {urgentPending ? (
        <div className="mb-3 flex items-start justify-between gap-3 rounded-2xl border border-pink-400/45 bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-cyan-500/15 p-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <StatusPill label="Urgent" tone="pink" />
              <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                {urgentPending.title}
              </span>
            </div>
            <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
              {urgentPending.summary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedAnnouncement(urgentPending)}
            className="shrink-0 rounded-xl border border-pink-400/40 bg-pink-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)]"
          >
            Read
          </button>
        </div>
      ) : null}

      {/* Main mission banner */}
      <section className="rmc-surface-elevated relative overflow-hidden rounded-3xl">
        <div className="relative h-44 w-full sm:h-56">
          <img
            src={BRAND_ASSETS.bannerMain}
            alt="RMC — Real Movie Company"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111521]/95 via-[#171B27]/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="rounded-full bg-[#FFD447]/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-[#171B27]">
                {SITE.tagline}
              </span>
              {!isAuthenticated ? (
                <StatusPill label="Preview" tone="cyan" className="bg-[#171B27]/75 text-cyan-200 border-cyan-400/40" />
              ) : null}
            </div>
            <p className="m-0 max-w-md text-sm font-semibold leading-snug text-white sm:text-base">
              {SITE.mission}
            </p>
          </div>
        </div>
      </section>

      {/* Announcement ticker strip */}
      <section className="rmc-surface mt-3 flex items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2">
        <Link
          href="/announcements"
          aria-label="All announcements"
          className="flex shrink-0 items-center"
        >
          <RmcImage
            src={BRAND_ASSETS.announceIcon}
            alt="Announcements"
            className="h-7 w-7 rounded-lg"
          />
        </Link>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="animate-rmc-ticker gap-8 text-xs font-medium text-[var(--text-primary)]">
            {[...announcements, ...announcements].map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => setSelectedAnnouncement(item)}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-left hover:text-[#00D5E8]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFD447]" />
                <span>{item.title}:</span>
                <span className="text-[var(--text-secondary)]">
                  {item.summary}
                </span>
              </button>
            ))}
          </div>
        </div>
        <Link
          href="/announcements"
          className="shrink-0 text-[11px] font-semibold text-[#00D5E8]"
        >
          View all
        </Link>
      </section>

      {/* Two-column homepage shortcut grid (exact Part 4D order) */}
      <section className="mt-4" aria-label="Quick shortcuts">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HOME_SHORTCUTS.map((item) => {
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
                className={`rmc-surface group flex items-center gap-2.5 rounded-2xl p-2.5 transition active:scale-[0.98] ${borderTone}`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                  <RmcImage
                    src={item.icon}
                    alt={item.label}
                    className="h-10 w-10 transition-transform group-hover:scale-105"
                  />
                </div>
                <span className="min-w-0 text-xs font-bold leading-tight text-[var(--text-primary)] sm:text-[13px]">
                  {item.label}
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
            <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
              My Membership
            </h2>
            <p className="m-0 mt-0.5 text-xs text-[var(--text-secondary)]">
              {EMPTY_MEMBERSHIPS.length === 0
                ? "No active membership yet."
                : `${EMPTY_MEMBERSHIPS.length} active plan(s)`}
            </p>
          </div>
          <StatusPill label="Plans in draft" tone="gold" />
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
          <span className="text-[var(--text-muted)]">
            {isAuthenticated
              ? `Member ID: ${profile.memberCode}`
              : "Sign in to link your account."}
          </span>
          <Link
            href={isAuthenticated ? "/levels" : "/login"}
            className="inline-flex items-center gap-0.5 font-semibold text-[#00D5E8]"
          >
            {isAuthenticated ? "View plans" : "Sign in"}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Full-width Add Levels & Upgrade Levels artwork buttons (no duplicate HTML text) */}
      <section className="mt-3 flex flex-col gap-2.5" aria-label="Level actions">
        <Link
          href="/levels?view=add"
          aria-label="Add Levels"
          className="block w-full transition hover:scale-[1.01] hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D5E8] rounded-full"
        >
          <RmcImage
            src={HOME_SHORTCUT_ASSETS.addLevels}
            alt="Add Levels"
            className="block h-auto w-full object-contain"
          />
        </Link>

        <Link
          href="/levels?view=upgrade"
          aria-label="Upgrade Levels"
          className="block w-full transition hover:scale-[1.01] hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD447] rounded-full"
        >
          <RmcImage
            src={HOME_SHORTCUT_ASSETS.upgradeLevels}
            alt="Upgrade Levels"
            className="block h-auto w-full object-contain"
          />
        </Link>
      </section>

      {/* Featured demo campaigns */}
      <section className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Featured Campaigns
          </h2>
          <Link
            href="/watch"
            className="text-xs font-semibold text-[#00D5E8]"
          >
            Open Watch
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
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <StatusPill label={camp.isDemo ? "Demo slot" : camp.category} tone="cyan" className="bg-[#171B27]/80 text-cyan-200 border-cyan-400/40" />
                </div>
                <PlayCircle className="absolute bottom-2.5 right-2.5 h-8 w-8 text-white/90" />
              </div>
              <div className="p-3">
                <p className="m-0 truncate text-xs font-semibold text-[#F6AA36]">
                  {camp.sponsorName}
                </p>
                <h3 className="m-0 mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
                  {camp.title}
                </h3>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>{camp.durationSeconds}s clip</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {camp.rewardPaise > 0
                      ? `${formatINRFromPaise(camp.rewardPaise)} demo`
                      : "Info only"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tutorial & Company Update strip */}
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
              How to Use RMC
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Walkthrough video slot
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
              Real Movie Company
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Policies & support details
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        </Link>
      </section>

      {/* Announcement detail sheet */}
      <ModalSheet
        open={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || "Announcement"}
      >
        {selectedAnnouncement ? (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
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
              {selectedAnnouncement.isDemo ? (
                <StatusPill label="Preview notice" tone="neutral" />
              ) : null}
            </div>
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
                  Acknowledge
                </button>
              ) : null}
              <Link
                href="/announcements"
                onClick={() => setSelectedAnnouncement(null)}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--text-primary)]"
              >
                All notices
              </Link>
            </div>
          </div>
        ) : null}
      </ModalSheet>
    </AppShell>
  );
}
