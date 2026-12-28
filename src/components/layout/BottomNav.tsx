"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BOTTOM_NAV_ITEMS } from "@/config/site";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage } from "@/components/shared/UiPrimitives";
import { cn } from "@/lib/utils";

const ROUND_ICON_IDS = new Set(["level", "earnings"]);

export function BottomNav() {
  const pathname = usePathname();
  const { t, isAdmin } = useApp();

  return (
    <nav
      aria-label="Primary navigation"
      className="rmc-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] backdrop-blur-lg"
      style={{ backgroundColor: "var(--nav-bg)" }}
    >
      <div
        className={cn(
          "mx-auto grid max-w-4xl items-center px-1 pt-2",
          isAdmin ? "grid-cols-6" : "grid-cols-5"
        )}
      >
        {BOTTOM_NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/home" && pathname.startsWith(item.href)) ||
            (item.href === "/account" &&
              (pathname.startsWith("/profile") ||
                pathname.startsWith("/wallet")));

          const isRound = ROUND_ICON_IDS.has(item.id);
          const translatedLabel = t(`nav.${item.id}`);

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-center transition",
                isActive
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              )}
            >
              <div
                className={cn(
                  "flex items-center justify-center transition",
                  isRound
                    ? cn(
                        "h-11 w-11 overflow-hidden rounded-full bg-black",
                        isActive
                          ? "ring-2 ring-[#00D5E8] shadow-[0_0_12px_rgba(0,213,232,0.45)]"
                          : "ring-1 ring-[var(--border-accent)]"
                      )
                    : cn(
                        "h-11 w-12 rounded-xl",
                        isActive
                          ? "bg-gradient-to-tr from-[#00D5E8]/25 via-[#168BFF]/20 to-[#EC4899]/25 ring-1 ring-[#00D5E8]/45"
                          : "bg-transparent"
                      )
                )}
              >
                <RmcImage
                  src={item.icon}
                  alt={translatedLabel}
                  className={cn(
                    "transition-transform",
                    isRound
                      ? "h-full w-full scale-[1.12] rounded-full object-cover"
                      : "h-9 w-9",
                    isActive ? (isRound ? "scale-[1.16]" : "scale-105") : "opacity-90"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-[11px] leading-tight",
                  isActive
                    ? "font-bold text-[#FFD447] [html[data-theme=light]_&]:text-[#168BFF]"
                    : "font-semibold"
                )}
              >
                {translatedLabel}
              </span>
            </Link>
          );
        })}

        {/* Admin-only navigation tab (hidden from normal users and guests) */}
        {isAdmin ? (
          <Link
            href="/admin"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-center transition",
              pathname.startsWith("/admin")
                ? "text-[#FFD447]"
                : "text-[var(--text-muted)] hover:text-[#FFD447]"
            )}
          >
            <div
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl transition",
                pathname.startsWith("/admin")
                  ? "bg-amber-400/25 ring-2 ring-[#FFD447] shadow-[0_0_12px_rgba(255,212,71,0.4)]"
                  : "bg-amber-400/10 ring-1 ring-amber-400/35"
              )}
            >
              <ShieldCheck className="h-6 w-6 text-[#FFD447]" />
            </div>
            <span className="text-[11px] font-bold leading-tight text-[#FFD447]">
              Admin
            </span>
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
