"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { formatDateIN } from "@/lib/utils";

export default function AnnouncementsPage() {
  const {
    announcements,
    acknowledgedAnnouncementIds,
    acknowledgeAnnouncement,
  } = useApp();

  return (
    <AppShell>
      <PageTitleBar title="Announcements" backHref="/home" />

      <div className="space-y-3">
        {announcements.map((item) => {
          const isAck = acknowledgedAnnouncementIds.includes(item.id);
          return (
            <article key={item.id} className="rmc-surface rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <RmcImage
                  src={BRAND_ASSETS.announceIcon}
                  alt="Announcement"
                  className="h-9 w-9 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <StatusPill
                      label={item.priority}
                      tone={
                        item.priority === "urgent"
                          ? "pink"
                          : item.priority === "important"
                            ? "gold"
                            : "cyan"
                      }
                    />
                    {item.isDemo ? <StatusPill label="Preview" tone="neutral" /> : null}
                  </div>
                  <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.body}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{formatDateIN(item.startsAt)}</span>
                    {item.requiresAcknowledgement ? (
                      isAck ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => acknowledgeAnnouncement(item.id)}
                          className="rmc-gradient-btn rounded-lg px-3 py-1 text-[11px] font-semibold"
                        >
                          Acknowledge
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </AppShell>
  );
}
