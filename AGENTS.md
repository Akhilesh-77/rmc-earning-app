# RMC — Real Movie Company Engineering Rules

Persistent rules for all contributors and coding agents working on the RMC Earning App.

## 1. Identity & Branding
- Company: Real Movie Company
- Brand: RMC
- App: RMC Earning App
- Tagline: `WATCH • EARN • ENJOY`
- Mission: `Connect brands & users with real earning opportunities.`
- Support email: `support.rmc26@gmail.com`
- Never use RPC / Recorded Picture Company branding, wording, or assets.
- Do not fabricate company registration numbers, licences, physical addresses, testimonials, member activity, or legal approvals.

## 2. Copy & Tone
- Use simple, natural, everyday English suited for an Indian mobile app.
- Keep headings short and buttons to 2–3 words where possible.
- Avoid generic AI-style marketing phrases ("Unlock endless possibilities", "Welcome to your amazing journey", "Experience the power of").
- Be precise on financial, membership, and legal screens.
- Clearly label any demo/sandbox data as demo data.

## 3. Asset Management
- All ImageKit URLs live strictly in `src/config/assets.ts`.
- Components must reference named keys from `ASSETS`, never hardcoded ImageKit URLs.
- Never alter supplied URL paths (including `Membership%20%20profile%20page%20icon.png`).
- Use `object-contain` for logos and icon artwork; never distort proportions or add black boxes behind light-background icons in light mode.
- Overlay dynamic reward amounts via HTML text on the Watch earning badge rather than baking numbers into artwork.
- Sample portraits (`user 1.png`–`user 8.png`) are decorative placeholders only, never verified members or proof of earnings.

## 4. Architecture & Data Boundaries
- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS.
- Auth: Firebase Authentication (Google sign-in + server-backed Email OTP). No SMS OTP. No Firestore or Realtime Database.
- Database: Supabase PostgreSQL with Firebase configured as a third-party auth provider.
- Firebase UIDs are strings: always store them in `TEXT` columns, never `UUID`.
- RLS policies identify users with `auth.jwt()->>'sub'`.
- Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_ADMIN_*`, `IMAGEKIT_PRIVATE_KEY`, `EMAIL_PROVIDER_API_KEY`, `PAYMENT_PROVIDER_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`) must never be imported into client components or prefixed with `NEXT_PUBLIC_`.

## 5. Financial Integrity & Legal Guardrails
- Store all INR amounts in integer **paise** (`bigint` / integer) to avoid floating-point errors. Format for display using `Intl.NumberFormat('en-IN')`.
- Keep wallet balances strictly separated:
  - Purchased RMC Coins (disabled by default until approved)
  - Promotional / bonus coins (non-withdrawable)
  - Verified campaign rewards (withdrawable subject to terms)
  - Pending campaign rewards
  - Refunds and adjustments
- Never merge those buckets into one withdrawable balance.
- Never compute guaranteed earnings as a multiple of membership price or deposit.
- Never credit rewards from client-side calls alone. Rewards require server-side verification, idempotency key checks, and available campaign budget ledger balance.
- All financial ledger tables (`reward_ledger`, `wallet_ledger`, `campaign_budget_ledger`, `payment_transactions`) are immutable / append-only. Corrections use reversal/adjustment entries with audit logs.
- Membership plans L1–L14 remain `draft` (not purchasable live) until legal, service, and payment approvals are completed and an admin enables them.
- The 1 INR = 1 RMC Coin conversion stays disabled (`enabled: false`) until approved.
- Production payments stay disabled (`PAYMENT_PROVIDER=sandbox`) until configured and approved.
- Legal policies are clearly marked as drafts pending legal review.
- Record legal acceptance with explicit unchecked checkboxes, document version, SHA-256 hash, and timestamp.

## 6. Security & PWA
- Validate all API inputs with Zod.
- Require server-side auth verification and RBAC checks on every protected route and `/admin` endpoint.
- Log all sensitive admin and financial actions in `audit_logs`.
- Mask bank account numbers in all UI, logs, and API responses.
- Never cache wallet balances, payment statuses, KYC records, or account-sensitive API responses in the Service Worker cache.
- Refresh user-specific data from the server on reconnect.

## 7. Design & Accessibility
- Support both dark mode (default on first visit) and light mode, persisted per user.
- Balance RMC palette: Deep Navy `#171B27`, cinematic purple, electric blue `#168BFF`, electric cyan `#00D5E8`, magenta/pink accents, with Royal Gold `#FFD447` and Warm Amber `#F6AA36` as accents (do not turn every surface gold).
- Keep bottom navigation fixed to exactly 5 tabs: Home, Watch, Level, Earnings, Account.
- Keep floating customer support above bottom navigation with safe-area inset padding.
- Respect `prefers-reduced-motion` and keyboard navigation.

## 8. Testing & Verification
- Before finishing any change, run typecheck (`npm run typecheck`), lint (`npm run lint`), tests (`npm test`), and production build (`npm run build`).
- Never silently swallow errors or expose internal stack traces/secrets in HTTP responses.
