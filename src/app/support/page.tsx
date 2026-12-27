"use client";

import React, { useState } from "react";
import { Mail } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  EmptyStateCard,
  PageTitleBar,
  RmcImage,
  StatusPill,
} from "@/components/shared/UiPrimitives";
import { BRAND_ASSETS } from "@/config/assets";
import { SITE } from "@/config/site";
import { SUPPORT_FAQS } from "@/lib/demo/data";
import { formatDateTimeIN } from "@/lib/utils";
import type { SupportTicketItem } from "@/types/domain";

export default function SupportPage() {
  const { profile, tickets, addTicketLocal } = useApp();
  const [contactEmail, setContactEmail] = useState(
    profile.email.includes("@") ? profile.email : ""
  );
  const [category, setCategory] =
    useState<SupportTicketItem["category"]>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactEmail, category, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit ticket.");
        return;
      }

      addTicketLocal({
        id: data.ticketNo,
        ticketNo: data.ticketNo,
        category,
        subject,
        status: "open",
        priority: "normal",
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: `msg-${Date.now()}`,
            senderRole: "member",
            body: message,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      setSubject("");
      setMessage("");
      setFeedback(
        data.note || `Ticket ${data.ticketNo} created. We will reply by email.`
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell hideSupport>
      <PageTitleBar title="Customer Support" backHref="/home" />

      <div className="rmc-surface-elevated mb-4 flex items-center gap-3 rounded-3xl p-4">
        <RmcImage
          src={BRAND_ASSETS.customerSupport}
          alt="Customer Support"
          className="h-14 w-14 shrink-0 rounded-full"
        />
        <div className="min-w-0">
          <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
            Real Movie Company Help Desk
          </h2>
          <a
            href={`mailto:${SITE.supportEmail}`}
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D5E8]"
          >
            <Mail className="h-3.5 w-3.5" />
            {SITE.supportEmail}
          </a>
        </div>
      </div>

      {/* Support form */}
      <form onSubmit={handleSubmit} className="rmc-surface mb-5 space-y-3 rounded-3xl p-4">
        <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
          Open a ticket
        </h2>
        <input
          type="email"
          required
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="Your email address"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as SupportTicketItem["category"])}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
        >
          <option value="general">General</option>
          <option value="account">Account & Login</option>
          <option value="watch_reward">Watch & Rewards</option>
          <option value="membership">Membership</option>
          <option value="payment">Payments</option>
          <option value="withdrawal">Withdrawals</option>
          <option value="kyc">KYC</option>
          <option value="legal">Legal / Policy</option>
        </select>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Short subject"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        <textarea
          rows={3}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your question or issue"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#00D5E8] focus:outline-none"
        />
        {error ? <p className="m-0 text-xs text-pink-400">{error}</p> : null}
        {feedback ? <p className="m-0 text-xs text-emerald-400">{feedback}</p> : null}
        <button
          type="submit"
          disabled={submitting}
          className="rmc-gradient-btn w-full rounded-xl py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          {submitting ? "Sending..." : "Submit Ticket"}
        </button>
      </form>

      {/* Ticket history */}
      <section className="mb-5">
        <h2 className="m-0 mb-2 text-sm font-bold text-[var(--text-primary)]">
          Ticket history
        </h2>
        {tickets.length === 0 ? (
          <EmptyStateCard title="No support tickets submitted yet." />
        ) : (
          <div className="space-y-2.5">
            {tickets.map((t) => (
              <div key={t.id} className="rmc-surface rounded-2xl p-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="m-0 font-bold text-[var(--text-primary)]">
                      {t.subject}
                    </p>
                    <p className="m-0 text-[var(--text-muted)]">
                      {t.ticketNo} • {formatDateTimeIN(t.createdAt)}
                    </p>
                  </div>
                  <StatusPill label={t.status} tone="cyan" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FAQs */}
      <section>
        <h2 className="m-0 mb-2 text-sm font-bold text-[var(--text-primary)]">
          Common questions
        </h2>
        <div className="space-y-2">
          {SUPPORT_FAQS.map((faq) => (
            <details key={faq.q} className="rmc-surface rounded-2xl p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
                {faq.q}
              </summary>
              <p className="m-0 mt-2 leading-relaxed text-[var(--text-secondary)]">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
