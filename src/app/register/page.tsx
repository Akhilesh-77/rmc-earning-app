"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import {
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/config/site";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getOAuthCallbackUrl } from "@/lib/auth/redirects";

export default function RegisterPage() {
  const router = useRouter();
  const { language, setLanguage, supabaseReady } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  // Single mandatory UNCHECKED checkbox accepting User Agreement & Privacy Policy
  const [acceptAgreement, setAcceptAgreement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleRegister = async () => {
    if (!acceptAgreement) {
      setError("Please accept the User Agreement and Privacy Policy first.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth is not configured yet.");
      return;
    }
    setBusy(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: getOAuthCallbackUrl() },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!acceptAgreement) {
      setError("Please accept the User Agreement and Privacy Policy.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          mobile,
          password,
          language,
          acceptAgreement,
          referralCode: referralCode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }
      setMessage(
        `${data.message || "Account created."} Member ID: ${data.memberCode}`
      );
      window.setTimeout(() => router.push("/login"), 1800);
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
            Create RMC Account
          </h1>
          <div className="mt-1">
            <StatusPill label="Real Movie Company" tone="gold" />
          </div>
        </div>

        {!supabaseReady ? (
          <PreviewNotice text="Connect Supabase keys in Vercel or .env.local to activate live account creation." />
        ) : null}

        <form onSubmit={handleRegister} className="space-y-3 text-xs">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="tel"
            required
            inputMode="numeric"
            maxLength={10}
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
            placeholder="10-digit Indian mobile number"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 characters)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            aria-label="Preferred language"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel} ({lang.label})
              </option>
            ))}
          </select>

          <input
            type="text"
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
            placeholder="Referral code (optional, e.g. RMC-XXXXXX)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm font-mono text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />

          {/* Single mandatory UNCHECKED checkbox */}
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
          {message ? <p className="m-0 text-emerald-400">{message}</p> : null}

          <button
            type="submit"
            disabled={!acceptAgreement || busy}
            className="rmc-gradient-btn w-full rounded-xl py-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Creating account..." : "Create Account"}
          </button>

          <button
            type="button"
            disabled={!acceptAgreement || busy}
            onClick={() => void handleGoogleRegister()}
            className="rmc-surface flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Shield className="h-4 w-4 text-[#00D5E8]" />
            Continue with Google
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
