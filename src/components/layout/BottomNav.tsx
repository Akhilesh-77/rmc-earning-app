"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BOTTOM_NAV_ITEMS } from "@/config/site";
import { RmcImage } from "@/components/shared/UiPrimitives";
import { cn } from "@/lib/utils";

const ROUND_ICON_IDS = new Set(["level", "earnings"]);

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="rmc-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] backdrop-blur-lg"
      style={{ backgroundColor: "var(--nav-bg)" }}
    >
      <div className="mx-auto grid max-w-4xl grid-cols-5 items-center px-1 pt-1.5">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/home" && pathname.startsWith(item.href)) ||
            (item.href === "/account" &&
              (pathname.startsWith("/profile") ||
                pathname.startsWith("/wallet")));

          const isRound = ROUND_ICON_IDS.has(item.id);

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-center transition",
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
                        "h-10 w-10 overflow-hidden rounded-full bg-black",
                        isActive
                          ? "ring-2 ring-[#00D5E8] shadow-[0_0_12px_rgba(0,213,232,0.45)]"
                          : "ring-1 ring-[var(--border-accent)]"
                      )
                    : cn(
                        "h-10 w-11 rounded-xl",
                        isActive
                          ? "bg-gradient-to-tr from-[#00D5E8]/25 via-[#168BFF]/20 to-[#EC4899]/25 ring-1 ring-[#00D5E8]/45"
                          : "bg-transparent"
                      )
                )}
              >
                <RmcImage
                  src={item.icon}
                  alt={item.label}
                  className={cn(
                    "transition-transform",
                    isRound
                      ? "h-full w-full scale-[1.12] rounded-full object-cover"
                      : "h-8 w-8",
                    isActive ? "scale-[1.16]" : "opacity-90",
                    !isRound && isActive ? "scale-105" : ""
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-[10px] leading-tight",
                  isActive
                    ? "font-bold text-[#FFD447] [html[data-theme=light]_&]:text-[#168BFF]"
                    : "font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
