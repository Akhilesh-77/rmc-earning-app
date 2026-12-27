"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { PageTitleBar, PreviewNotice, StatusPill } from "@/components/shared/UiPrimitives";
import { profileUpdateSchema } from "@/lib/validation/schemas";

export default function ProfilePage() {
  const { profile, isAuthenticated } = useApp();
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phoneOptional || "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const parsed = profileUpdateSchema.safeParse({
      fullName,
      phoneOptional: phone,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check your inputs.");
      return;
    }
    setMessage(
      isAuthenticated
        ? "Validated locally. Connect Supabase profile update endpoint to persist."
        : "Sign in to save profile changes."
    );
  };

  return (
    <AppShell>
      <PageTitleBar title="Profile" backHref="/account" />

      {!isAuthenticated ? (
        <PreviewNotice text="Sign in with Supabase Auth to load and edit your real member profile. Mobile-number changes require verification." />
      ) : null}

      <form onSubmit={handleSave} className="rmc-surface space-y-4 rounded-3xl p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Member ID</span>
          <span className="font-mono font-bold text-[var(--text-primary)]">
            {profile.memberCode}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Email</span>
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-[var(--text-primary)]">{profile.email}</span>
            <StatusPill
              label={profile.emailVerified ? "Verified" : "Unverified"}
              tone={profile.emailVerified ? "green" : "gold"}
            />
          </div>
        </div>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Full name
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Mobile number (optional)
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit Indian mobile"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </label>

        {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
        {message ? <p className="m-0 text-xs text-emerald-400">{message}</p> : null}

        <button
          type="submit"
          className="rmc-gradient-btn w-full rounded-xl py-2.5 text-xs font-semibold"
        >
          Save Profile
        </button>
      </form>
    </AppShell>
  );
}
