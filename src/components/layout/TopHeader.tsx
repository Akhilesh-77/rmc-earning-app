"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Moon, ShieldCheck, Sun } from "lucide-react";
import { BRAND_ASSETS } from "@/config/assets";
import { SUPPORTED_LANGUAGES } from "@/config/site";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage } from "@/components/shared/UiPrimitives";

export function TopHeader() {
  const { theme, toggleTheme, language, setLanguage, notifications, isAdmin, t } = useApp();
  const [langOpen, setLangOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastYRef = useRef(0);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Hide header smoothly when scrolling down; return when scrolling up
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 60) {
        setHidden(false);
      } else if (y > lastYRef.current + 12) {
        setHidden(true);
        setLangOpen(false);
      } else if (y < lastYRef.current - 12) {
        setHidden(false);
      }
      lastYRef.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[var(--border-subtle)] backdrop-blur-md transition-transform duration-300 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
      style={{ backgroundColor: "var(--header-bg)" }}
    >
      <div className="mx-auto flex h-[80px] max-w-4xl items-center justify-between px-3 sm:px-4">
        {/* Left: Language icon + selector */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-label={t("header.selectLanguage")}
            aria-expanded={langOpen}
            className="flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 transition hover:border-[var(--border-accent)]"
          >
            <RmcImage
              src={BRAND_ASSETS.languageIcon}
              alt={t("header.selectLanguage")}
              className="h-7 w-7 rounded-md"
            />
            <span className="text-xs font-bold uppercase text-[var(--text-primary)]">
              {language}
            </span>
          </button>

          {langOpen ? (
            <div
              role="menu"
              className="rmc-surface-elevated absolute left-0 top-12 z-50 w-44 rounded-2xl p-1.5"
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
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    language === item.code
                      ? "bg-cyan-400/25 text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span>{item.nativeLabel}</span>
                  <span className="text-[11px] uppercase opacity-75">
                    {item.code}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Centre: Larger round RMC Logo (links directly to /admin for verified admin) */}
        <div className="flex items-center gap-2">
          <Link
            href={isAdmin ? "/admin" : "/home"}
            className="flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D5E8]"
            aria-label={isAdmin ? "RMC Admin Portal" : "RMC Home"}
          >
            <RmcImage
              src={BRAND_ASSETS.logoRound}
              alt="RMC — Real Movie Company"
              className="h-[68px] w-[68px] rounded-full drop-shadow-[0_0_14px_rgba(0,213,232,0.38)] transition-transform hover:scale-105"
            />
          </Link>
          {isAdmin ? (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-full border border-[#FFD447]/60 bg-amber-400/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#FFD447] sm:inline-flex"
            >
              <ShieldCheck className="h-3 w-3" />
              Admin
            </Link>
          ) : null}
        </div>

        {/* Right: Notifications + Theme toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            aria-label={t("header.notifications")}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition hover:border-[var(--border-accent)]"
          >
            <RmcImage
              src={BRAND_ASSETS.notificationsIcon}
              alt={t("header.notifications")}
              className="h-7 w-7 rounded-md"
            />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? t("header.lightMode") : t("header.darkMode")
            }
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition hover:border-[var(--border-gold)]"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5 text-[#FFD447]" />
            ) : (
              <Moon className="h-5 w-5 text-[#168BFF]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
