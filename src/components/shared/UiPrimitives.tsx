"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function RmcImage({
  src,
  alt,
  className,
  fallbackSrc = "https://ik.imagekit.io/zwh8qb9f7/rmc%20round%20logo.png",
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const imgSrc = failedSrc === src ? fallbackSrc : src;

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (src !== fallbackSrc) setFailedSrc(src);
      }}
      className={cn("object-contain", className)}
    />
  );
}

export function StatusPill({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: "gold" | "cyan" | "green" | "pink" | "amber" | "neutral";
  className?: string;
}) {
  const toneClasses = {
    gold: "bg-amber-400/15 text-amber-300 border-amber-400/35 [html[data-theme=light]_&]:text-amber-700 [html[data-theme=light]_&]:bg-amber-100",
    cyan: "bg-cyan-400/15 text-cyan-300 border-cyan-400/35 [html[data-theme=light]_&]:text-cyan-800 [html[data-theme=light]_&]:bg-cyan-50",
    green: "bg-emerald-400/15 text-emerald-300 border-emerald-400/35 [html[data-theme=light]_&]:text-emerald-800 [html[data-theme=light]_&]:bg-emerald-50",
    pink: "bg-pink-400/15 text-pink-300 border-pink-400/35 [html[data-theme=light]_&]:text-pink-800 [html[data-theme=light]_&]:bg-pink-50",
    amber: "bg-orange-400/15 text-orange-300 border-orange-400/35 [html[data-theme=light]_&]:text-orange-800 [html[data-theme=light]_&]:bg-orange-50",
    neutral: "bg-white/10 text-[var(--text-secondary)] border-[var(--border-subtle)] [html[data-theme=light]_&]:bg-slate-100",
  }[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
        toneClasses,
        className
      )}
    >
      {label}
    </span>
  );
}

export function PageTitleBar({
  title,
  backHref,
  rightSlot,
}: {
  title: string;
  backHref?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Go back"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        ) : null}
        <h1 className="truncate text-lg font-bold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
      </div>
      {rightSlot}
    </div>
  );
}

export function PreviewNotice({
  text = "Service availability updates automatically once account verification and campaign checks are complete.",
}: {
  text?: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[var(--border-gold)] bg-amber-400/10 px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F6AA36]" />
      <p className="m-0 leading-relaxed">{text}</p>
    </div>
  );
}

export function EmptyStateCard({
  icon,
  title,
  actionLabel,
  actionHref,
}: {
  icon?: string;
  title: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="rmc-surface flex flex-col items-center rounded-2xl px-5 py-8 text-center">
      {icon ? (
        <RmcImage src={icon} alt={title} className="mb-3 h-14 w-14 rounded-xl" />
      ) : null}
      <p className="m-0 text-sm font-medium text-[var(--text-secondary)]">
        {title}
      </p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="rmc-gradient-btn mt-4 inline-flex items-center rounded-xl px-4 py-2 text-xs font-semibold"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ModalSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="rmc-surface-elevated w-full max-w-lg rounded-t-3xl p-5 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
