"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import {
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/config/site";

export default function CompleteProfilePage() {
  const router = useRouter();
  const { profile, language, setLanguage, getAccessToken } = useApp();

  const [fullName, setFullName] = useState(
    profile.fullName === "Guest Member" ? "" : profile.fullName
  );
  const [mobile, setMobile] = useState("");
  const [acceptAgreement, setAcceptAgreement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptAgreement) {
      setError("Please accept the User Agreement and Privacy Policy.");
      return;
    }

    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/profile/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          fullName,
          mobile,
          language,
          acceptAgreement,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not complete registration.");
        return;
      }
      router.replace(data.redirectTo || "/home");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6">
        <div className="mb-4 text-center">
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC"
            className="mx-auto h-14 w-14 rounded-full"
          />
          <h1 className="m-0 mt-3 text-lg font-bold text-[var(--text-primary)]">
            Complete Your Profile
          </h1>
          <div className="mt-1">
            <StatusPill label="One quick step" tone="cyan" />
          </div>
          <p className="m-0 mt-2 text-xs text-[var(--text-secondary)]">
            Bank details are only needed later when you request a withdrawal.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <label className="block font-semibold text-[var(--text-secondary)]">
            Full name
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
            />
          </label>

          <label className="block font-semibold text-[var(--text-secondary)]">
            Unique mobile number (India)
            <input
              type="tel"
              required
              inputMode="numeric"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit mobile number"
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
            />
          </label>

          <label className="block font-semibold text-[var(--text-secondary)]">
            Preferred language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
          </label>

          <label className="rmc-surface flex cursor-pointer items-start gap-2.5 rounded-2xl p-3">
            <input
              type="checkbox"
              checked={acceptAgreement}
              onChange={(e) => setAcceptAgreement(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#00D5E8]"
            />
            <span className="leading-relaxed text-[var(--text-secondary)]">
              I agree to the{" "}
              <Link
                href="/legal/user-agreement"
                className="font-semibold text-[#00D5E8] underline"
              >
                User Agreement
              </Link>{" "}
              and{" "}
              <Link
                href="/legal/privacy-policy"
                className="font-semibold text-[#00D5E8] underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {error ? <p className="m-0 text-pink-400">{error}</p> : null}

          <button
            type="submit"
            disabled={!acceptAgreement || busy}
            className="rmc-gradient-btn w-full rounded-xl py-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Saving..." : "Complete Registration"}
          </button>
        </form>
      </div>
    </div>
  );
}
