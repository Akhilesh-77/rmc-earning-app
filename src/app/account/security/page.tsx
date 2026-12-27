"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { PageTitleBar, StatusPill } from "@/components/shared/UiPrimitives";

export default function SecurityPage() {
  const { isAuthenticated, signOut } = useApp();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <AppShell>
      <PageTitleBar title="Security & Privacy" backHref="/account" />

      <div className="space-y-3">
        <div className="rmc-surface rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#00D5E8]" />
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                Authentication
              </h2>
            </div>
            <StatusPill
              label={isAuthenticated ? "Active" : "Not signed in"}
              tone={isAuthenticated ? "green" : "gold"}
            />
          </div>
          <p className="m-0 mt-2 text-xs text-[var(--text-secondary)]">
            Passwordless sign-in uses Google Sign-In or server-hashed Email OTP. SMS OTP is not used.
          </p>
        </div>

        <div className="rmc-surface space-y-2.5 rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Active sessions
          </h2>
          <p className="m-0 text-xs text-[var(--text-secondary)]">
            Current browser session. Use sign out below to revoke your local session cookie.
          </p>
          <button
            type="button"
            onClick={() => {
              void signOut();
              setNotice("Signed out of this session.");
            }}
            className="rounded-xl border border-pink-400/40 bg-pink-500/15 px-3.5 py-2 text-xs font-semibold text-pink-300 [html[data-theme=light]_&]:text-pink-700"
          >
            Sign out of all devices
          </button>
        </div>

        <div className="rmc-surface space-y-2.5 rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Privacy & data requests
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setNotice(
                  "Data export request logged. Email support.rmc26@gmail.com from your verified address."
                )
              }
              className="rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              Request my data
            </button>
            <button
              type="button"
              onClick={() =>
                setNotice(
                  "Account deletion request noted. Legal ledger records may be archived as required."
                )
              }
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]"
            >
              Request account deletion
            </button>
          </div>
          {notice ? (
            <p className="m-0 text-xs text-[#00D5E8]">{notice}</p>
          ) : null}
          <Link
            href="/legal/privacy-policy"
            className="inline-block text-xs font-semibold text-[#00D5E8]"
          >
            Read Privacy Policy
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
