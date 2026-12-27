"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Heart,
  Info,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { useApp } from "@/components/providers/AppProviders";
import {
  ModalSheet,
  RmcImage,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS, WATCH_ASSETS } from "@/config/assets";
import { PREVIEW_CAMPAIGNS } from "@/lib/demo/data";
import { formatDateIN, formatINRFromPaise } from "@/lib/utils";
import type { WatchCampaign } from "@/types/domain";

/**
 * Immersive full-screen Watch Reels experience:
 * - Only the round RMC logo sits cleanly at the top (no large page header).
 * - Bottom navigation collapses/expands via a clear arrow toggle.
 * - Earning timer displays ABOVE the reward badge using actual campaign duration.
 * - Next-video navigation unlocks ONLY after backend confirms completion/reward.
 */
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
  const [navExpanded, setNavExpanded] = useState(true);
  const [showEligibility, setShowEligibility] = useState(false);
  const [assignedQueue, setAssignedQueue] = useState<WatchCampaign[]>([]);
  const [allCompleted, setAllCompleted] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({});
  const [unlockedNextIds, setUnlockedNextIds] = useState<string[]>([]);
  const [glowBadgeId, setGlowBadgeId] = useState<string | null>(null);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [rewardBanner, setRewardBanner] = useState<{
    amountPaise: number;
    referenceNo: string;
    message: string;
  } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [infoCampaign, setInfoCampaign] = useState<WatchCampaign | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const lastTapRef = useRef<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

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

  const activeCampaign = visibleCampaigns[0];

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
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = isMuted;
    if (isPlaying) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, isMuted, activeCampaign?.id]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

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

  const handleVerifyReward = async (camp: WatchCampaign) => {
    if (verifyingId) return;
    const watchedSeconds = elapsedMap[camp.id] || 0;
    if (watchedSeconds < camp.minWatchSeconds) {
      setToast(
        `${t("watch.unlocksIn")} ${camp.minWatchSeconds - watchedSeconds} ${t("watch.seconds")}.`
      );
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
        setToast(data.message || data.error || "Verification failed.");
        return;
      }

      // Mark completed and unlock next-video navigation ONLY AFTER backend confirmation
      markVideoCompletedLocal(camp.id);
      setUnlockedNextIds((prev) =>
        prev.includes(camp.id) ? prev : [...prev, camp.id]
      );

      if (data.amountPaise && data.amountPaise > 0) {
        setGlowBadgeId(camp.id);
        setShowConfetti(true);
        setRewardBanner({
          amountPaise: data.amountPaise,
          referenceNo: data.referenceNo || "VERIFIED",
          message: data.message,
        });
        if (data.isDemo) {
          addDemoLedgerEntry({
            id: data.referenceNo,
            referenceNo: data.referenceNo,
            date: new Date().toISOString(),
            campaignTitle: camp.title,
            description: "Campaign reward verification entry",
            category: camp.category,
            amountPaise: data.amountPaise,
            direction: "credit",
            status: "verified",
            isDemo: true,
          });
        }
        window.setTimeout(() => {
          setShowConfetti(false);
          setGlowBadgeId(null);
        }, 2800);
      } else {
        setToast("Video completed. Next clip unlocked.");
      }
    } catch {
      setToast(t("error.network"));
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#090c14] text-white">
      {/* Minimal top overlay: ONLY round RMC logo + compact feed toggle */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-3 sm:px-5">
        <Link
          href="/home"
          aria-label="RMC Home"
          className="pointer-events-auto flex items-center justify-center rounded-full"
        >
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC"
            className="h-12 w-12 rounded-full drop-shadow-[0_0_12px_rgba(0,213,232,0.5)]"
          />
        </Link>

        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => setTab("feed")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              tab === "feed" ? "bg-[#168BFF] text-white" : "text-white/75"
            }`}
          >
            {t("watch.feed")}
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              tab === "saved" ? "bg-[#168BFF] text-white" : "text-white/75"
            }`}
          >
            {t("watch.saved")} ({savedCampaignIds.length})
          </button>
        </div>
      </div>

      {/* Subtle confetti burst ONLY after backend confirmation */}
      {showConfetti ? (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <img
            src={BRAND_ASSETS.confettiAnimation}
            alt="Reward confirmed"
            className="h-full w-full object-cover opacity-75"
          />
        </div>
      ) : null}

      {toast ? (
        <div className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-full border border-cyan-400/40 bg-black/85 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      {/* Full-screen Reel viewport */}
      {tab === "feed" && allCompleted ? (
        <div className="flex h-full items-center justify-center px-6 text-center">
          <div className="rmc-surface max-w-sm rounded-3xl p-6">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#00D5E8]" />
            <h1 className="m-0 text-base font-bold text-[var(--text-primary)]">
              {t("watch.allCompletedTitle")}
            </h1>
            <p className="m-0 mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t("watch.allCompletedBody")}
            </p>
            <button
              type="button"
              onClick={() => void loadNextAssigned()}
              disabled={loadingNext}
              className="rmc-gradient-btn mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingNext ? "animate-spin" : ""}`}
              />
              {t("watch.refreshFeed")}
            </button>
          </div>
        </div>
      ) : !activeCampaign ? (
        <div className="flex h-full items-center justify-center px-6 text-center">
          <div className="rmc-surface max-w-sm rounded-3xl p-6">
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
        <article
          onClick={(e) => handleDoubleTap(activeCampaign.id, e.timeStamp)}
          className="relative flex h-full w-full flex-col justify-end overflow-hidden"
        >
          {/* Full-bleed video or poster */}
          {activeCampaign.videoUrl ? (
            <video
              key={activeCampaign.id}
              ref={videoRef}
              src={activeCampaign.videoUrl}
              poster={activeCampaign.posterUrl}
              playsInline
              muted={isMuted}
              autoPlay={isPlaying}
              loop
              onEnded={() => void handleVerifyReward(activeCampaign)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <img
              src={activeCampaign.posterUrl || BRAND_ASSETS.bannerMain}
              alt={activeCampaign.title}
              className="absolute inset-0 h-full w-full object-cover opacity-85"
            />
          )}

          {heartBurstId === activeCampaign.id ? (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <Heart className="animate-rmc-heart-burst h-24 w-24 fill-pink-500 text-pink-500 drop-shadow-2xl" />
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/15 to-black/45" />

          {/* Clean playback buttons (top-right under toggle) */}
          <div
            className="absolute right-3 top-16 z-20 flex flex-col gap-2 sm:right-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                const elapsed = elapsedMap[activeCampaign.id] || 0;
                setIsPlaying((p) => {
                  if (p) void saveProgress(activeCampaign.id, elapsed);
                  return !p;
                });
              }}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Right-side action column with EARNING TIMER above reward badge */}
          {(() => {
            const elapsed = elapsedMap[activeCampaign.id] || 0;
            const remaining = Math.max(activeCampaign.minWatchSeconds - elapsed, 0);
            const isLiked = likedCampaignIds.includes(activeCampaign.id);
            const isSaved = savedCampaignIds.includes(activeCampaign.id);
            const isUnlocked = unlockedNextIds.includes(activeCampaign.id);
            const isGlowing = glowBadgeId === activeCampaign.id;

            return (
              <div
                className="absolute right-2.5 z-20 flex flex-col items-center gap-3 sm:right-5"
                style={{
                  bottom: navExpanded
                    ? "calc(env(safe-area-inset-bottom, 0px) + 126px)"
                    : "calc(env(safe-area-inset-bottom, 0px) + 58px)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Clear earning timer above reward badge */}
                <div className="max-w-[92px] rounded-xl border border-amber-400/40 bg-black/75 px-2 py-1 text-center text-[10px] font-bold leading-tight text-[#FFD447] backdrop-blur">
                  {isUnlocked
                    ? "Verified"
                    : remaining > 0
                      ? `${remaining}s left`
                      : "Ready"}
                </div>

                {/* Earning badge ABOVE Like button */}
                <button
                  type="button"
                  onClick={() => void handleVerifyReward(activeCampaign)}
                  disabled={verifyingId === activeCampaign.id}
                  aria-label="Campaign reward badge"
                  className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-full transition hover:scale-105 active:scale-95 ${
                    isGlowing ? "ring-4 ring-[#FFD447]/80 shadow-[0_0_24px_#FFD447]" : ""
                  }`}
                >
                  <RmcImage
                    src={WATCH_ASSETS.earningBadge}
                    alt="Reward"
                    className="h-16 w-16 drop-shadow-lg"
                  />
                  <span className="absolute inset-x-1 top-[52%] -translate-y-1/2 rounded-full bg-[#171B27]/90 px-1 py-0.5 text-center text-[11px] font-extrabold text-[#FFD447]">
                    {activeCampaign.rewardPaise > 0
                      ? formatINRFromPaise(activeCampaign.rewardPaise)
                      : "Info"}
                  </span>
                </button>

                {/* Like */}
                <button
                  type="button"
                  onClick={() => toggleLikeCampaign(activeCampaign.id)}
                  aria-label={isLiked ? "Unlike" : "Like"}
                  className="flex flex-col items-center gap-0.5"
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
                    {activeCampaign.likeCount + (isLiked ? 1 : 0)}
                  </span>
                </button>

                {/* Share */}
                <button
                  type="button"
                  onClick={() => void handleShare(activeCampaign)}
                  aria-label={t("watch.share")}
                  className="flex flex-col items-center gap-0.5"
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
                  onClick={() => toggleSaveCampaign(activeCampaign.id)}
                  aria-label={t("watch.save")}
                  className="flex flex-col items-center gap-0.5"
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
              </div>
            );
          })()}

          {/* Bottom info overlay (uncluttered + expandable eligibility) */}
          {(() => {
            const elapsed = elapsedMap[activeCampaign.id] || 0;
            const remaining = Math.max(activeCampaign.minWatchSeconds - elapsed, 0);
            const pct = Math.min(100, (elapsed / activeCampaign.durationSeconds) * 100);
            const isUnlocked = unlockedNextIds.includes(activeCampaign.id);

            return (
              <div
                className="relative z-10 mx-auto w-full max-w-2xl px-4 pr-24 transition-all"
                style={{
                  paddingBottom: navExpanded
                    ? "calc(env(safe-area-inset-bottom, 0px) + 124px)"
                    : "calc(env(safe-area-inset-bottom, 0px) + 54px)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <p className="m-0 text-xs font-bold text-[#FFD447]">
                  {activeCampaign.sponsorName}
                </p>
                <h1 className="m-0 mt-0.5 text-base font-bold leading-snug">
                  {activeCampaign.title}
                </h1>
                <p className="m-0 mt-1 text-xs text-white/85">
                  {isUnlocked
                    ? t("watch.rewardConfirmed")
                    : `${t("watch.timerPrompt")} (${t("watch.unlocksIn")} ${activeCampaign.minWatchSeconds} ${t("watch.seconds")}.)`}
                </p>

                {/* Expandable Membership & Eligibility info */}
                <button
                  type="button"
                  onClick={() => setShowEligibility((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur"
                >
                  <Info className="h-3.5 w-3.5" />
                  {t("watch.membershipInfo")}
                  {showEligibility ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>

                {showEligibility ? (
                  <div className="mt-2 rounded-xl border border-white/15 bg-black/75 p-2.5 text-[11px] text-white/85 backdrop-blur">
                    <p className="m-0">
                      <strong>{t("levels.eligibility")}:</strong>{" "}
                      {activeCampaign.eligibilityLabel}
                    </p>
                    <p className="m-0 mt-1">
                      <strong>Rule:</strong> {activeCampaign.completionRequirements}
                    </p>
                    <div className="mt-1.5 flex gap-3">
                      <Link href="/levels" className="font-semibold text-[#00D5E8]">
                        {t("levels.title")}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setInfoCampaign(activeCampaign)}
                        className="font-semibold text-[#FFD447]"
                      >
                        {t("watch.terms")}
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Locked Next Video button (unlocks ONLY after backend verifies completion) */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {!isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => void handleVerifyReward(activeCampaign)}
                      disabled={remaining > 0 || verifyingId === activeCampaign.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        remaining === 0
                          ? "rmc-gold-btn"
                          : "border border-white/20 bg-black/60 text-white/75"
                      }`}
                    >
                      {remaining > 0 ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {verifyingId === activeCampaign.id
                        ? t("watch.checking")
                        : remaining > 0
                          ? `${remaining}s — ${t("watch.completeToSkip")}`
                          : t("watch.verifyReward")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void loadNextAssigned([activeCampaign.id])}
                      className="rmc-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold"
                    >
                      {t("watch.nextClip")}
                    </button>
                  )}
                </div>

                {/* Progress bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00D5E8] via-[#168BFF] to-[#FFD447] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}
        </article>
      )}

      {/* Expand / Collapse navigation arrow toggle */}
      <button
        type="button"
        onClick={() => setNavExpanded((v) => !v)}
        aria-label={navExpanded ? t("watch.hideNav") : t("watch.showNav")}
        className="fixed left-1/2 z-50 flex h-8 w-16 -translate-x-1/2 items-center justify-center rounded-t-2xl border border-b-0 border-white/20 bg-black/80 text-white backdrop-blur transition-all hover:text-[#00D5E8]"
        style={{
          bottom: navExpanded
            ? "calc(env(safe-area-inset-bottom, 0px) + 74px)"
            : "0px",
        }}
      >
        {navExpanded ? (
          <ChevronDown className="h-4 w-4" />
        ) : (
          <ChevronUp className="h-4 w-4" />
        )}
      </button>

      {navExpanded ? <BottomNav /> : null}

      <ModalSheet
        open={Boolean(rewardBanner)}
        onClose={() => setRewardBanner(null)}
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
                if (prev) void loadNextAssigned([prev]);
              }}
              className="rmc-gradient-btn w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              {t("watch.nextClip")}
            </button>
          </div>
        ) : null}
      </ModalSheet>

      <ModalSheet
        open={Boolean(infoCampaign)}
        onClose={() => setInfoCampaign(null)}
        title={infoCampaign?.title || "Campaign terms"}
      >
        {infoCampaign ? (
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p className="m-0">
              <strong>Ends:</strong> {formatDateIN(infoCampaign.endsAt)}
            </p>
            <p className="m-0">{infoCampaign.termsText}</p>
          </div>
        ) : null}
      </ModalSheet>
    </div>
  );
}
