"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { BRAND_ASSETS } from "@/config/assets";
import { SUPPORTED_LANGUAGES } from "@/config/site";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage } from "@/components/shared/UiPrimitives";

export function TopHeader() {
  const { theme, toggleTheme, language, setLanguage, notifications } = useApp();
  const [langOpen, setLangOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header
      className="sticky top-0 z-40 border-b border-[var(--border-subtle)] backdrop-blur-md"
      style={{ backgroundColor: "var(--header-bg)" }}
    >
      <div className="mx-auto flex h-[76px] max-w-4xl items-center justify-between px-3 sm:px-4">
        {/* Left: Language icon + selector */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-label="Select language"
            aria-expanded={langOpen}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 transition hover:border-[var(--border-accent)]"
          >
            <RmcImage
              src={BRAND_ASSETS.languageIcon}
              alt="Language"
              className="h-6 w-6 rounded-md"
            />
            <span className="text-[11px] font-semibold uppercase text-[var(--text-primary)]">
              {language}
            </span>
          </button>

          {langOpen ? (
            <div
              role="menu"
              className="rmc-surface-elevated absolute left-0 top-11 z-50 w-40 rounded-2xl p-1.5"
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLanguage(item.code);
                    setLangOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                    language === item.code
                      ? "bg-cyan-400/20 text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span>{item.nativeLabel}</span>
                  <span className="text-[10px] uppercase opacity-70">
                    {item.code}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Centre: Larger round RMC Logo */}
        <Link
          href="/home"
          className="flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D5E8]"
          aria-label="RMC Home"
        >
          <RmcImage
            src={BRAND_ASSETS.logoRound}
            alt="RMC — Real Movie Company"
            className="h-16 w-16 rounded-full drop-shadow-[0_0_12px_rgba(0,213,232,0.35)] transition-transform hover:scale-105"
          />
        </Link>

        {/* Right: Notifications + Theme toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition hover:border-[var(--border-accent)]"
          >
            <RmcImage
              src={BRAND_ASSETS.notificationsIcon}
              alt="Notifications"
              className="h-6 w-6 rounded-md"
            />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition hover:border-[var(--border-gold)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-[#FFD447]" />
            ) : (
              <Moon className="h-4 w-4 text-[#168BFF]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
