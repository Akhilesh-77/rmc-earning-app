"use client";

import React from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { TopHeader } from "./TopHeader";
import { BottomNav } from "./BottomNav";
import { FloatingSupport } from "./FloatingSupport";
import { useApp } from "@/components/providers/AppProviders";
import { ModalSheet } from "@/components/shared/UiPrimitives";

export function AppShell({
  children,
  hideSupport = false,
  fullBleed = false,
}: {
  children: React.ReactNode;
  hideSupport?: boolean;
  fullBleed?: boolean;
}) {
  const {
    isOnline,
    pwaUpdateReady,
    applyPwaUpdate,
    showInstallHelp,
    setShowInstallHelp,
  } = useApp();

  return (
    <div className="flex min-h-dvh flex-col">
      <TopHeader />

      {!isOnline ? (
        <div className="flex items-center justify-center gap-2 bg-amber-500/20 px-4 py-1.5 text-xs font-medium text-[#FFD447]">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline. Balances and payments require a connection.</span>
        </div>
      ) : null}

      {pwaUpdateReady ? (
        <div className="flex items-center justify-center gap-3 bg-cyan-500/20 px-4 py-1.5 text-xs font-medium text-[var(--text-primary)]">
          <span>A new app version is ready.</span>
          <button
            type="button"
            onClick={applyPwaUpdate}
            className="inline-flex items-center gap-1 rounded-lg bg-[#00D5E8] px-2.5 py-0.5 text-[11px] font-bold text-[#171B27]"
          >
            <RefreshCw className="h-3 w-3" />
            Update
          </button>
        </div>
      ) : null}

      <main
        className={
          fullBleed
            ? "flex-1 pb-[calc(env(safe-area-inset-bottom,0px)+72px)]"
            : "mx-auto w-full max-w-4xl flex-1 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+96px)] pt-4 sm:px-4"
        }
      >
        {children}
      </main>

      {!hideSupport ? <FloatingSupport /> : null}
      <BottomNav />

      <ModalSheet
        open={showInstallHelp}
        onClose={() => setShowInstallHelp(false)}
        title="Add RMC to Home Screen"
      >
        <div className="space-y-3 text-sm text-[var(--text-secondary)]">
          <p className="m-0">
            Your browser does not show an automatic install prompt right now.
          </p>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
            <p className="m-0 font-semibold text-[var(--text-primary)]">
              Android (Chrome)
            </p>
            <p className="m-0 mt-1 text-xs">
              Tap the three dots menu in the top-right corner, then tap{" "}
              <strong>Add to Home screen</strong> or <strong>Install app</strong>.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
            <p className="m-0 font-semibold text-[var(--text-primary)]">
              iPhone / iPad (Safari)
            </p>
            <p className="m-0 mt-1 text-xs">
              Tap the Share icon, then choose <strong>Add to Home Screen</strong>.
            </p>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
