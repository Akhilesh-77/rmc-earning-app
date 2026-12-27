import Link from "next/link";
import { Mail } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageTitleBar, RmcImage, StatusPill } from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { LEGAL_DOCUMENTS } from "@/config/legal-docs";
import { SITE } from "@/config/site";

export default function AboutPage() {
  return (
    <AppShell>
      <PageTitleBar title="About Company" backHref="/account" />

      <section className="rmc-surface-elevated flex flex-col items-center rounded-3xl p-6 text-center">
        <RmcImage
          src={BRAND_ASSETS.logoMain}
          alt="RMC — Real Movie Company"
          className="mb-3 h-14 max-w-[200px]"
        />
        <StatusPill label={SITE.tagline} tone="gold" />
        <h2 className="m-0 mt-3 text-lg font-bold text-[var(--text-primary)]">
          {SITE.companyName}
        </h2>
        <p className="m-0 mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
          {SITE.mission}
        </p>

        <a
          href={`mailto:${SITE.supportEmail}`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[#00D5E8]"
        >
          <Mail className="h-3.5 w-3.5" />
          {SITE.supportEmail}
        </a>

        <p className="m-0 mt-4 text-[11px] text-[var(--text-muted)]">
          Official corporate registration details, GSTIN, and registered office address will be published here once finalised.
        </p>
      </section>

      <section className="rmc-surface mt-4 rounded-3xl p-4">
        <h2 className="m-0 mb-2.5 text-sm font-bold text-[var(--text-primary)]">
          Policies & disclosures (drafts)
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {LEGAL_DOCUMENTS.map((doc) => (
            <Link
              key={doc.slug}
              href={`/legal/${doc.slug}`}
              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-accent)]"
            >
              <span>{doc.title}</span>
              <StatusPill label="Draft" tone="gold" />
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
