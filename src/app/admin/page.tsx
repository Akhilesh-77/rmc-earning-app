"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Film,
  LifeBuoy,
  Lock,
  Megaphone,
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
  const { isAuthenticated, getIdToken } = useApp();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const token = await getIdToken();
      if (!token) {
        if (active) setAuthError("Admin sign-in required. Unauthorized users cannot access /admin APIs.");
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
  }, [isAuthenticated, getIdToken]);

  const sections = [
    {
      title: "Users & KYC",
      icon: Users,
      note: "Search members, verify documents, suspend with documented audit reason.",
      status: "RBAC protected",
    },
    {
      title: "Membership Plans (L1–L14)",
      icon: ShieldAlert,
      note: `${PROPOSED_MEMBERSHIP_PLANS.length} plans currently in draft status. Live sales locked.`,
      status: "Draft locked",
    },
    {
      title: "Campaigns & Video Budget",
      icon: Film,
      note: "Create sponsor campaigns, upload licensed clips, fund budgets before rewards.",
      status: "Budget enforced",
    },
    {
      title: "Financial Operations",
      icon: Wallet,
      note: "Reconcile payments, review withdrawals, create auditable adjustments only.",
      status: "Append-only ledger",
    },
    {
      title: "Announcements",
      icon: Megaphone,
      note: "Schedule notices, set priority, require urgent acknowledgement.",
      status: "Ready",
    },
    {
      title: "Legal Documents",
      icon: FileText,
      note: "Publish versioned agreements with SHA-256 hashes and acceptance logs.",
      status: "v0.1-draft",
    },
    {
      title: "Support Tickets",
      icon: LifeBuoy,
      note: "Respond, assign staff, escalate, and update ticket statuses.",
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
              <p className="m-0 text-[11px] text-[var(--text-muted)]">{kpi.label}</p>
              <p className="m-0 mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {kpi.val}
              </p>
            </div>
          ))}
        </div>
      ) : null}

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
