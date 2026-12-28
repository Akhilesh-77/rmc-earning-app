"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { GoogleSignInButton } from "@/components/shared/GoogleSignInButton";
import {
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SITE } from "@/config/site";

export default function LoginPage() {
  const { supabaseReady, isAuthenticated, authLoading, getAccessToken } = useApp();
  const router = useRouter();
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

  // Redirect users who are already signed in to their proper destination
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let active = true;
    async function redirectSignedIn() {
      const token = await getAccessToken();
      const res = await fetch("/api/auth/me", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null);
      if (!active) return;
      if (!res || !res.ok) {
        router.replace("/home");
        return;
      }
      const data = await res.json();
      if (data.isAdmin) {
        router.replace("/admin");
      } else if (data.registrationCompleted === false) {
        router.replace("/complete-profile");
      } else {
        router.replace("/home");
      }
    }
    void redirectSignedIn();
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, getAccessToken, router]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="rmc-surface-elevated w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="mb-6 text-center">
          <Link href="/home" className="inline-block">
            <RmcImage
              src={BRAND_ASSETS.logoRound}
              alt="RMC — Real Movie Company"
              className="mx-auto h-20 w-20 rounded-full drop-shadow-[0_0_16px_rgba(0,213,232,0.4)]"
            />
          </Link>
          <div className="mt-3">
            <StatusPill label={SITE.tagline} tone="gold" />
          </div>
          <h1 className="m-0 mt-4 text-xl font-extrabold text-[var(--text-primary)]">
            Sign in to RMC
          </h1>
          <p className="m-0 mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Use your Google account to sign in or create your RMC account. New
            members will add their name, mobile number, and bank details in the
            next step.
          </p>
        </div>

        {!supabaseReady ? (
          <div className="mb-4">
            <PreviewNotice text="Supabase Auth keys are not configured in this environment yet. Add them in Vercel or .env.local to enable live Google Sign-In." />
          </div>
        ) : null}

        <GoogleSignInButton
          label="Sign in with Google"
          onError={setError}
        />

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-pink-400/40 bg-pink-500/10 p-3 text-center text-xs text-pink-300"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-[var(--border-subtle)] pt-4 text-center text-[11px] text-[var(--text-muted)]">
          <p className="m-0 leading-relaxed">
            By continuing, you will be asked to review and accept the{" "}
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
          </p>
          <Link
            href="/home"
            className="text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
