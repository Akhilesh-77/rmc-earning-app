"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { TurnstileWidget } from "@/components/shared/TurnstileWidget";
import { BRAND_ASSETS } from "@/config/assets";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/config/site";
import { completeProfileSchema } from "@/lib/validation/schemas";

export default function CompleteProfilePage() {
  const router = useRouter();
  const {
    profile,
    language,
    setLanguage,
    isAuthenticated,
    authLoading,
    getAccessToken,
    refreshUserData,
  } = useApp();

  const initialParts =
    profile.fullName && profile.fullName !== "Guest Member" && profile.fullName !== "RMC Member"
      ? profile.fullName.trim().split(/\s+/)
      : [];

  const [firstName, setFirstName] = useState(initialParts[0] || "");
  const [lastName, setLastName] = useState(initialParts.slice(1).join(" "));
  const [mobile, setMobile] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [acceptAgreement, setAcceptAgreement] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guard: prompt sign-in if unauthenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Pre-fill account holder name convenience from First + Last if untouched
  const effectiveHolderName =
    accountHolderName || [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptAgreement) {
      setError("Please tick the checkbox to accept the User Agreement and Privacy Policy.");
      return;
    }

    const payload = {
      firstName,
      lastName,
      mobile,
      language,
      accountHolderName: effectiveHolderName,
      bankName,
      accountNumber,
      ifscCode: ifscCode.toUpperCase(),
      upiId,
      acceptAgreement: true as const,
    };

    const parsed = completeProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check all required fields.");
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
          ...parsed.data,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not complete registration. Please try again.");
        return;
      }
      await refreshUserData();
      router.replace(data.redirectTo || "/home");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4 py-8">
      <div className="rmc-surface-elevated w-full max-w-lg rounded-3xl p-6 sm:p-7">
        <div className="mb-5 text-center">
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC — Real Movie Company"
            className="mx-auto h-16 w-16 rounded-full drop-shadow-[0_0_12px_rgba(0,213,232,0.35)]"
          />
          <h1 className="m-0 mt-3 text-xl font-extrabold text-[var(--text-primary)]">
            Create Your RMC Account
          </h1>
          <div className="mt-1.5 flex items-center justify-center gap-2">
            <StatusPill label="One-time setup" tone="cyan" />
            {profile.email ? (
              <StatusPill label={profile.email} tone="gold" />
            ) : null}
          </div>
          <p className="m-0 mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Fill in your personal and payout details once to activate your RMC member profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Personal details */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3.5">
            <p className="m-0 text-xs font-bold uppercase tracking-wide text-[#00D5E8]">
              Personal Details
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block font-semibold text-[var(--text-secondary)]">
                First name <span className="text-pink-400">*</span>
                <input
                  type="text"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter first name"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
                />
              </label>

              <label className="block font-semibold text-[var(--text-secondary)]">
                Last name <span className="text-[var(--text-muted)]">(optional)</span>
                <input
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter last name"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
                />
              </label>
            </div>

            <label className="block font-semibold text-[var(--text-secondary)]">
              Unique mobile number (India) <span className="text-pink-400">*</span>
              <input
                type="tel"
                required
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                placeholder="10-digit mobile number"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm font-mono text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] font-normal text-[var(--text-muted)]">
                Each mobile number can be linked to only one RMC account.
              </span>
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
          </div>

          {/* Bank details for withdrawals */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="m-0 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#FFD447]">
                <Lock className="h-3.5 w-3.5" />
                Bank Account Details
              </p>
              <StatusPill label="Private" tone="green" />
            </div>

            <label className="block font-semibold text-[var(--text-secondary)]">
              Account holder name <span className="text-pink-400">*</span>
              <input
                type="text"
                required
                value={effectiveHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="Name as printed on bank passbook"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
              />
            </label>

            <label className="block font-semibold text-[var(--text-secondary)]">
              Bank name <span className="text-pink-400">*</span>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. State Bank of India, HDFC Bank"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block font-semibold text-[var(--text-secondary)]">
                Bank account number <span className="text-pink-400">*</span>
                <div className="relative mt-1.5">
                  <input
                    type={showAccountNumber ? "text" : "password"}
                    required
                    inputMode="numeric"
                    maxLength={18}
                    autoComplete="off"
                    value={accountNumber}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="9–18 digits"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 pr-10 text-sm font-mono text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showAccountNumber ? "Hide account number" : "Show account number"}
                    onClick={() => setShowAccountNumber((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showAccountNumber ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>

              <label className="block font-semibold text-[var(--text-secondary)]">
                IFSC code <span className="text-pink-400">*</span>
                <input
                  type="text"
                  required
                  maxLength={11}
                  value={ifscCode}
                  onChange={(e) =>
                    setIfscCode(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    )
                  }
                  placeholder="e.g. HDFC0001234"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm font-mono uppercase text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
                />
              </label>
            </div>

            <label className="block font-semibold text-[var(--text-secondary)]">
              UPI ID <span className="text-[var(--text-muted)]">(optional)</span>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value.trim())}
                placeholder="e.g. yourname@okhdfcbank"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
              />
            </label>

            <p className="m-0 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                Only the masked account number and secure verification token are saved in the database. Never enter UPI PIN, OTP, CVV, or banking passwords.
              </span>
            </p>
          </div>

          {/* Human verification (Cloudflare Turnstile when configured) */}
          <TurnstileWidget onToken={setTurnstileToken} />

          {/* Mandatory UNCHECKED agreement checkbox */}
          <label className="rmc-surface flex cursor-pointer items-start gap-2.5 rounded-2xl p-3.5">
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
                target="_blank"
                className="font-semibold text-[#00D5E8] underline"
              >
                User Agreement
              </Link>{" "}
              and{" "}
              <Link
                href="/legal/privacy-policy"
                target="_blank"
                className="font-semibold text-[#00D5E8] underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {error ? (
            <div
              role="alert"
              className="rounded-2xl border border-pink-400/40 bg-pink-500/10 p-3 text-xs text-pink-300"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={!acceptAgreement || busy}
            className="rmc-gradient-btn w-full rounded-2xl py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Creating your account..." : "Create Account & Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
