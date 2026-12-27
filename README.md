# RMC — Real Movie Company Earning App

Responsive Progressive Web Application (PWA) built with **Next.js App Router**, **TypeScript**, **React**, **Tailwind CSS**, **Firebase Authentication**, **Supabase PostgreSQL**, and **ImageKit**.

- **Company:** Real Movie Company
- **Brand:** RMC
- **Tagline:** WATCH • EARN • ENJOY
- **Mission:** Connect brands & users with real earning opportunities.
- **Support:** `support.rmc26@gmail.com`

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your local credentials when ready.
3. Run development server:
   ```bash
   npm run dev
   ```
4. Verify checks:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

## Architecture

- **Frontend:** Next.js App Router (`src/app`), React, Tailwind CSS v4, dark mode default + persistent light mode toggle.
- **Assets:** Single registry at `src/config/assets.ts` referencing exact ImageKit URLs.
- **Auth:** Firebase Auth (Google Sign-In + server-backed Email OTP). No SMS OTP, no Firestore, no Realtime Database.
- **Database:** Supabase PostgreSQL with migrations in `supabase/migrations/`:
  - `0001_initial_schema.sql` — 38 relational tables, `TEXT` Firebase UIDs, integer paise (`BIGINT`), immutable ledger triggers.
  - `0002_rls_and_functions.sql` — RLS policies using `auth.jwt()->>'sub'` and atomic `credit_verified_campaign_reward` RPC.
  - `supabase/seed.sql` — 14 draft membership plans (`L1`–`L14`) and draft announcements.
- **Media:** Public ImageKit brand/icon URLs + server-side HMAC signer at `src/lib/imagekit/signer.ts` for private video streams.
- **Payments:** Sandbox boundary at `src/lib/payments/adapter.ts`. Live collection stays disabled until provider onboarding and legal sign-off.
- **PWA:** `public/manifest.webmanifest`, `public/sw.js` (never caches wallet balances, payments, KYC, or `/api/` responses), and `public/offline.html`.

## Connecting Firebase + Supabase

1. **Firebase Console:**
   - Enable **Google** sign-in provider.
   - Generate a service account key for server-side ID-token verification (`FIREBASE_ADMIN_*`).
2. **Supabase Dashboard:**
   - Run `supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_functions.sql`, and optionally `supabase/seed.sql`.
   - Under **Authentication → Providers → Third-party Auth**, enable **Firebase** and configure your Firebase Project ID so Supabase verifies Firebase ID tokens and populates `auth.jwt()->>'sub'`.
3. **Email OTP:**
   - Set `OTP_HASH_SECRET` to a random 32+ byte secret.
   - Set `EMAIL_PROVIDER=resend`, `EMAIL_PROVIDER_API_KEY`, and `EMAIL_FROM_ADDRESS`. In local development, `EMAIL_PROVIDER=console` logs OTPs only on the server console.
4. **Admin Access:**
   - Set `ADMIN_EMAIL_ALLOWLIST` in server environment variables and insert staff records in `public.admin_users` with the least required role (`super_admin`, `finance_admin`, `campaign_admin`, `support_agent`, `compliance_reviewer`).

## Activation Gates Before Live Launch

These remain intentionally **disabled by default** until legal, tax, and operational sign-off:
- `NEXT_PUBLIC_ENABLE_LIVE_MEMBERSHIP_SALES=false` — L1–L14 remain `draft`.
- `NEXT_PUBLIC_ENABLE_COIN_CONVERSION=false` — ₹1 = 1 RMC Coin stays disabled.
- `NEXT_PUBLIC_ENABLE_LIVE_PAYMENTS=false` and `PAYMENT_PROVIDER=sandbox`.
- All 9 documents in `src/config/legal-docs.ts` are marked `0.1-draft` pending counsel review and insertion of registered corporate details.

## Deployment (GitHub + Vercel)

1. Push repository to GitHub (confirm `.env.local` is gitignored).
2. Import into Vercel and add all variables from `.env.example` in Vercel Project Settings (keep private keys unprefixed).
3. Configure scheduled automated backups in Supabase and test point-in-time recovery before accepting live member data.
