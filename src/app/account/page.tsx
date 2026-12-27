"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import { RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { ACCOUNT_MENU_ITEMS } from "@/config/site";
import { formatDateIN } from "@/lib/utils";

const ACCOUNT_KEY_MAP: Record<string, string> = {
  profile: "account.profile",
  "my-wallet": "account.myWallet",
  "add-money": "account.addMoney",
  withdraw: "account.withdraw",
  earnings: "account.earnings",
  "bank-account": "account.bankAccount",
  kyc: "account.kyc",
  membership: "account.membership",
  "upgrade-level": "account.upgradeLevel",
  "tx-history": "account.txHistory",
  "payment-history": "account.paymentHistory",
  "membership-history": "account.membershipHistory",
  referrals: "account.referrals",
  rewards: "account.rewards",
  notifications: "account.notifications",
  security: "account.security",
  settings: "account.settings",
  language: "account.language",
  "user-agreement": "account.userAgreement",
  terms: "account.terms",
  privacy: "account.privacy",
  support: "account.support",
  about: "account.about",
  logout: "account.logout",
};

export default function AccountPage() {
  const { profile, isAuthenticated, signOut, getAccessToken, t } = useApp();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);

  // Server-verified role check strictly for UI visibility (API routes enforce independently)
  useEffect(() => {
    let active = true;
    async function checkRole() {
      if (!isAuthenticated) {
        if (active) setIsAdmin(false);
        return;
      }
      const token = await getAccessToken();
      const res = await fetch("/api/auth/me", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null);
      if (!res || !res.ok) return;
      const data = await res.json();
      if (active) setIsAdmin(Boolean(data.isAdmin));
    }
    void checkRole();
    return () => {
      active = false;
    };
  }, [isAuthenticated, getAccessToken]);

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <AppShell>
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
              ID:{" "}
              <span className="font-mono font-semibold">
                {profile.memberCode}
              </span>
            </p>
            <p className="m-0 text-xs text-[var(--text-muted)]">
              {formatDateIN(profile.createdAt)}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusPill
                label={isAuthenticated ? "Signed in" : t("system.preview")}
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
            {t("account.editProfile")}
          </Link>
          {isAdmin ? (
            <Link
              href="/admin"
              className="rmc-gold-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-center text-xs font-bold"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Portal
            </Link>
          ) : null}
          {!isAuthenticated ? (
            <Link
              href="/login"
              className="rmc-gradient-btn flex-1 rounded-xl py-2 text-center text-xs font-semibold"
            >
              {t("system.signIn")}
            </Link>
          ) : null}
        </div>
      </section>

      <nav
        aria-label="Account menu"
        className="rmc-surface overflow-hidden rounded-3xl"
      >
        <ul className="m-0 divide-y divide-[var(--border-subtle)] p-0">
          {ACCOUNT_MENU_ITEMS.map((item) => {
            const label = t(ACCOUNT_KEY_MAP[item.id] || item.label);
            const content = (
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[var(--bg-subtle)]">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--icon-tile-bg)] p-1">
                    <RmcImage
                      src={item.icon}
                      alt={label}
                      className="h-8 w-8"
                    />
                  </div>
                  <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {label}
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
