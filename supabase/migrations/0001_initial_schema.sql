-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0001: Initial Relational Schema (PostgreSQL / Supabase)
--
-- Notes:
-- - Firebase Authentication is the identity provider. Firebase UIDs are strings,
--   so all user ID columns use TEXT (never UUID).
-- - All INR financial amounts are stored in integer PAISE (BIGINT).
-- - Financial ledgers are append-only / immutable. Corrections use reversal entries.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper: updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- Helper: immutable ledger guard
CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is immutable. Insert a reversal/adjustment entry instead.', TG_TABLE_NAME;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Identity, Profiles, Preferences & Sessions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id TEXT PRIMARY KEY, -- Firebase UID
  member_code TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  full_name TEXT NOT NULL DEFAULT '',
  phone_optional TEXT,
  avatar_url TEXT,
  account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'restricted', 'suspended', 'deletion_requested')),
  kyc_status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (kyc_status IN ('not_started', 'pending', 'verified', 'rejected')),
  suspension_reason TEXT,
  onboarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.auth_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'email_otp', 'firebase_email_link')),
  provider_subject TEXT NOT NULL,
  email TEXT,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (provider, provider_subject)
);

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id TEXT PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'ta', 'te', 'mr')),
  notify_campaigns BOOLEAN NOT NULL DEFAULT true,
  notify_rewards BOOLEAN NOT NULL DEFAULT true,
  notify_announcements BOOLEAN NOT NULL DEFAULT true,
  notify_security BOOLEAN NOT NULL DEFAULT true,
  public_activity_consent BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  session_label TEXT NOT NULL DEFAULT 'Web Browser',
  user_agent TEXT,
  ip_prefix TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Server-only Email OTP records (hashes only, never plaintext OTPs)
CREATE TABLE IF NOT EXISTS public.email_otp_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 10),
  max_attempts INTEGER NOT NULL DEFAULT 5,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  request_ip_prefix TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_email_otp_email_created ON public.email_otp_records (email, created_at DESC);

-- -----------------------------------------------------------------------------
-- 2. Admin RBAC & Audit Logging
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id TEXT PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'finance_admin', 'campaign_admin', 'support_agent', 'compliance_reviewer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  granted_by TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_prefix TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. Membership Plans, Purchases, Active Memberships & History
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id TEXT PRIMARY KEY, -- L1 .. L14
  level_number INTEGER UNIQUE NOT NULL CHECK (level_number BETWEEN 1 AND 14),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  proposed_price_paise BIGINT NOT NULL CHECK (proposed_price_paise >= 0),
  duration_days INTEGER NOT NULL DEFAULT 365 CHECK (duration_days > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'disabled')),
  short_description TEXT NOT NULL DEFAULT '',
  services_included JSONB NOT NULL DEFAULT '[]'::jsonb,
  privileges JSONB NOT NULL DEFAULT '[]'::jsonb,
  campaign_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  support_tier TEXT NOT NULL DEFAULT 'Standard',
  max_concurrent_campaigns INTEGER NOT NULL DEFAULT 2 CHECK (max_concurrent_campaigns > 0),
  renewal_rule TEXT NOT NULL DEFAULT 'Optional annual renewal. No auto-debit.',
  eligibility_notes TEXT NOT NULL DEFAULT '',
  badge_url TEXT NOT NULL,
  accent_hex TEXT NOT NULL DEFAULT '#FFD447',
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.membership_plans(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'expired', 'upgraded', 'cancelled')),
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  upgraded_from_membership_id UUID REFERENCES public.memberships(id),
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_memberships_user_status ON public.memberships (user_id, status);

CREATE TABLE IF NOT EXISTS public.membership_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  membership_id UUID REFERENCES public.memberships(id),
  plan_id TEXT NOT NULL REFERENCES public.membership_plans(id),
  purchase_type TEXT NOT NULL CHECK (purchase_type IN ('new', 'add_level', 'upgrade', 'renewal')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded', 'sandbox_confirmed')),
  payment_intent_id UUID,
  idempotency_key TEXT UNIQUE NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.membership_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  membership_id UUID REFERENCES public.memberships(id) ON DELETE SET NULL,
  plan_id TEXT NOT NULL REFERENCES public.membership_plans(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('created', 'activated', 'upgraded', 'renewed', 'expired', 'cancelled')),
  notes TEXT,
  actor_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_membership_history_user ON public.membership_history (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Campaigns, Assets, Eligibility, Tasks & Funded Budget Ledger
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  sponsor_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'ended', 'archived')),
  reward_per_completion_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_per_completion_paise >= 0),
  total_budget_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_budget_paise >= 0),
  spent_budget_paise BIGINT NOT NULL DEFAULT 0 CHECK (spent_budget_paise >= 0 AND spent_budget_paise <= total_budget_paise),
  max_rewards_per_user INTEGER NOT NULL DEFAULT 1 CHECK (max_rewards_per_user > 0),
  completion_requirements TEXT NOT NULL DEFAULT 'Watch the full clip without skipping.',
  terms_text TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_funded BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_campaigns_status_dates ON public.campaigns (status, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS public.campaign_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('video', 'poster', 'caption', 'banner')),
  media_url TEXT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT false,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds > 0),
  captions_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.campaign_eligibility (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  plan_id TEXT REFERENCES public.membership_plans(id), -- NULL means open to all members
  requires_kyc BOOLEAN NOT NULL DEFAULT false,
  requires_verified_email BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (campaign_id, plan_id)
);

CREATE TABLE IF NOT EXISTS public.campaign_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  task_type TEXT NOT NULL CHECK (task_type IN ('watch_video', 'daily_watch', 'brand_feedback')),
  title TEXT NOT NULL,
  min_watch_seconds INTEGER NOT NULL DEFAULT 15 CHECK (min_watch_seconds >= 0),
  reward_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_paise >= 0),
  is_daily_task BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.campaign_budget_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('funding_credit', 'reward_debit', 'adjustment_credit', 'adjustment_debit', 'refund_debit')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  reference_id TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.task_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.campaign_tasks(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_heartbeat_at TIMESTAMPTZ,
  watched_seconds INTEGER NOT NULL DEFAULT 0 CHECK (watched_seconds >= 0),
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.task_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE RESTRICT,
  task_id UUID NOT NULL REFERENCES public.campaign_tasks(id) ON DELETE RESTRICT,
  task_session_id UUID REFERENCES public.task_sessions(id),
  idempotency_key TEXT UNIQUE NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  rejection_reason TEXT,
  reward_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_paise >= 0),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_task_completions_user_date ON public.task_completions (user_id, created_at DESC);

-- Watch engagement tables
CREATE TABLE IF NOT EXISTS public.video_likes (
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, campaign_id)
);

CREATE TABLE IF NOT EXISTS public.saved_videos (
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, campaign_id)
);

-- -----------------------------------------------------------------------------
-- 5. Segregated Wallet Accounts & Immutable Reward/Wallet Ledgers
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallet_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  bucket TEXT NOT NULL CHECK (bucket IN (
    'verified_rewards',
    'pending_rewards',
    'purchased_coins',
    'promo_coins',
    'refunds_adjustments'
  )),
  balance_paise BIGINT NOT NULL DEFAULT 0 CHECK (balance_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  is_withdrawable BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, bucket),
  CONSTRAINT withdrawable_bucket_guard CHECK (
    (bucket = 'verified_rewards' AND is_withdrawable = true) OR
    (bucket <> 'verified_rewards' AND is_withdrawable = false)
  )
);

CREATE TABLE IF NOT EXISTS public.reward_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE RESTRICT,
  task_completion_id UUID REFERENCES public.task_completions(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('campaign_reward', 'referral_promo', 'reversal', 'adjustment')),
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  status TEXT NOT NULL DEFAULT 'verified' CHECK (status IN ('pending', 'verified', 'reversed')),
  description TEXT NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_reward_ledger_user_created ON public.reward_ledger (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.wallet_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  wallet_account_id UUID NOT NULL REFERENCES public.wallet_accounts(id) ON DELETE RESTRICT,
  bucket TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  entry_type TEXT NOT NULL CHECK (entry_type IN (
    'reward_credit',
    'reward_pending_hold',
    'reward_pending_release',
    'withdrawal_hold',
    'withdrawal_settled',
    'withdrawal_reversal',
    'coin_purchase',
    'promo_credit',
    'refund',
    'adjustment'
  )),
  related_entity_type TEXT,
  related_entity_id TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_user_created ON public.wallet_ledger (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 6. Payments, Bank Accounts, KYC & Withdrawals
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  purpose TEXT NOT NULL CHECK (purpose IN ('membership', 'coin_purchase')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL DEFAULT 'sandbox',
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'processing', 'succeeded', 'failed', 'cancelled', 'expired')),
  idempotency_key TEXT UNIQUE NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  payment_intent_id UUID REFERENCES public.payment_intents(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL,
  provider_payment_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed', 'refunded', 'disputed')),
  receipt_url TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  account_holder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  ifsc_code TEXT NOT NULL,
  masked_account_number TEXT NOT NULL, -- e.g. XXXX XXXX 4821
  payout_token TEXT, -- tokenized reference from payout provider (no plaintext account no stored)
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  rejection_reason TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.kyc_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'pending', 'verified', 'rejected')),
  document_type TEXT CHECK (document_type IN ('pan', 'aadhaar_masked', 'passport', 'voter_id')),
  masked_document_ref TEXT,
  submission_notes TEXT,
  review_notes TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  bank_account_id UUID NOT NULL REFERENCES public.bank_accounts(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  source_bucket TEXT NOT NULL DEFAULT 'verified_rewards' CHECK (source_bucket = 'verified_rewards'),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'under_review', 'processing', 'succeeded', 'failed', 'rejected', 'cancelled')),
  provider_payout_id TEXT,
  review_note TEXT,
  reviewed_by TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user ON public.withdrawal_requests (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. Referrals (non-MLM, budget-backed marketing campaigns only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.referral_codes (
  user_id TEXT PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.referral_attributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  referred_user_id TEXT UNIQUE NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'attributed' CHECK (status IN ('attributed', 'verified', 'disqualified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT no_self_referral CHECK (referrer_user_id <> referred_user_id)
);

CREATE TABLE IF NOT EXISTS public.referral_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attribution_id UUID NOT NULL REFERENCES public.referral_attributions(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('signup', 'email_verified', 'promo_campaign_reward')),
  reward_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_paise >= 0),
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'approved', 'rejected')),
  campaign_id UUID REFERENCES public.campaigns(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 8. Announcements, Notifications & Customer Support
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
  icon_url TEXT,
  requires_acknowledgement BOOLEAN NOT NULL DEFAULT false,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.announcement_reads (
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  acknowledged_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, announcement_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('reward', 'campaign', 'membership', 'security', 'announcement', 'support', 'payment')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_href TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_no TEXT UNIQUE NOT NULL,
  user_id TEXT REFERENCES public.profiles(user_id) ON DELETE SET NULL,
  contact_email TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('general', 'account', 'watch_reward', 'membership', 'payment', 'withdrawal', 'kyc', 'legal')),
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_user', 'resolved', 'closed', 'escalated')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_user_id TEXT,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('member', 'staff', 'system')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 9. Legal Documents & Versioned Consent Acceptances
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.legal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  effective_date DATE NOT NULL,
  summary TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  is_required_for_signup BOOLEAN NOT NULL DEFAULT false,
  is_draft BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  published_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (slug, version)
);

CREATE TABLE IF NOT EXISTS public.legal_acceptances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT,
  document_id UUID NOT NULL REFERENCES public.legal_documents(id) ON DELETE RESTRICT,
  document_slug TEXT NOT NULL,
  document_version TEXT NOT NULL,
  document_sha256 TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ip_prefix TEXT,
  user_agent TEXT,
  UNIQUE (user_id, document_id)
);

-- -----------------------------------------------------------------------------
-- 10. Triggers: updated_at and immutable ledgers
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','user_preferences','admin_users','membership_plans',
    'memberships','membership_purchases','campaigns','wallet_accounts',
    'payment_intents','bank_accounts','kyc_records','withdrawal_requests',
    'announcements','support_tickets'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END;
$$;

DO $$
DECLARE
  lt TEXT;
BEGIN
  FOREACH lt IN ARRAY ARRAY[
    'campaign_budget_ledger','reward_ledger','wallet_ledger','payment_transactions','audit_logs','legal_acceptances'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_immutable ON public.%I;', lt, lt);
    EXECUTE format('CREATE TRIGGER trg_%I_immutable BEFORE UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();', lt, lt);
  END LOOP;
END;
$$;
