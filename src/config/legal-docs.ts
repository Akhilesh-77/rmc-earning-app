export interface LegalDocumentDefinition {
  slug: string;
  title: string;
  version: string;
  effectiveDate: string;
  isRequiredForSignup: boolean;
  isDraft: boolean;
  summary: string;
  sections: { heading: string; body: string }[];
}

export const LEGAL_DOCUMENTS: LegalDocumentDefinition[] = [
  {
    slug: "user-agreement",
    title: "User Agreement",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: true,
    isDraft: true,
    summary:
      "Draft agreement between you and Real Movie Company. Covers account rules, honest usage, funded campaign rewards, and draft review status.",
    sections: [
      {
        heading: "1. Draft status",
        body: "This document is a draft prepared for legal review. Registered entity details, CIN, GSTIN, and registered office address will be inserted by Real Movie Company before live launch.",
      },
      {
        heading: "2. Account eligibility",
        body: "You must be at least 18 years old, provide accurate contact details, and maintain only one primary RMC account. Account sharing, automated bots, and fake completions are not allowed.",
      },
      {
        heading: "3. Campaign rewards",
        body: "Rewards are paid only for genuine completions of funded sponsor campaigns, verified on our server. RMC does not promise fixed daily income or guaranteed returns.",
      },
      {
        heading: "4. Contact",
        body: "Questions about this draft can be sent to support.rmc26@gmail.com.",
      },
    ],
  },
  {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: true,
    isDraft: true,
    summary:
      "Rules for using the RMC Earning App, watching partner videos, accessing member features, and handling disputes.",
    sections: [
      {
        heading: "1. Use of the platform",
        body: "RMC connects brands and users through short sponsored video clips and member services. All videos remain the property of RMC or its licensors.",
      },
      {
        heading: "2. Suspension and review",
        body: "Accounts involved in duplicate reward claims, manipulated playback, or abusive behaviour may be paused while reviewed. Reasons for suspension are recorded in our audit log.",
      },
      {
        heading: "3. Changes to terms",
        body: "Material updates will be published with a new version number and effective date. Users will be asked to review and accept updated terms before continuing.",
      },
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: true,
    isDraft: true,
    summary:
      "Explains what data RMC collects, how Firebase Auth and Supabase protect it, and how to request data export or account deletion.",
    sections: [
      {
        heading: "1. Data we collect",
        body: "We collect only the details needed to run your account: email address, name, login history, device language/theme, optional bank masking/payout tokens, KYC verification status, and legal acceptance records.",
      },
      {
        heading: "2. How we protect data",
        body: "Authentication runs on Firebase Auth. Records live in Supabase PostgreSQL protected by Row Level Security. Bank account numbers are masked and private keys remain server-side.",
      },
      {
        heading: "3. Your rights",
        body: "You can request a copy of your account data or ask for account deletion from Security & Privacy, or email support.rmc26@gmail.com. Financial ledger records required by law may be retained in restricted archives.",
      },
    ],
  },
  {
    slug: "membership-terms",
    title: "Membership Terms",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "All 14 membership plans (L1–L14) are currently draft proposals and are not deposits or investment products.",
    sections: [
      {
        heading: "1. Draft pricing",
        body: "Prices listed for L1 Starter through L14 RMC Legend are proposed figures only. Live sales stay disabled until legal, tax, and payment reviews are complete.",
      },
      {
        heading: "2. Service-based tiers",
        body: "Differences between plans relate to platform services, campaign categories, reporting tools, event eligibility, and support response targets—not guaranteed income.",
      },
      {
        heading: "3. Renewal",
        body: "When enabled, memberships will use optional renewal with no hidden auto-debit.",
      },
    ],
  },
  {
    slug: "payments-and-refund-policy",
    title: "Payments and Refund Policy",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "How payments are processed via authorised providers, how sandbox mode works, and how refunds are reviewed.",
    sections: [
      {
        heading: "1. Sandbox mode",
        body: "Live payment collection is currently disabled. Any payment screen in this preview runs strictly in sandbox/mock mode.",
      },
      {
        heading: "2. Server confirmation",
        body: "No payment is treated as successful until verified server-side via the authorised payment provider webhook or confirmation API.",
      },
      {
        heading: "3. Refunds and corrections",
        body: "Duplicate or failed debits will be reconciled against provider records. Ledger adjustments are always recorded as separate auditable entries.",
      },
    ],
  },
  {
    slug: "reward-and-campaign-policy",
    title: "Reward and Campaign Policy",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "Conditions for earning verified rewards from funded sponsor video campaigns.",
    sections: [
      {
        heading: "1. Funded campaigns only",
        body: "A campaign must have a verified funding record and remaining budget before any reward can be credited.",
      },
      {
        heading: "2. Completion checks",
        body: "Rewards are credited only after our backend checks completion rules, watch duration, user limits, and idempotency keys.",
      },
      {
        heading: "3. Dynamic values",
        body: "Reward amounts come directly from the active campaign record. Past rewards do not guarantee future campaign availability.",
      },
    ],
  },
  {
    slug: "withdrawal-policy",
    title: "Withdrawal Policy",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "Withdrawals apply only to verified campaign reward balances sent to a verified bank account.",
    sections: [
      {
        heading: "1. Eligible balance",
        body: "Only the Verified Campaign Rewards bucket may be withdrawn. Promotional coins, pending rewards, and disabled purchased coins cannot be withdrawn.",
      },
      {
        heading: "2. Bank and KYC checks",
        body: "Members must have a verified primary bank account and required KYC status before a withdrawal request is approved.",
      },
      {
        heading: "3. Review and limits",
        body: "Minimum and maximum withdrawal limits, applicable TDS/tax deductions, and payout timelines will be finalised before live payouts launch.",
      },
    ],
  },
  {
    slug: "referral-policy",
    title: "Referral Policy",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "Simple single-level referral rules backed only by approved marketing budgets.",
    sections: [
      {
        heading: "1. No multi-level commissions",
        body: "RMC does not operate multi-level marketing. Referral rewards are never funded from another user's membership payment or deposit.",
      },
      {
        heading: "2. Approved campaigns only",
        body: "Sharing a link does not guarantee a payout. Promotional referral rewards apply only when an active, funded referral campaign is live.",
      },
    ],
  },
  {
    slug: "risk-disclosures",
    title: "Risk Disclosures",
    version: "0.1-draft",
    effectiveDate: "2026-12-28",
    isRequiredForSignup: false,
    isDraft: true,
    summary:
      "Clear statement that RMC is not a bank, deposit scheme, or guaranteed-return investment platform.",
    sections: [
      {
        heading: "1. Not an investment product",
        body: "RMC memberships and brand campaigns do not constitute deposits, securities, or guaranteed income plans.",
      },
      {
        heading: "2. Availability varies",
        body: "Campaign volumes and reward amounts depend entirely on third-party sponsor demand and funded budgets.",
      },
      {
        heading: "3. Coin conversion notice",
        body: "The proposed 1 INR = 1 RMC Coin conversion stays disabled pending formal legal and regulatory review in India.",
      },
    ],
  },
];

export function getLegalDocument(slug: string): LegalDocumentDefinition | undefined {
  return LEGAL_DOCUMENTS.find((doc) => doc.slug === slug);
}

export function legalDocumentContentText(doc: LegalDocumentDefinition): string {
  return [
    `${doc.title} (Version ${doc.version}, Effective ${doc.effectiveDate})`,
    doc.isDraft ? "STATUS: DRAFT PENDING LEGAL REVIEW" : "STATUS: PUBLISHED",
    "",
    doc.summary,
    "",
    ...doc.sections.flatMap((s) => [s.heading, s.body, ""]),
  ].join("\n");
}
