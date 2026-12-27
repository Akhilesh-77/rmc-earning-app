"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  Info,
  Maximize2,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  ModalSheet,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS, WATCH_ASSETS } from "@/config/assets";
import { PREVIEW_CAMPAIGNS } from "@/lib/demo/data";
import { formatDateIN, formatINRFromPaise } from "@/lib/utils";
import type { WatchCampaign } from "@/types/domain";

export default function WatchPage() {
  const {
    likedCampaignIds,
    toggleLikeCampaign,
    savedCampaignIds,
    toggleSaveCampaign,
    addDemoLedgerEntry,
    profile,
    isAuthenticated,
    getIdToken,
  } = useApp();

  const [tab, setTab] = useState<"feed" | "saved">("feed");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [rewardBanner, setRewardBanner] = useState<{
    amountPaise: number;
    referenceNo: string;
    message: string;
    isDemo: boolean;
  } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [infoCampaign, setInfoCampaign] = useState<WatchCampaign | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const visibleCampaigns =
    tab === "saved"
      ? PREVIEW_CAMPAIGNS.filter((c) => savedCampaignIds.includes(c.id))
      : PREVIEW_CAMPAIGNS;

  const activeCampaign = visibleCampaigns[activeIndex] || visibleCampaigns[0];

  useEffect(() => {
    if (!activeCampaign || !isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedMap((prev) => {
        const cur = prev[activeCampaign.id] || 0;
        const next = Math.min(cur + 1, activeCampaign.durationSeconds);
        return { ...prev, [activeCampaign.id]: next };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeCampaign, isPlaying]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || visibleCampaigns.length === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < visibleCampaigns.length) {
      setActiveIndex(idx);
    }
  };

  const handleShare = async (camp: WatchCampaign) => {
    const refQuery = isAuthenticated ? `?ref=${profile.memberCode}` : "";
    const shareUrl = `${window.location.origin}/watch?clip=${camp.slug}${refQuery}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: camp.title,
          text: `${camp.sponsorName} on RMC Earning App`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setToast("Share link copied.");
      }
    } catch {
      setToast("Could not share right now.");
    }
  };

  const handleVerifyReward = async (camp: WatchCampaign) => {
    if (verifyingId) return;
    const watchedSeconds = elapsedMap[camp.id] || 0;
    if (watchedSeconds < camp.minWatchSeconds) {
      setToast(`Watch ${camp.minWatchSeconds - watchedSeconds}s more first.`);
      return;
    }

    setVerifyingId(camp.id);
    try {
      const token = await getIdToken();
      const idempotencyKey = `${camp.id}:${profile.userId}:demo-v1`;
      const res = await fetch("/api/rewards/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          campaignId: camp.id,
          watchedSeconds,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setToast(data.message || data.error || "Could not verify completion.");
        return;
      }

      // Only trigger confetti AFTER confirmed server response
      setShowConfetti(true);
      setRewardBanner({
        amountPaise: data.amountPaise || camp.rewardPaise,
        referenceNo: data.referenceNo || "DEMO",
        message: data.message,
        isDemo: Boolean(data.isDemo),
      });
      if (data.isDemo && data.amountPaise) {
        addDemoLedgerEntry({
          id: data.referenceNo,
          referenceNo: data.referenceNo,
          date: new Date().toISOString(),
          campaignTitle: camp.title,
          description: "Demo server verification entry (not withdrawable)",
          category: camp.category,
          amountPaise: data.amountPaise,
          direction: "credit",
          status: "verified",
          isDemo: true,
        });
      }
      window.setTimeout(() => setShowConfetti(false), 3200);
    } catch {
      setToast("Network error during reward check.");
    } finally {
      setVerifyingId(null);
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  return (
    <AppShell hideSupport fullBleed>
      {/* Feed / Saved switch bar */}
      <div className="mx-auto flex max-w-md items-center justify-between px-3 py-2">
        <div className="flex gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => {
              setTab("feed");
              setActiveIndex(0);
            }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "feed"
                ? "bg-[#168BFF] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Watch Feed
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("saved");
              setActiveIndex(0);
            }}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "saved"
                ? "bg-[#168BFF] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Saved ({savedCampaignIds.length})
          </button>
        </div>

        <button
          type="button"
          onClick={handleFullscreen}
          aria-label="Toggle fullscreen"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Confetti overlay (only after server confirmation) */}
      {showConfetti ? (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <img
            src={BRAND_ASSETS.confettiAnimation}
            alt="Reward confirmed"
            className="h-full w-full object-cover opacity-90"
          />
        </div>
      ) : null}

      {toast ? (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full border border-[var(--border-accent)] bg-[#171B27]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      {visibleCampaigns.length === 0 ? (
        <div className="mx-auto mt-10 max-w-sm px-4 text-center">
          <div className="rmc-surface rounded-3xl p-6">
            <Bookmark className="mx-auto mb-2 h-8 w-8 text-[#00D5E8]" />
            <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              No saved clips yet.
            </p>
            <button
              type="button"
              onClick={() => setTab("feed")}
              className="rmc-gradient-btn mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Browse clips
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="rmc-scroll-hide mx-auto h-[calc(100dvh-190px)] max-w-md snap-y snap-mandatory overflow-y-auto px-2 sm:px-0"
        >
          {visibleCampaigns.map((camp) => {
            const elapsed = elapsedMap[camp.id] || 0;
            const pct = Math.min(100, (elapsed / camp.durationSeconds) * 100);
            const isLiked = likedCampaignIds.includes(camp.id);
            const isSaved = savedCampaignIds.includes(camp.id);
            const readyToVerify =
              camp.rewardPaise > 0 && elapsed >= camp.minWatchSeconds;

            return (
              <article
                key={camp.id}
                className="relative mb-3 flex h-full snap-start flex-col justify-end overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[#0f1320]"
              >
                {/* Video or Poster Preview */}
                {camp.videoUrl ? (
                  <video
                    src={camp.videoUrl}
                    poster={camp.posterUrl}
                    playsInline
                    muted={isMuted}
                    autoPlay={isPlaying}
                    loop={false}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={camp.posterUrl || BRAND_ASSETS.bannerMain}
                    alt={camp.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-80"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090c14]/95 via-[#090c14]/25 to-[#090c14]/45" />

                {/* Top bar inside player */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <StatusPill
                      label={camp.isDemo ? "Demo preview" : camp.category}
                      tone="cyan"
                      className="bg-black/55 text-cyan-200 border-cyan-400/40"
                    />
                    {camp.isDailyTask ? (
                      <StatusPill
                        label="Daily task"
                        tone="gold"
                        className="bg-black/55 text-amber-200 border-amber-400/40"
                      />
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? "Pause clip" : "Play clip"}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? "Unmute" : "Mute"}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Right-side social/reward controls column */}
                <div className="absolute bottom-24 right-2.5 z-10 flex flex-col items-center gap-3.5">
                  {/* Large gold earning badge ABOVE Like button */}
                  <button
                    type="button"
                    onClick={() => void handleVerifyReward(camp)}
                    disabled={camp.rewardPaise <= 0 || verifyingId === camp.id}
                    aria-label="Campaign reward badge"
                    className="relative flex h-16 w-16 flex-col items-center justify-center transition hover:scale-105 active:scale-95 disabled:opacity-75"
                  >
                    <RmcImage
                      src={WATCH_ASSETS.earningBadge}
                      alt="Reward badge"
                      className="h-16 w-16 drop-shadow-lg"
                    />
                    <span className="absolute inset-x-1 top-[52%] -translate-y-1/2 rounded-full bg-[#171B27]/85 px-1 py-0.5 text-center text-[11px] font-extrabold text-[#FFD447]">
                      {camp.rewardPaise > 0
                        ? formatINRFromPaise(camp.rewardPaise)
                        : "Info"}
                    </span>
                  </button>

                  {/* Heart / Like (no dislike button) */}
                  <button
                    type="button"
                    onClick={() => toggleLikeCampaign(camp.id)}
                    aria-label={isLiked ? "Unlike" : "Like"}
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur">
                      <Heart
                        className={`h-6 w-6 ${
                          isLiked
                            ? "animate-rmc-heart fill-pink-500 text-pink-500"
                            : "text-white"
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold">
                      {camp.likeCount + (isLiked ? 1 : 0)}
                    </span>
                  </button>

                  {/* Share */}
                  <button
                    type="button"
                    onClick={() => void handleShare(camp)}
                    aria-label="Share"
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur">
                      <Share2 className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-semibold">Share</span>
                  </button>

                  {/* Save / Bookmark */}
                  <button
                    type="button"
                    onClick={() => toggleSaveCampaign(camp.id)}
                    aria-label={isSaved ? "Remove bookmark" : "Save video"}
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur">
                      <Bookmark
                        className={`h-5 w-5 ${
                          isSaved ? "fill-[#FFD447] text-[#FFD447]" : "text-white"
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold">
                      {isSaved ? "Saved" : "Save"}
                    </span>
                  </button>

                  {/* Add Levels control */}
                  <Link
                    href="/levels?view=add"
                    aria-label="Add Levels"
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <RmcImage
                      src={WATCH_ASSETS.addLevelsControl}
                      alt="Add Levels"
                      className="h-11 w-11 rounded-full drop-shadow"
                    />
                    <span className="text-[10px] font-semibold">Levels</span>
                  </Link>
                </div>

                {/* Bottom campaign info overlay */}
                <div className="relative z-10 p-4 pr-20 text-white">
                  <p className="m-0 text-xs font-bold text-[#FFD447]">
                    {camp.sponsorName}
                  </p>
                  <h2 className="m-0 mt-0.5 text-base font-bold leading-snug">
                    {camp.title}
                  </h2>
                  <p className="m-0 mt-1 line-clamp-2 text-xs text-white/80">
                    {camp.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInfoCampaign(camp)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur"
                    >
                      <Info className="h-3.5 w-3.5" />
                      Campaign terms
                    </button>

                    {camp.rewardPaise > 0 ? (
                      <button
                        type="button"
                        onClick={() => void handleVerifyReward(camp)}
                        disabled={!readyToVerify || verifyingId === camp.id}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                          readyToVerify
                            ? "rmc-gold-btn"
                            : "bg-white/10 text-white/70"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {verifyingId === camp.id
                          ? "Checking..."
                          : readyToVerify
                            ? "Verify reward"
                            : `${Math.max(camp.minWatchSeconds - elapsed, 0)}s left`}
                      </button>
                    ) : null}
                  </div>

                  {/* Video progress bar */}
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#00D5E8] via-[#168BFF] to-[#FFD447] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Server-confirmed reward modal */}
      <ModalSheet
        open={Boolean(rewardBanner)}
        onClose={() => setRewardBanner(null)}
        title={rewardBanner?.isDemo ? "Demo Verification Complete" : "Reward Confirmed"}
      >
        {rewardBanner ? (
          <div className="space-y-3 text-center">
            <p className="rmc-gold-text m-0 text-3xl font-extrabold">
              {formatINRFromPaise(rewardBanner.amountPaise, true)}
            </p>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Ref: <code className="font-mono">{rewardBanner.referenceNo}</code>
            </p>
            <p className="m-0 text-sm text-[var(--text-primary)]">
              {rewardBanner.message}
            </p>
            <button
              type="button"
              onClick={() => setRewardBanner(null)}
              className="rmc-gradient-btn w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Continue watching
            </button>
          </div>
        ) : null}
      </ModalSheet>

      {/* Campaign details & terms sheet */}
      <ModalSheet
        open={Boolean(infoCampaign)}
        onClose={() => setInfoCampaign(null)}
        title={infoCampaign?.title || "Campaign details"}
      >
        {infoCampaign ? (
          <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-muted)]">Sponsor</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {infoCampaign.sponsorName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-muted)]">Eligibility</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {infoCampaign.eligibilityLabel}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-muted)]">Reward</span>
              <span className="font-semibold text-[#FFD447]">
                {infoCampaign.rewardPaise > 0
                  ? `${formatINRFromPaise(infoCampaign.rewardPaise, true)}${infoCampaign.isDemo ? " (demo)" : ""}`
                  : "None"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-muted)]">Ends</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {formatDateIN(infoCampaign.endsAt)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <p className="m-0 font-semibold text-[var(--text-primary)]">
                Completion rule
              </p>
              <p className="m-0 mt-1">{infoCampaign.completionRequirements}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <p className="m-0 font-semibold text-[var(--text-primary)]">
                Terms
              </p>
              <p className="m-0 mt-1">{infoCampaign.termsText}</p>
            </div>
          </div>
        ) : null}
      </ModalSheet>
    </AppShell>
  );
}
