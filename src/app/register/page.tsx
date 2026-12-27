"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { getLegalDocument } from "@/config/legal-docs";

export default function RegisterPage() {
  const router = useRouter();
  const ua = getLegalDocument("user-agreement")!;
  const tc = getLegalDocument("terms-and-conditions")!;
  const pp = getLegalDocument("privacy-policy")!;

  // Explicitly unchecked consent controls per Part 11
  const [acceptUA, setAcceptUA] = useState(false);
  const [acceptTC, setAcceptTC] = useState(false);
  const [acceptPP, setAcceptPP] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!acceptUA || !acceptTC || !acceptPP) {
      setError("Please review and tick all three required agreements.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/legal/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acceptUserAgreement: acceptUA,
          acceptTerms: acceptTC,
          acceptPrivacy: acceptPP,
          userAgreementVersion: ua.version,
          termsVersion: tc.version,
          privacyVersion: pp.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not record agreement acceptance.");
        return;
      }
      router.push("/login");
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6">
        <div className="mb-4 text-center">
          <RmcImage
            src={BRAND_ASSETS.logoMain}
            alt="RMC"
            className="mx-auto h-11 max-w-[170px]"
          />
          <h1 className="m-0 mt-3 text-lg font-bold text-[var(--text-primary)]">
            Create RMC Account
          </h1>
          <div className="mt-1">
            <StatusPill label="Draft legal versions" tone="gold" />
          </div>
        </div>

        <PreviewNotice text="Before creating an account, review the draft summaries below and give separate explicit consent." />

        <form onSubmit={handleContinue} className="space-y-3 text-xs">
          <label className="rmc-surface flex cursor-pointer items-start gap-2.5 rounded-2xl p-3">
            <input
              type="checkbox"
              checked={acceptUA}
              onChange={(e) => setAcceptUA(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#00D5E8]"
            />
            <span className="text-[var(--text-secondary)]">
              I have read and accept the{" "}
              <Link
                href="/legal/user-agreement"
                className="font-semibold text-[#00D5E8] underline"
              >
                User Agreement
              </Link>{" "}
              (v{ua.version}).
            </span>
          </label>

          <label className="rmc-surface flex cursor-pointer items-start gap-2.5 rounded-2xl p-3">
            <input
              type="checkbox"
              checked={acceptTC}
              onChange={(e) => setAcceptTC(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#00D5E8]"
            />
            <span className="text-[var(--text-secondary)]">
              I have read and accept the{" "}
              <Link
                href="/legal/terms-and-conditions"
                className="font-semibold text-[#00D5E8] underline"
              >
                Terms & Conditions
              </Link>{" "}
              (v{tc.version}).
            </span>
          </label>

          <label className="rmc-surface flex cursor-pointer items-start gap-2.5 rounded-2xl p-3">
            <input
              type="checkbox"
              checked={acceptPP}
              onChange={(e) => setAcceptPP(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#00D5E8]"
            />
            <span className="text-[var(--text-secondary)]">
              I have read and accept the{" "}
              <Link
                href="/legal/privacy-policy"
                className="font-semibold text-[#00D5E8] underline"
              >
                Privacy Policy
              </Link>{" "}
              (v{pp.version}).
            </span>
          </label>

          {error ? <p className="m-0 text-pink-400">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="rmc-gradient-btn w-full rounded-xl py-3 text-xs font-bold disabled:opacity-60"
          >
            {busy ? "Recording consent..." : "Accept & Continue"}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#00D5E8]">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
