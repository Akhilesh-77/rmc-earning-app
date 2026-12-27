import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import {
  getLegalDocument,
  LEGAL_DOCUMENTS,
} from "@/config/legal-docs";

export function generateStaticParams() {
  return LEGAL_DOCUMENTS.map((doc) => ({ slug: doc.slug }));
}

export default async function LegalDocumentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getLegalDocument(slug);
  if (!doc) notFound();

  return (
    <AppShell>
      <PageTitleBar title={doc.title} backHref="/legal" />

      <PreviewNotice text="DRAFT — Pending legal review by Real Movie Company counsel. Not legally approved yet." />

      <article className="rmc-surface space-y-4 rounded-3xl p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <StatusPill label={`Version ${doc.version}`} tone="gold" />
          <StatusPill label={`Effective: ${doc.effectiveDate}`} tone="cyan" />
          {doc.isRequiredForSignup ? (
            <StatusPill label="Required for signup" tone="pink" />
          ) : null}
        </div>

        <p className="m-0 text-sm font-medium leading-relaxed text-[var(--text-primary)]">
          {doc.summary}
        </p>

        <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
          {doc.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                {sec.heading}
              </h2>
              <p className="m-0 mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </AppShell>
  );
}
