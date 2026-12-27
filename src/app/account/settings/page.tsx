"use client";

import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { PageTitleBar } from "@/components/shared/UiPrimitives";
import { SUPPORTED_LANGUAGES } from "@/config/site";

export default function SettingsPage() {
  const { theme, setTheme, language, setLanguage } = useApp();

  return (
    <AppShell>
      <PageTitleBar title="Settings" backHref="/account" />

      <div className="space-y-4">
        <section className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Appearance
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["dark", "light"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition ${
                  theme === mode
                    ? "border-[#00D5E8] bg-cyan-400/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {mode} mode
              </button>
            ))}
          </div>
        </section>

        <section id="language" className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Language
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  language === lang.code
                    ? "border-[#FFD447] bg-amber-400/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </section>

        <Link
          href="/tutorial"
          className="rmc-surface block rounded-2xl p-4 text-sm font-semibold text-[#00D5E8]"
        >
          Open How to Use RMC tutorial
        </Link>
      </div>
    </AppShell>
  );
}
