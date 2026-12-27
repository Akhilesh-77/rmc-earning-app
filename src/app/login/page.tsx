"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Shield } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import {
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SITE } from "@/config/site";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getOAuthCallbackUrl } from "@/lib/auth/redirects";

export default function LoginPage() {
  const { supabaseReady, t } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errParam = params.get("error");
    if (errParam) {
      const id = window.requestAnimationFrame(() => {
        setError(
          errParam === "oauth_failed"
            ? "Sign-in could not be completed. Please try again."
            : errParam
        );
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
      );
      return;
    }
    setBusy(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getOAuthCallbackUrl(),
      },
    });
    if (oauthErr) {
      setError(oauthErr.message || "Could not start Google Sign-In.");
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth is not configured yet.");
      return;
    }
    setBusy(true);
    const { data: signData, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (authErr) {
      setBusy(false);
      setError(authErr.message || "Invalid email or password.");
      return;
    }
    if (signData.session?.access_token) {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: signData.session.access_token }),
      }).catch(() => {});
    }
    const meRes = await fetch("/api/auth/me").catch(() => null);
    const meData = meRes && meRes.ok ? await meRes.json() : null;
    setBusy(false);
    router.push(meData?.isAdmin ? "/admin" : "/home");
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6">
        <div className="mb-5 text-center">
          <Link href="/home" className="inline-block">
            <RmcImage
              src={BRAND_ASSETS.logoRound}
              alt="RMC — Real Movie Company"
              className="mx-auto h-16 w-16 rounded-full"
            />
          </Link>
          <div className="mt-2">
            <StatusPill label={SITE.tagline} tone="gold" />
          </div>
          <h1 className="m-0 mt-3 text-lg font-bold text-[var(--text-primary)]">
            {t("auth.signInTitle")}
          </h1>
        </div>

        {!supabaseReady ? (
          <PreviewNotice text="Supabase Auth keys are not configured locally yet. Connect them via Vercel or .env.local to activate Google OAuth and email sign-in." />
        ) : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogleSignIn()}
          className="rmc-surface flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
        >
          <Shield className="h-4 w-4 text-[#00D5E8]" />
          {t("auth.google")}
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          <span>or Email</span>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        <form onSubmit={handleEmailSignIn} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.passwordPlaceholder")}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rmc-gradient-btn inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            {t("auth.signInBtn")}
          </button>
        </form>

        <div className="mt-3 text-right">
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#00D5E8]"
          >
            {t("auth.sendReset")}
          </Link>
        </div>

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
            {t("auth.createAccount")}
          </Link>
          <Link href="/home" className="hover:text-[var(--text-primary)]">
            {t("auth.backToPreview")}
          </Link>
        </div>
      </div>
    </div>
  );
}
