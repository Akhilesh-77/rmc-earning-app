"use client";

import React from "react";
import Link from "next/link";
import { BellRing } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  useApp,
  type FontFamilyPref,
  type TextSizePref,
} from "@/components/providers/AppProviders";
import { PageTitleBar, StatusPill } from "@/components/shared/UiPrimitives";
import { SUPPORTED_LANGUAGES } from "@/config/site";

export default function SettingsPage() {
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    fontFamily,
    setFontFamily,
    textSize,
    setTextSize,
    pushPermission,
    requestPushPermission,
    t,
  } = useApp();

  const fontOptions: { id: FontFamilyPref; labelKey: string }[] = [
    { id: "default", labelKey: "settings.fontDefault" },
    { id: "arial", labelKey: "settings.fontArial" },
    { id: "times", labelKey: "settings.fontTimes" },
  ];

  const sizeOptions: { id: TextSizePref; labelKey: string }[] = [
    { id: "small", labelKey: "settings.sizeSmall" },
    { id: "medium", labelKey: "settings.sizeMedium" },
    { id: "large", labelKey: "settings.sizeLarge" },
    { id: "xlarge", labelKey: "settings.sizeXLarge" },
  ];

  return (
    <AppShell>
      <PageTitleBar title={t("settings.title")} backHref="/account" />

      <div className="space-y-4">
        {/* Theme */}
        <section className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            {t("settings.appearance")}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["dark", "light"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                  theme === mode
                    ? "border-[#00D5E8] bg-cyan-400/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {mode === "dark" ? t("settings.dark") : t("settings.light")}
              </button>
            ))}
          </div>
        </section>

        {/* Language */}
        <section id="language" className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            {t("settings.language")}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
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

        {/* Typography: Font family */}
        <section className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            {t("settings.fontFamily")}
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {fontOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontFamily(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  fontFamily === opt.id
                    ? "border-[#00D5E8] bg-cyan-400/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </section>

        {/* Typography: Text size */}
        <section className="rmc-surface rounded-2xl p-4">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            {t("settings.textSize")}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {sizeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTextSize(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  textSize === opt.id
                    ? "border-[#FFD447] bg-amber-400/20 text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </section>

        {/* Push Notifications */}
        <section className="rmc-surface rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#00D5E8]" />
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                {t("settings.push")}
              </h2>
            </div>
            <StatusPill
              label={
                pushPermission === "granted"
                  ? t("settings.pushEnabled")
                  : pushPermission === "denied"
                    ? t("settings.pushDenied")
                    : pushPermission === "unsupported"
                      ? t("settings.pushUnsupported")
                      : "Not enabled"
              }
              tone={pushPermission === "granted" ? "green" : "gold"}
            />
          </div>
          {pushPermission !== "granted" && pushPermission !== "unsupported" ? (
            <button
              type="button"
              onClick={() => void requestPushPermission()}
              className="rmc-gradient-btn mt-3 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {t("settings.enablePush")}
            </button>
          ) : null}
        </section>

        <Link
          href="/tutorial"
          className="rmc-surface flex items-center justify-between rounded-2xl p-4 text-sm font-semibold text-[#00D5E8]"
        >
          <span>Help → Replay Tutorial</span>
          <span className="text-xs text-[var(--text-muted)]">Open</span>
        </Link>
      </div>
    </AppShell>
  );
}
