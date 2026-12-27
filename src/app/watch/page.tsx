"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  Info,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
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
    completedVideoIds,
    markVideoCompletedLocal,
    addDemoLedgerEntry,
    profile,
    isAuthenticated,
    getAccessToken,
    t,
  } = useApp();

  const [tab, setTab] = useState<"feed" | "saved">("feed");
  const [assignedQueue, setAssignedQueue] = useState<WatchCampaign[]>([]);
  const [allCompleted, setAllCompleted] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({});
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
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
  const lastTapRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Randomized unseen video loader (uses Supabase RPC when configured)
  const loadNextAssigned = useCallback(
    async (extraCompletedIds: string[] = []) => {
      setLoadingNext(true);
      try {
        const token = await getAccessToken();
        const combinedCompleted = Array.from(
          new Set([...completedVideoIds, ...extraCompletedIds])
        );
        const res = await fetch("/api/watch/next", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            completedPreviewIds: combinedCompleted,
            previewUserKey: profile.userId,
          }),
        });
        const data = await res.json();
        if (data.status === "all_completed" || !data.campaign) {
          setAllCompleted(true);
          setAssignedQueue([]);
          return;
        }
        setAllCompleted(false);
        const nextCamp = data.campaign as WatchCampaign;
        setAssignedQueue([nextCamp]);
        setActiveIndex(0);

        const resumePos = Number(data.assignment?.last_position_seconds || 0);
        if (resumePos > 0) {
          setElapsedMap((prev) => ({ ...prev, [nextCamp.id]: resumePos }));
          setToast(`${t("watch.resumeAt")} ${resumePos}s`);
        }
      } catch {
        setToast(t("error.network"));
      } finally {
        setLoadingNext(false);
      }
    },
    [completedVideoIds, getAccessToken, profile.userId, t]
  );

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      void loadNextAssigned();
    });
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleCampaigns =
    tab === "saved"
      ? PREVIEW_CAMPAIGNS.filter((c) => savedCampaignIds.includes(c.id))
      : assignedQueue;

  const activeCampaign = visibleCampaigns[activeIndex] || visibleCampaigns[0];

  // Timer + periodic progress save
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
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Save partial progress every 5 seconds
  const saveProgress = useCallback(
    async (campaignId: string, seconds: number) => {
      const token = await getAccessToken();
      await fetch("/api/watch/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          campaignId,
          positionSeconds: seconds,
          watchDurationSeconds: seconds,
        }),
      }).catch(() => {});
    },
    [getAccessToken]
  );

  // Double-tap to like gesture
  const handleDoubleTap = (campId: string, timeStamp: number) => {
    if (timeStamp - lastTapRef.current < 320) {
      if (!likedCampaignIds.includes(campId)) {
        toggleLikeCampaign(campId);
      }
      setHeartBurstId(campId);
      window.setTimeout(() => setHeartBurstId(null), 750);
    }
    lastTapRef.current = timeStamp;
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
        setToast(t("watch.shareCopied"));
      }
    } catch {
      setToast(t("error.network"));
    }
  };

  const handleVerifyAndAdvance = async (camp: WatchCampaign) => {
    if (verifyingId) return;
    const watchedSeconds = elapsedMap[camp.id] || 0;
    if (watchedSeconds < camp.minWatchSeconds) {
      setToast(`Watch ${camp.minWatchSeconds - watchedSeconds}s more first.`);
      return;
    }

    setVerifyingId(camp.id);
    try {
      const token = await getAccessToken();
      const idempotencyKey = `${camp.id}:${profile.userId}:v1`;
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

      // Mark completed so it never repeats in feed
      markVideoCompletedLocal(camp.id);

      // Only show confetti after confirmed reward credit
      if (data.amountPaise && data.amountPaise > 0) {
        setShowConfetti(true);
        setRewardBanner({
          amountPaise: data.amountPaise,
          referenceNo: data.referenceNo || "VERIFIED",
          message: data.message,
          isDemo: Boolean(data.isDemo),
        });
        if (data.isDemo) {
          addDemoLedgerEntry({
            id: data.referenceNo,
            referenceNo: data.referenceNo,
            date: new Date().toISOString(),
            campaignTitle: camp.title,
            description: "Demo verification entry (connect Supabase for live)",
            category: camp.category,
            amountPaise: data.amountPaise,
            direction: "credit",
            status: "verified",
            isDemo: true,
          });
        }
        window.setTimeout(() => setShowConfetti(false), 3200);
      } else {
        setToast("Video marked completed.");
        void loadNextAssigned([camp.id]);
      }
    } catch {
      setToast(t("error.network"));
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
            onClick={() => setTab("feed")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "feed"
                ? "bg-[#168BFF] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {t("watch.feed")}
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              tab === "saved"
                ? "bg-[#168BFF] text-white"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {t("watch.saved")} ({savedCampaignIds.length})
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

      {/* Confetti overlay — ONLY after confirmed backend credit */}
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
        <div className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-full border border-[var(--border-accent)] bg-[#171B27]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      {tab === "feed" && allCompleted ? (
        <div className="mx-auto mt-10 max-w-sm px-4 text-center">
          <div className="rmc-surface rounded-3xl p-6">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#00D5E8]" />
            <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
              {t("watch.allCompletedTitle")}
            </h2>
            <p className="m-0 mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t("watch.allCompletedBody")}
            </p>
            <button
              type="button"
              onClick={() => void loadNextAssigned()}
              disabled={loadingNext}
              className="rmc-gradient-btn mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingNext ? "animate-spin" : ""}`} />
              {t("watch.refreshFeed")}
            </button>
          </div>
        </div>
      ) : visibleCampaigns.length === 0 ? (
        <div className="mx-auto mt-10 max-w-sm px-4 text-center">
          <div className="rmc-surface rounded-3xl p-6">
            <Bookmark className="mx-auto mb-2 h-8 w-8 text-[#00D5E8]" />
            <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t("watch.noSaved")}
            </p>
            <button
              type="button"
              onClick={() => setTab("feed")}
              className="rmc-gradient-btn mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {t("watch.browseClips")}
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="rmc-scroll-hide mx-auto h-[calc(100dvh-210px)] max-w-md snap-y snap-mandatory overflow-y-auto px-2 sm:px-0"
        >
          {visibleCampaigns.map((camp) => {
            const elapsed = elapsedMap[camp.id] || 0;
            const pct = Math.min(100, (elapsed / camp.durationSeconds) * 100);
            const isLiked = likedCampaignIds.includes(camp.id);
            const isSaved = savedCampaignIds.includes(camp.id);
            const readyToVerify = elapsed >= camp.minWatchSeconds;

            return (
              <article
                key={camp.id}
                onClick={(e) => handleDoubleTap(camp.id, e.timeStamp)}
                className="relative mb-3 flex h-full snap-start flex-col justify-end overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[#0f1320]"
              >
                {camp.videoUrl ? (
                  <video
                    src={camp.videoUrl}
                    poster={camp.posterUrl}
                    playsInline
                    muted={isMuted}
                    autoPlay={isPlaying}
                    onEnded={() => void handleVerifyAndAdvance(camp)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={camp.posterUrl || BRAND_ASSETS.bannerMain}
                    alt={camp.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-80"
                  />
                )}

                {/* Double-tap heart burst */}
                {heartBurstId === camp.id ? (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                    <Heart className="animate-rmc-heart-burst h-24 w-24 fill-pink-500 text-pink-500 drop-shadow-2xl" />
                  </div>
                ) : null}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090c14]/95 via-[#090c14]/25 to-[#090c14]/45" />

                {/* Top player bar */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <StatusPill
                    label={camp.category}
                    tone="cyan"
                    className="bg-black/55 text-cyan-200 border-cyan-400/40"
                  />
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying((p) => {
                          if (p) void saveProgress(camp.id, elapsed);
                          return !p;
                        });
                      }}
                      aria-label={isPlaying ? "Pause clip" : "Play clip"}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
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
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Right-side social/reward controls */}
                <div
                  className="absolute bottom-24 right-2.5 z-10 flex flex-col items-center gap-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Earning badge ABOVE Like */}
                  <button
                    type="button"
                    onClick={() => void handleVerifyAndAdvance(camp)}
                    disabled={verifyingId === camp.id}
                    aria-label="Campaign reward badge"
                    className="relative flex h-16 w-16 flex-col items-center justify-center transition hover:scale-105 active:scale-95"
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

                  {/* Heart / Like */}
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
                    aria-label={t("watch.share")}
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 backdrop-blur">
                      <Share2 className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-semibold">
                      {t("watch.share")}
                    </span>
                  </button>

                  {/* Save */}
                  <button
                    type="button"
                    onClick={() => toggleSaveCampaign(camp.id)}
                    aria-label={t("watch.save")}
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
                      {isSaved ? t("watch.saved") : t("watch.save")}
                    </span>
                  </button>

                  {/* Add Levels */}
                  <Link
                    href="/levels"
                    aria-label={t("watch.levels")}
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <RmcImage
                      src={WATCH_ASSETS.addLevelsControl}
                      alt="Add Levels"
                      className="h-11 w-11 rounded-full drop-shadow"
                    />
                    <span className="text-[11px] font-semibold">
                      {t("watch.levels")}
                    </span>
                  </Link>
                </div>

                {/* Bottom campaign overlay */}
                <div
                  className="relative z-10 p-4 pr-20 text-white"
                  onClick={(e) => e.stopPropagation()}
                >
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
                      className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur"
                    >
                      <Info className="h-3.5 w-3.5" />
                      {t("watch.terms")}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleVerifyAndAdvance(camp)}
                      disabled={!readyToVerify || verifyingId === camp.id}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition ${
                        readyToVerify
                          ? "rmc-gold-btn"
                          : "bg-white/10 text-white/70"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {verifyingId === camp.id
                        ? t("watch.checking")
                        : readyToVerify
                          ? camp.rewardPaise > 0
                            ? t("watch.verifyReward")
                            : t("watch.nextClip")
                          : `${Math.max(camp.minWatchSeconds - elapsed, 0)}s left`}
                    </button>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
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
        onClose={() => {
          const prev = activeCampaign?.id;
          setRewardBanner(null);
          void loadNextAssigned(prev ? [prev] : []);
        }}
        title={t("watch.rewardConfirmed")}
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
              onClick={() => {
                const prev = activeCampaign?.id;
                setRewardBanner(null);
                void loadNextAssigned(prev ? [prev] : []);
              }}
              className="rmc-gradient-btn w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              {t("watch.continueWatching")}
            </button>
          </div>
        ) : null}
      </ModalSheet>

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
              <span className="text-[var(--text-muted)]">Reward</span>
              <span className="font-semibold text-[#FFD447]">
                {infoCampaign.rewardPaise > 0
                  ? formatINRFromPaise(infoCampaign.rewardPaise, true)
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
          </div>
        ) : null}
      </ModalSheet>
    </AppShell>
  );
}
