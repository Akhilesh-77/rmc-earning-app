"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  FileText,
  Film,
  LifeBuoy,
  Lock,
  Megaphone,
  Plus,
  ShieldAlert,
  Users,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { PROPOSED_MEMBERSHIP_PLANS } from "@/config/membership-plans";

interface AdminOverviewResponse {
  role: string;
  mode: string;
  counts: {
    users: number;
    activeMemberships: number;
    plans?: number;
    draftPlans?: number;
    campaigns: number;
    pendingWithdrawals: number;
    openTickets: number;
  };
}

export default function AdminDashboardPage() {
  const { isAuthenticated, getAccessToken } = useApp();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Campaign creation form state (supports ~300 licensed ImageKit video URLs)
  const [sponsorName, setSponsorName] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General Brand Clips");
  const [videoUrl, setVideoUrl] = useState("");
  const [rewardRupees, setRewardRupees] = useState("5");
  const [budgetRupees, setBudgetRupees] = useState("5000");
  const [requiredPlanId, setRequiredPlanId] = useState("");
  const [campMsg, setCampMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getAccessToken();
      if (!token) {
        if (active) {
          setAuthError(
            "Admin sign-in required via Supabase Auth. Unauthorized users cannot access /admin APIs."
          );
        }
        return;
      }
      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (active) {
          setAuthError(
            res.status === 403
              ? "Your account does not have an active admin role."
              : "Authentication required."
          );
        }
        return;
      }
      const data = (await res.json()) as AdminOverviewResponse;
      if (active) setOverview(data);
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, getAccessToken]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCampMsg(null);
    const token = await getAccessToken();
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        sponsorName,
        title,
        description: `${sponsorName} licensed video campaign`,
        category,
        videoUrl,
        rewardPaise: Math.max(0, Math.round(Number(rewardRupees || 0) * 100)),
        totalBudgetPaise: Math.max(0, Math.round(Number(budgetRupees || 0) * 100)),
        requiredPlanId: requiredPlanId || null,
        status: "draft",
        isFunded: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCampMsg(data.error || "Could not create campaign.");
      return;
    }
    setCampMsg(`Created campaign: ${data.campaign?.title || title}`);
    setSponsorName("");
    setTitle("");
    setVideoUrl("");
  };

  const sections = [
    {
      title: "Users & KYC",
      icon: Users,
      note: "Search members, verify documents, suspend with audit reason.",
      status: "RBAC protected",
    },
    {
      title: "Membership Plans (L1–L14)",
      icon: ShieldAlert,
      note: `${PROPOSED_MEMBERSHIP_PLANS.length} plans marked Coming soon until approved.`,
      status: "Sale locked",
    },
    {
      title: "Campaign Budget & Video Engine",
      icon: Film,
      note: "Randomized unseen video assignment via Supabase RPC (~300+ clips).",
      status: "Budget enforced",
    },
    {
      title: "Financial Operations",
      icon: Wallet,
      note: "Authorised PhonePe/UPI merchant webhook & append-only ledgers.",
      status: "Sandbox",
    },
    {
      title: "Announcements",
      icon: Megaphone,
      note: "Schedule notices, set priority, require urgent acknowledgement.",
      status: "Ready",
    },
    {
      title: "Push Notifications",
      icon: BellRing,
      note: "Web Push subscriptions stored in push_subscriptions table.",
      status: "VAPID ready",
    },
    {
      title: "Legal Documents",
      icon: FileText,
      note: "Versioned agreements with SHA-256 hash acceptance logs.",
      status: "v0.1-draft",
    },
    {
      title: "Support Tickets",
      icon: LifeBuoy,
      note: "Respond, assign staff, escalate, and update statuses.",
      status: "Ready",
    },
  ];

  return (
    <AppShell>
      <PageTitleBar
        title="Admin Console"
        backHref="/home"
        rightSlot={<StatusPill label="RBAC Protected" tone="pink" />}
      />

      {authError ? (
        <div className="rmc-surface mb-4 flex items-start gap-3 rounded-2xl border-pink-400/40 p-4 text-xs">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-pink-400" />
          <div>
            <p className="m-0 font-bold text-[var(--text-primary)]">
              Access restricted
            </p>
            <p className="m-0 mt-1 text-[var(--text-secondary)]">{authError}</p>
            <Link
              href="/login"
              className="mt-2 inline-block font-semibold text-[#00D5E8]"
            >
              Sign in with authorized admin email
            </Link>
          </div>
        </div>
      ) : null}

      <PreviewNotice text="Sensitive financial and member actions are logged in audit_logs. No administrator can silently alter a user's wallet balance." />

      {overview ? (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { label: "Users", val: overview.counts.users },
            { label: "Active memberships", val: overview.counts.activeMemberships },
            {
              label: "Plans",
              val: overview.counts.plans ?? overview.counts.draftPlans ?? 14,
            },
            { label: "Campaigns", val: overview.counts.campaigns },
            { label: "Pending withdrawals", val: overview.counts.pendingWithdrawals },
            { label: "Open tickets", val: overview.counts.openTickets },
          ].map((kpi) => (
            <div key={kpi.label} className="rmc-surface rounded-2xl p-3">
              <p className="m-0 text-[11px] text-[var(--text-muted)]">
                {kpi.label}
              </p>
              <p className="m-0 mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {kpi.val}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Campaign creation form (~300 licensed ImageKit video URLs) */}
      <form
        onSubmit={handleCreateCampaign}
        className="rmc-surface mb-5 space-y-3 rounded-3xl p-4"
      >
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#00D5E8]" />
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Add Video Campaign (ImageKit URL)
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Sponsor name"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign title"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://ik.imagekit.io/.../video.mp4"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] sm:col-span-2"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <select
            value={requiredPlanId}
            onChange={(e) => setRequiredPlanId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="">Open to all members</option>
            {PROPOSED_MEMBERSHIP_PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} — {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={rewardRupees}
            onChange={(e) => setRewardRupees(e.target.value)}
            placeholder="Reward (INR)"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <input
            type="number"
            min={0}
            value={budgetRupees}
            onChange={(e) => setBudgetRupees(e.target.value)}
            placeholder="Total budget (INR)"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </div>

        {campMsg ? <p className="m-0 text-xs text-[#00D5E8]">{campMsg}</p> : null}

        <button
          type="submit"
          className="rmc-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold"
        >
          Save Draft Campaign
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.title} className="rmc-surface rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] text-[#00D5E8]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                    {sec.title}
                  </h2>
                </div>
                <StatusPill label={sec.status} tone="gold" />
              </div>
              <p className="m-0 mt-2 text-xs text-[var(--text-secondary)]">
                {sec.note}
              </p>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
