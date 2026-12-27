"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BellRing, CheckCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  ModalSheet,
  PageTitleBar,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { formatDateTimeIN, safeInternalHref } from "@/lib/utils";

export default function NotificationsPage() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    pushPermission,
    requestPushPermission,
    t,
  } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <AppShell>
      <PageTitleBar
        title={t("header.notifications")}
        backHref="/home"
        rightSlot={
          notifications.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[#00D5E8]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t("notif.markAllRead")}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                aria-label={t("notif.clearAll")}
                className="inline-flex items-center gap-1 rounded-xl border border-pink-400/40 bg-pink-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-pink-300 [html[data-theme=light]_&]:text-pink-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("notif.clearAll")}
              </button>
            </div>
          ) : null
        }
      />

      {pushPermission !== "granted" && pushPermission !== "unsupported" ? (
        <div className="rmc-surface-elevated mb-4 flex items-center justify-between gap-3 rounded-2xl p-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-5 w-5 shrink-0 text-[#00D5E8]" />
            <span className="text-[var(--text-primary)]">
              {t("settings.enablePush")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void requestPushPermission()}
            className="rmc-gradient-btn shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            Enable
          </button>
        </div>
      ) : null}

      {notifications.length === 0 ? (
        <EmptyStateCard
          icon={BRAND_ASSETS.notificationsIcon}
          title={t("notif.empty")}
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`rmc-surface cursor-pointer rounded-2xl p-3.5 transition ${
                !n.isRead ? "border-cyan-400/50" : "opacity-85"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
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
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>{formatDateTimeIN(n.createdAt)}</span>
                    <StatusPill label={n.category} tone="cyan" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(n.id);
                  }}
                  aria-label={t("notif.delete")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:border-pink-400/40 hover:text-pink-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {n.actionHref ? (
                <Link
                  href={safeInternalHref(n.actionHref)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-2 inline-block text-xs font-semibold text-[#00D5E8]"
                >
                  Open details
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <ModalSheet
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={t("notif.confirmClear")}
      >
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmClear(false)}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            {t("system.cancel")}
          </button>
          <button
            type="button"
            onClick={() => {
              clearAllNotifications();
              setConfirmClear(false);
            }}
            className="flex-1 rounded-xl bg-pink-600 py-2.5 text-xs font-semibold text-white"
          >
            {t("notif.clearAll")}
          </button>
        </div>
      </ModalSheet>
    </AppShell>
  );
}
