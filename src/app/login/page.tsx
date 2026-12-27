"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithCustomToken, signInWithPopup } from "firebase/auth";
import { Mail, Shield } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import {
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SITE } from "@/config/site";
import {
  createGoogleProvider,
  getFirebaseClientAuth,
} from "@/lib/firebase/client";

export default function LoginPage() {
  const { firebaseReady } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setMessage(null);
    const auth = getFirebaseClientAuth();
    if (!auth) {
      setError(
        "Firebase client keys are not configured yet. Add them in .env.local."
      );
      return;
    }
    setBusy(true);
    try {
      await signInWithPopup(auth, createGoogleProvider());
      router.push("/home");
    } catch {
      setError("Google sign-in was cancelled or failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send code.");
        return;
      }
      setOtpSent(true);
      setMessage(data.message || "Verification code sent.");
    } catch {
      setError("Network error requesting OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.customToken) {
        setError(data.error || "Invalid code.");
        return;
      }
      const auth = getFirebaseClientAuth();
      if (auth) {
        await signInWithCustomToken(auth, data.customToken);
        router.push("/home");
      } else {
        setError("Firebase client SDK is not configured.");
      }
    } catch {
      setError("Could not verify code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6">
        <div className="mb-5 text-center">
          <Link href="/home" className="inline-block">
            <RmcImage
              src={BRAND_ASSETS.logoMain}
              alt="RMC — Real Movie Company"
              className="mx-auto h-12 max-w-[180px]"
            />
          </Link>
          <div className="mt-2">
            <StatusPill label={SITE.tagline} tone="gold" />
          </div>
          <h1 className="m-0 mt-3 text-lg font-bold text-[var(--text-primary)]">
            Sign in to RMC
          </h1>
        </div>

        {!firebaseReady ? (
          <PreviewNotice text="Firebase credentials are not configured in .env.local yet. Google Sign-In and Email OTP activate once connected." />
        ) : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogleSignIn()}
          className="rmc-surface flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
        >
          <Shield className="h-4 w-4 text-[#00D5E8]" />
          Continue with Google
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          <span>or Email OTP</span>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rmc-gradient-btn inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold disabled:opacity-60"
            >
              <Mail className="h-4 w-4" />
              Send 6-digit code
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <p className="m-0 text-xs text-[var(--text-secondary)]">
              Enter the 6-digit code sent to <strong>{email}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-center font-mono text-lg tracking-widest text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rmc-gradient-btn w-full rounded-xl py-3 text-xs font-bold"
            >
              Verify & Sign In
            </button>
          </form>
        )}

        {error ? (
          <p className="m-0 mt-3 text-center text-xs text-pink-400">{error}</p>
        ) : null}
        {message ? (
          <p className="m-0 mt-3 text-center text-xs text-emerald-400">
            {message}
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <Link href="/register" className="font-semibold text-[#00D5E8]">
            Create account
          </Link>
          <Link href="/home" className="hover:text-[var(--text-primary)]">
            Back to preview
          </Link>
        </div>
      </div>
    </div>
  );
}
