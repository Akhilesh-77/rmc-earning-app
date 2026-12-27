"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getBrowserAppOrigin } from "@/lib/auth/redirects";

export default function ForgotPasswordPage() {
  const { t } = useApp();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth is not configured yet.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getBrowserAppOrigin()}/login`,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setMessage("If an account exists for that email, a reset link was sent.");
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
            {t("auth.resetTitle")}
          </h1>
        </div>

        <form onSubmit={handleReset} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
          {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
          {message ? (
            <p className="m-0 text-xs text-emerald-400">{message}</p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="rmc-gradient-btn w-full rounded-xl py-3 text-xs font-bold"
          >
            {t("auth.resetBtn")}
          </button>
        </form>

        <div className="mt-4 text-center text-xs">
          <Link href="/login" className="font-semibold text-[#00D5E8]">
            {t("system.back")}
          </Link>
        </div>
      </div>
    </div>
  );
}
