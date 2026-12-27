"use client";

import React from "react";
import Link from "next/link";
import { BRAND_ASSETS } from "@/config/assets";
import { RmcImage } from "@/components/shared/UiPrimitives";

export function FloatingSupport() {
  return (
    <Link
      href="/support"
      aria-label="Customer support"
      title="Customer support"
      className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] right-3 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--bg-surface-solid)] shadow-lg transition hover:scale-105 active:scale-95 sm:right-6"
    >
      <RmcImage
        src={BRAND_ASSETS.customerSupport}
        alt="Customer support"
        className="h-11 w-11 rounded-full"
      />
    </Link>
  );
}
