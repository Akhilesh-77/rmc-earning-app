import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import {
  formatPaiseToINR,
  getPlanById,
  PROPOSED_MEMBERSHIP_PLANS,
} from "@/config/membership-plans";

export function generateStaticParams() {
  return PROPOSED_MEMBERSHIP_PLANS.map((plan) => ({ id: plan.slug }));
}

export default async function LevelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const plan = getPlanById(id);
  if (!plan) notFound();

  return (
    <AppShell>
      <PageTitleBar title={`${plan.id} — ${plan.name}`} backHref="/levels" />

      <PreviewNotice text="Draft proposal only. Live purchase is disabled pending service, pricing, payment, and Indian legal approval." />

      <section className="rmc-surface-elevated flex flex-col items-center rounded-3xl p-5 text-center sm:flex-row sm:text-left">
        <div className="mb-3 flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl bg-[var(--icon-tile-bg)] p-2 sm:mb-0 sm:mr-5">
          <RmcImage
            src={plan.badgeUrl}
            alt={`${plan.name} badge`}
            className="h-24 w-24"
          />
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <StatusPill label={plan.id} tone="cyan" />
            <StatusPill label="Draft — not on sale" tone="gold" />
          </div>
          <h2 className="m-0 mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {plan.name}
          </h2>
          <p className="m-0 mt-1 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
            Proposed price: {formatPaiseToINR(plan.proposedPricePaise)} ({plan.durationDays} days)
          </p>
          <p className="m-0 mt-2 text-xs text-[var(--text-secondary)]">
            {plan.shortDescription}
          </p>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="rmc-surface rounded-2xl p-4">
          <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Services included
          </h3>
          <ul className="mt-2.5 space-y-2 p-0">
            {plan.servicesIncluded.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
              >
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D5E8]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rmc-surface rounded-2xl p-4">
          <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Campaign categories
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {plan.campaignCategories.map((cat) => (
              <StatusPill key={cat} label={cat} tone="cyan" />
            ))}
          </div>
          <p className="m-0 mt-3 text-xs text-[var(--text-secondary)]">
            Support tier: <strong>{plan.supportTier}</strong>
          </p>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            Active campaign limit: <strong>{plan.maxConcurrentCampaigns}</strong>
          </p>
        </section>
      </div>

      <section className="rmc-surface mt-3 rounded-2xl p-4 text-xs text-[var(--text-secondary)]">
        <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          Renewal & eligibility
        </h3>
        <p className="m-0 mt-2">
          <strong>Renewal:</strong> {plan.renewalRule}
        </p>
        <p className="m-0 mt-1">
          <strong>Eligibility:</strong> {plan.eligibilityNotes}
        </p>
        <p className="m-0 mt-2">
          Memberships provide platform services and category access. They do not guarantee daily income or investment returns.
        </p>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-muted)] opacity-80"
        >
          <Lock className="h-4 w-4" />
          Purchase disabled (draft plan)
        </button>
        <Link
          href="/legal/membership-terms"
          className="inline-flex flex-1 items-center justify-center rounded-2xl border border-[var(--border-accent)] px-4 py-3 text-xs font-semibold text-[#00D5E8]"
        >
          Read membership terms
        </Link>
      </div>
    </AppShell>
  );
}
