import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageTitleBar, PreviewNotice, StatusPill } from "@/components/shared/UiPrimitives";
import { LEGAL_DOCUMENTS } from "@/config/legal-docs";

export default function LegalIndexPage() {
  return (
    <AppShell>
      <PageTitleBar title="Legal & Policies" backHref="/account" />
      <PreviewNotice text="All policy documents below are drafts prepared for legal review. They are not final legally approved agreements." />

      <div className="space-y-2.5">
        {LEGAL_DOCUMENTS.map((doc) => (
          <Link
            key={doc.slug}
            href={`/legal/${doc.slug}`}
            className="rmc-surface flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-[var(--border-accent)]"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                  {doc.title}
                </h2>
                <StatusPill label={`v${doc.version}`} tone="gold" />
              </div>
              <p className="m-0 mt-1 text-xs text-[var(--text-secondary)]">
                {doc.summary}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
