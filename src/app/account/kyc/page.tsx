"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  PageTitleBar,
  PreviewNotice,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { kycSubmissionSchema } from "@/lib/validation/schemas";

export default function KycPage() {
  const { profile } = useApp();
  const [docType, setDocType] = useState<"pan" | "aadhaar_masked" | "passport" | "voter_id">("pan");
  const [maskedRef, setMaskedRef] = useState("");
  const [notes, setNotes] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    const parsed = kycSubmissionSchema.safeParse({
      documentType: docType,
      maskedDocumentRef: maskedRef,
      submissionNotes: notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check your inputs.");
      return;
    }
    setStatusMessage(
      "KYC submission validated. Document upload storage opens once compliance review is active."
    );
  };

  return (
    <AppShell>
      <PageTitleBar title="KYC Verification" backHref="/account" />

      <PreviewNotice text="RMC collects only the minimum information required for payout verification. Full document uploads are Temporarily Unavailable." />

      <div className="rmc-surface mb-4 flex items-center justify-between rounded-2xl p-4 text-xs">
        <span className="font-semibold text-[var(--text-secondary)]">
          Current KYC status
        </span>
        <StatusPill
          label={profile.kycStatus.replace("_", " ")}
          tone={profile.kycStatus === "verified" ? "green" : "gold"}
        />
      </div>

      <form onSubmit={handleSubmit} className="rmc-surface space-y-3 rounded-3xl p-4">
        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Document type
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as typeof docType)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
          >
            <option value="pan">PAN Card</option>
            <option value="aadhaar_masked">Masked Aadhaar</option>
            <option value="passport">Passport</option>
            <option value="voter_id">Voter ID</option>
          </select>
        </label>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Last 4 characters / masked reference
          <input
            type="text"
            value={maskedRef}
            onChange={(e) => setMaskedRef(e.target.value)}
            placeholder="e.g. XXXX1234"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Notes (optional)
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
          />
        </label>

        {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
        {statusMessage ? (
          <p className="m-0 text-xs text-emerald-400">{statusMessage}</p>
        ) : null}

        <button
          type="submit"
          className="rmc-gradient-btn w-full rounded-xl py-2.5 text-xs font-semibold"
        >
          Submit Reference
        </button>
      </form>
    </AppShell>
  );
}
