"use client";

import React from "react";
import Link from "next/link";
import { CheckCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { formatDateTimeIN, safeInternalHref } from "@/lib/utils";

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    useApp();

  return (
    <AppShell>
      <PageTitleBar
        title="Notifications"
        backHref="/home"
        rightSlot={
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[#00D5E8]"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        }
      />

      {notifications.length === 0 ? (
        <EmptyStateCard
          icon={BRAND_ASSETS.notificationsIcon}
          title="No notifications right now."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`rmc-surface cursor-pointer rounded-2xl p-3.5 transition ${
                !n.isRead ? "border-cyan-400/50" : "opacity-80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.isRead ? (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-pink-500" />
                    ) : null}
                    <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                      {n.title}
                    </h2>
                  </div>
                  <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
                    {n.body}
                  </p>
                  <p className="m-0 mt-1.5 text-[11px] text-[var(--text-muted)]">
                    {formatDateTimeIN(n.createdAt)}
                  </p>
                </div>
                <StatusPill label={n.category} tone="cyan" />
              </div>
              {n.actionHref ? (
                <Link
                  href={safeInternalHref(n.actionHref)}
                  className="mt-2 inline-block text-xs font-semibold text-[#00D5E8]"
                >
                  Open details
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
