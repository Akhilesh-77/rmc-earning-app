"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { ACCOUNT_MENU_ITEMS } from "@/config/site";
import { formatDateIN } from "@/lib/utils";

export default function AccountPage() {
  const { profile, isAuthenticated, signOut } = useApp();
  const router = useRouter();

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <AppShell>
      {/* Top profile summary card */}
      <section className="rmc-surface-elevated mb-4 rounded-3xl p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-accent)] bg-[var(--icon-tile-bg)]">
            <RmcImage
              src={profile.avatarUrl || BRAND_ASSETS.logoRound}
              alt={profile.fullName}
              className="h-14 w-14 rounded-xl"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="m-0 truncate text-base font-bold text-[var(--text-primary)]">
              {profile.fullName}
            </h1>
            <p className="m-0 mt-0.5 text-xs text-[var(--text-secondary)]">
              ID: <span className="font-mono font-semibold">{profile.memberCode}</span>
            </p>
            <p className="m-0 text-[11px] text-[var(--text-muted)]">
              Joined: {formatDateIN(profile.createdAt)}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusPill
                label={isAuthenticated ? "Signed in" : "Preview"}
                tone={isAuthenticated ? "green" : "cyan"}
              />
              <StatusPill
                label={`KYC: ${profile.kycStatus.replace("_", " ")}`}
                tone={profile.kycStatus === "verified" ? "green" : "gold"}
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-2 border-t border-[var(--border-subtle)] pt-3">
          <Link
            href="/profile"
            className="flex-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] py-2 text-center text-xs font-semibold text-[var(--text-primary)]"
          >
            Edit Profile
          </Link>
          {!isAuthenticated ? (
            <Link
              href="/login"
              className="rmc-gradient-btn flex-1 rounded-xl py-2 text-center text-xs font-semibold"
            >
              Sign In
            </Link>
          ) : null}
        </div>
      </section>

      {/* Exact 24-item Account menu specified in Part 8 */}
      <nav aria-label="Account menu" className="rmc-surface overflow-hidden rounded-3xl">
        <ul className="m-0 divide-y divide-[var(--border-subtle)] p-0">
          {ACCOUNT_MENU_ITEMS.map((item) => {
            const content = (
              <div className="flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-[var(--bg-subtle)]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                    <RmcImage
                      src={item.icon}
                      alt={item.label}
                      className="h-7 w-7"
                    />
                  </div>
                  <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {item.label}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </div>
            );

            if ("isLogoutAction" in item && item.isLogoutAction) {
              return (
                <li key={item.id} className="list-none">
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full text-left"
                  >
                    {content}
                  </button>
                </li>
              );
            }

            return (
              <li key={item.id} className="list-none">
                <Link href={item.href}>{content}</Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </AppShell>
  );
}
