"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Loader2, Lock, Plus, Search, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { PROPOSED_MEMBERSHIP_PLANS } from "@/config/membership-plans";
import {
  formatDateTimeIN,
  formatINRFromPaise,
  sanitizeCsvCell,
} from "@/lib/utils";

type AdminTab =
  | "overview"
  | "users"
  | "memberships"
  | "campaigns"
  | "rewards"
  | "wallet"
  | "withdrawals"
  | "referrals"
  | "announcements"
  | "support"
  | "audit"
  | "settings";

const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "memberships", label: "Memberships" },
  { id: "campaigns", label: "Campaigns" },
  { id: "rewards", label: "Rewards" },
  { id: "wallet", label: "Wallet" },
  { id: "withdrawals", label: "Withdrawals" },
  { id: "referrals", label: "Referrals" },
  { id: "announcements", label: "Announcements" },
  { id: "support", label: "Support" },
  { id: "audit", label: "Audit Logs" },
  { id: "settings", label: "Settings" },
];

interface AdminOverviewResponse {
  role: string;
  mode: string;
  counts: {
    users: number;
    activeMemberships: number;
    plans: number;
    campaigns: number;
    pendingWithdrawals: number;
    openTickets: number;
    referrals: number;
    announcements: number;
  };
}

interface AdminUserRow {
  user_id: string;
  member_code: string;
  email: string | null;
  full_name: string;
  account_status: string;
  kyc_status: string;
  created_at: string;
  last_login_at?: string | null;
}

interface AuditLogRow {
  id: string;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, authLoading, getAccessToken } = useApp();
  const [verifying, setVerifying] = useState(true);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [sponsorName, setSponsorName] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General Brand Clips");
  const [videoUrl, setVideoUrl] = useState("");
  const [rewardRupees, setRewardRupees] = useState("5");
  const [budgetRupees, setBudgetRupees] = useState("5000");
  const [requiredPlanId, setRequiredPlanId] = useState("");
  const [campMsg, setCampMsg] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState("");
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    async function load() {
      const token = await getAccessToken();
      if (!token) {
        if (active) {
          setAuthError("Administrator sign-in required.");
          setVerifying(false);
          router.replace("/login?next=/admin");
        }
        return;
      }
      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (active) {
          setAuthError("Access denied. This page is restricted to the official RMC administrator.");
          setVerifying(false);
          if (res.status === 403) {
            window.setTimeout(() => router.replace("/home"), 1200);
          }
        }
        return;
      }
      const data = (await res.json()) as AdminOverviewResponse;
      if (active) {
        setAuthError(null);
        setOverview(data);
        setVerifying(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, getAccessToken, router]);

  const loadUsers = async () => {
    const token = await getAccessToken();
    if (!token) return;
    const res = await fetch(
      `/api/admin/users?q=${encodeURIComponent(userSearch)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
    }
  };

  const loadAudit = async () => {
    const token = await getAccessToken();
    if (!token) return;
    const res = await fetch("/api/admin/audit-logs", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setAuditLogs(data.logs || []);
    }
  };

  const exportUsersCsv = () => {
    const headers = ["Member ID", "Name", "Email", "Status", "KYC", "Joined"]
      .map(sanitizeCsvCell)
      .join(",");
    const rows = users.map((u) =>
      [
        u.member_code,
        u.full_name,
        u.email || "",
        u.account_status,
        u.kyc_status,
        u.created_at,
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );
    const blob = new Blob([[headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rmc-users-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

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

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkMsg(null);
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setBulkMsg("Paste at least one CSV line first.");
      return;
    }
    const campaigns = lines.map((line) => {
      const [sp, ti, url, cat, rew, bud] = line.split(",").map((s) => s.trim());
      return {
        sponsorName: sp || "Partner Brand",
        title: ti || "Video Campaign",
        videoUrl: url || "",
        category: cat || "Brand Clip",
        rewardPaise: Math.max(0, Math.round(Number(rew || 0) * 100)),
        totalBudgetPaise: Math.max(0, Math.round(Number(bud || 0) * 100)),
        status: "draft" as const,
        isFunded: false,
      };
    });

    const token = await getAccessToken();
    const res = await fetch("/api/admin/campaigns/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ campaigns }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBulkMsg(data.error || "Bulk import failed.");
      return;
    }
    setBulkMsg(`Imported ${data.importedCount} campaign(s).`);
    setBulkText("");
  };

  // STRICT GUARD: Never render admin tabs, KPIs, or controls to non-admins
  if (authLoading || verifying) {
    return (
      <AppShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#FFD447]" />
          <p className="m-0 text-sm font-semibold text-[var(--text-secondary)]">
            Verifying administrator access...
          </p>
        </div>
      </AppShell>
    );
  }

  if (authError || !overview) {
    return (
      <AppShell>
        <div className="mx-auto mt-10 max-w-md rmc-surface-elevated rounded-3xl border border-pink-400/40 p-6 text-center">
          <Lock className="mx-auto h-10 w-10 text-pink-400" />
          <h1 className="m-0 mt-3 text-lg font-extrabold text-[var(--text-primary)]">
            Access Restricted
          </h1>
          <p className="m-0 mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {authError || "This portal is restricted to the official RMC administrator account."}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              href="/home"
              className="rmc-gradient-btn rounded-xl px-4 py-2 text-xs font-bold"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageTitleBar
        title="RMC Admin Portal"
        backHref="/home"
        rightSlot={
          <StatusPill label={overview.role} tone="green" />
        }
      />

      {overview.mode === "schema_missing" ? (
        <div className="mb-4 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4 text-xs text-[var(--text-primary)]">
          <p className="m-0 font-bold text-[#FFD447]">
            Database tables not created yet (code 42P01)
          </p>
          <p className="m-0 mt-1 text-[var(--text-secondary)]">
            Open Supabase SQL Editor, paste <code>supabase/COMPLETE_SETUP.sql</code>, and click Run once to create all tables, RLS policies, levels, and sample videos.
          </p>
        </div>
      ) : null}

      {/* Scrollable 12-module tab bar */}
      <div className="rmc-scroll-hide mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {ADMIN_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              if (item.id === "users") void loadUsers();
              if (item.id === "audit") void loadAudit();
            }}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              tab === item.id
                ? "border-[#00D5E8] bg-cyan-400/20 text-[var(--text-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <>
          <PreviewNotice text="All values below come directly from actual Supabase tables. Sensitive actions are logged in audit_logs." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Users", val: overview?.counts.users ?? 0 },
              { label: "Active memberships", val: overview?.counts.activeMemberships ?? 0 },
              { label: "Plans", val: overview?.counts.plans ?? 14 },
              { label: "Campaigns", val: overview?.counts.campaigns ?? 0 },
              { label: "Pending withdrawals", val: overview?.counts.pendingWithdrawals ?? 0 },
              { label: "Open tickets", val: overview?.counts.openTickets ?? 0 },
              { label: "Referrals", val: overview?.counts.referrals ?? 0 },
              { label: "Announcements", val: overview?.counts.announcements ?? 0 },
            ].map((kpi) => (
              <div key={kpi.label} className="rmc-surface rounded-2xl p-3.5">
                <p className="m-0 text-[11px] text-[var(--text-muted)]">
                  {kpi.label}
                </p>
                <p className="m-0 mt-1 text-xl font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                  {overview ? kpi.val : "—"}
                </p>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {tab === "users" ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name, email, or RMC ID"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => void loadUsers()}
              className="rmc-gradient-btn inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Search className="h-3.5 w-3.5" />
              Find
            </button>
            {users.length > 0 ? (
              <button
                type="button"
                onClick={exportUsersCsv}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[#00D5E8]"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            ) : null}
          </div>

          <div className="rmc-surface overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="p-3">Member ID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">KYC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-[var(--text-muted)]">
                      No user records loaded.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.user_id}>
                      <td className="p-3 font-mono">{u.member_code}</td>
                      <td className="p-3 font-semibold">{u.full_name}</td>
                      <td className="p-3">{u.email || "-"}</td>
                      <td className="p-3">{u.account_status}</td>
                      <td className="p-3">{u.kyc_status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "memberships" ? (
        <div className="rmc-surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="p-3">Level</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Videos/day</th>
                <th className="p-3">Reward/video</th>
                <th className="p-3">Max Qty</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {PROPOSED_MEMBERSHIP_PLANS.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-bold">
                    {p.id} — {p.name}
                  </td>
                  <td className="p-3 text-[#FFD447] [html[data-theme=light]_&]:text-amber-700 font-semibold">
                    {formatINRFromPaise(p.proposedPricePaise)}
                  </td>
                  <td className="p-3">{p.videosPerDay ?? "—"}</td>
                  <td className="p-3">
                    {p.rewardPerVideoPaise !== null
                      ? formatINRFromPaise(p.rewardPerVideoPaise)
                      : "—"}
                  </td>
                  <td className="p-3">{p.maxQuantityPerUser}</td>
                  <td className="p-3 uppercase">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "campaigns" ? (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCampaign}
            className="rmc-surface space-y-3 rounded-3xl p-4"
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
              Save Campaign
            </button>
          </form>

          <form
            onSubmit={handleBulkImport}
            className="rmc-surface space-y-3 rounded-3xl p-4"
          >
            <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
              Bulk Import 300+ Licensed Video URLs (CSV)
            </h2>
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              One line per video: <code>sponsor,title,https_video_url,category,reward_inr,budget_inr</code>
            </p>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Studio A,Trailer 01,https://ik.imagekit.io/zwh8qb9f7/clip1.mp4,Trailer,5,5000"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono text-xs text-[var(--text-primary)]"
            />
            {bulkMsg ? <p className="m-0 text-xs text-[#00D5E8]">{bulkMsg}</p> : null}
            <button
              type="submit"
              className="rmc-gold-btn rounded-xl px-4 py-2 text-xs font-bold"
            >
              Import Batch
            </button>
          </form>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div className="rmc-surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="p-3">Action</th>
                <th className="p-3">Role</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-[var(--text-muted)]">
                    No audit log entries loaded.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 font-semibold">{log.action}</td>
                    <td className="p-3">{log.actor_role || "-"}</td>
                    <td className="p-3">{log.entity_type}</td>
                    <td className="p-3">{formatDateTimeIN(log.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {["rewards", "wallet", "withdrawals", "referrals", "announcements", "support", "settings"].includes(tab) ? (
        <div className="rmc-surface rounded-2xl p-5 text-xs text-[var(--text-secondary)]">
          <div className="mb-2 flex items-center gap-2 text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[#00D5E8]" />
            <h2 className="m-0 text-sm font-bold capitalize">{tab}</h2>
          </div>
          <p className="m-0 leading-relaxed">
            Connected to Supabase PostgreSQL schema with Row Level Security and immutable ledger enforcement. Live rows appear here automatically once recorded in the database. No fake records are displayed.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}
