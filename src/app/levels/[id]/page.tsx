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
  getIllustrativeLevelMetrics,
  getPlanById,
  PROPOSED_MEMBERSHIP_PLANS,
} from "@/config/membership-plans";
import { formatINRFromPaise, formatINRLakhFromPaise } from "@/lib/utils";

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

  const fullAmount = formatINRFromPaise(plan.proposedPricePaise);
  const lakhNote =
    plan.proposedPricePaise >= 10000000
      ? ` (${formatINRLakhFromPaise(plan.proposedPricePaise)})`
      : "";
  const metrics = getIllustrativeLevelMetrics(plan);

  return (
    <AppShell>
      <PageTitleBar title={`${plan.id} — ${plan.name}`} backHref="/levels" />

      <PreviewNotice text="Membership amount is separate from campaign rewards. Availability shows as Coming soon until campaign funding and legal checks are complete." />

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
            <StatusPill label="Coming soon" tone="gold" />
          </div>
          <h2 className="m-0 mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
            {plan.name}
          </h2>
          <p className="m-0 mt-1 text-base font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
            Membership amount: {fullAmount}
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {lakhNote}
            </span>
          </p>
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            Duration: {plan.durationDays} days
          </p>
        </div>
      </section>

      {/* Illustrative maximum scenario (strictly conditional, separate from membership fee) */}
      {metrics ? (
        <section className="rmc-surface mt-4 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
              Illustrative campaign maximums
            </h3>
            <StatusPill label="Not guaranteed" tone="gold" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <p className="m-0 text-[10px] text-[var(--text-muted)]">Videos/day</p>
              <p className="m-0 mt-1 text-sm font-extrabold text-[var(--text-primary)]">
                {metrics.videosPerDay}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <p className="m-0 text-[10px] text-[var(--text-muted)]">Reward/video</p>
              <p className="m-0 mt-1 text-sm font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                {formatINRFromPaise(metrics.rewardPerVideoPaise)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <p className="m-0 text-[10px] text-[var(--text-muted)]">Daily max*</p>
              <p className="m-0 mt-1 text-sm font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                {formatINRFromPaise(metrics.dailyMaxPaise)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <p className="m-0 text-[10px] text-[var(--text-muted)]">Monthly max (30d)*</p>
              <p className="m-0 mt-1 text-sm font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                {formatINRFromPaise(metrics.monthlyMaxPaise)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 col-span-2 sm:col-span-1">
              <p className="m-0 text-[10px] text-[var(--text-muted)]">Annual max (365d)*</p>
              <p className="m-0 mt-1 text-sm font-extrabold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
                {formatINRFromPaise(metrics.annualMaxPaise)}
              </p>
            </div>
          </div>
          <p className="m-0 mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            *Illustrative maximums conditional on genuine funded sponsored campaign availability, user eligibility, and successful verified completion. Not guaranteed income, assured returns, or a promise from paying a membership fee.
          </p>
        </section>
      ) : null}

      {/* Verified reward tracking section (actual ledger only — zero guaranteed figures) */}
      <section className="rmc-surface mt-4 rounded-2xl p-4">
        <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          Verified rewards (actual ledger)
        </h3>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">Daily</p>
            <p className="m-0 mt-1 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              ₹0
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">Monthly</p>
            <p className="m-0 mt-1 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              ₹0
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="m-0 text-[11px] text-[var(--text-muted)]">Annual</p>
            <p className="m-0 mt-1 text-sm font-bold text-[#FFD447] [html[data-theme=light]_&]:text-amber-700">
              ₹0
            </p>
          </div>
        </div>
        <p className="m-0 mt-2.5 text-xs text-[var(--text-secondary)]">
          Eligible videos/day and reward per video display here when funded sponsor campaigns are assigned to this tier. No fixed or guaranteed income is promised.
        </p>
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
          <h4 className="m-0 mt-4 text-xs font-bold text-[var(--text-primary)]">
            Membership benefits
          </h4>
          <ul className="mt-2 space-y-1.5 p-0">
            {plan.privileges.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
              >
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFD447]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rmc-surface rounded-2xl p-4">
          <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Campaign eligibility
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
          <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
            Eligibility: <strong>{plan.eligibilityNotes}</strong>
          </p>
        </section>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-muted)]"
        >
          <Lock className="h-4 w-4" />
          Add Level (Coming soon)
        </button>
        <button
          type="button"
          disabled
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-muted)]"
        >
          <Lock className="h-4 w-4" />
          Upgrade Level (Coming soon)
        </button>
      </div>

      <div className="mt-3 text-center">
        <Link
          href="/legal/membership-terms"
          className="text-xs font-semibold text-[#00D5E8]"
        >
          Read membership terms
        </Link>
      </div>
    </AppShell>
  );
}
