-- =============================================================================
-- RMC — REAL MOVIE COMPANY — COMPLETE IDEMPOTENT SUPABASE SETUP
-- Paste this ENTIRE file once into Supabase SQL Editor and click RUN.
-- Safe to re-run: preserves existing user data and skips duplicates.
-- =============================================================================


-- >>> BEGIN migrations/0001_initial_schema.sql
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
-- <<< END migrations/0001_initial_schema.sql

-- >>> BEGIN migrations/0002_rls_and_functions.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0002: Row Level Security (RLS) & Atomic Reward Verification RPC
--
-- Auth mapping: Firebase third-party auth in Supabase sets `auth.jwt()->>'sub'`
-- to the Firebase UID string.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_firebase_uid()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb->>'sub', '');
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin(allowed_roles TEXT[] DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users a
    WHERE a.user_id = public.current_firebase_uid()
      AND a.is_active = true
      AND (allowed_roles IS NULL OR a.role = ANY(allowed_roles))
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_otp_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_budget_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_acceptances ENABLE ROW LEVEL SECURITY;

-- Public catalogue read policies
DROP POLICY IF EXISTS membership_plans_read_all ON public.membership_plans;
CREATE POLICY membership_plans_read_all ON public.membership_plans
  FOR SELECT USING (true);

DROP POLICY IF EXISTS campaigns_read_active ON public.campaigns;

CREATE POLICY campaigns_read_active ON public.campaigns
  FOR SELECT USING (status = 'active' OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS campaign_assets_read_public ON public.campaign_assets;

CREATE POLICY campaign_assets_read_public ON public.campaign_assets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_assets.campaign_id
        AND (c.status = 'active' OR public.is_active_admin(NULL))
    )
    AND (is_private = false OR public.current_firebase_uid() <> '')
  );

DROP POLICY IF EXISTS campaign_eligibility_read_all ON public.campaign_eligibility;

CREATE POLICY campaign_eligibility_read_all ON public.campaign_eligibility
  FOR SELECT USING (true);

DROP POLICY IF EXISTS campaign_tasks_read_active ON public.campaign_tasks;

CREATE POLICY campaign_tasks_read_active ON public.campaign_tasks
  FOR SELECT USING (is_active = true OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS announcements_read_active ON public.announcements;

CREATE POLICY announcements_read_active ON public.announcements
  FOR SELECT USING (status = 'active' OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS legal_documents_read_active ON public.legal_documents;

CREATE POLICY legal_documents_read_active ON public.legal_documents
  FOR SELECT USING (is_active = true OR public.is_active_admin(NULL));

-- Member-owned policies (read own, restricted writes)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS user_preferences_own ON public.user_preferences;

CREATE POLICY user_preferences_own ON public.user_preferences
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS user_sessions_select_own ON public.user_sessions;

CREATE POLICY user_sessions_select_own ON public.user_sessions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS auth_identities_select_own ON public.auth_identities;

CREATE POLICY auth_identities_select_own ON public.auth_identities
  FOR SELECT USING (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS memberships_select_own ON public.memberships;

CREATE POLICY memberships_select_own ON public.memberships
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS membership_purchases_select_own ON public.membership_purchases;

CREATE POLICY membership_purchases_select_own ON public.membership_purchases
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS membership_history_select_own ON public.membership_history;

CREATE POLICY membership_history_select_own ON public.membership_history
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS task_sessions_own ON public.task_sessions;

CREATE POLICY task_sessions_own ON public.task_sessions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS task_completions_select_own ON public.task_completions;

CREATE POLICY task_completions_select_own ON public.task_completions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS video_likes_own ON public.video_likes;

CREATE POLICY video_likes_own ON public.video_likes
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS saved_videos_own ON public.saved_videos;

CREATE POLICY saved_videos_own ON public.saved_videos
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

-- Financial tables: SELECT only for owners; all writes strictly server-side (service role / RPC)
DROP POLICY IF EXISTS wallet_accounts_select_own ON public.wallet_accounts;
CREATE POLICY wallet_accounts_select_own ON public.wallet_accounts
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS reward_ledger_select_own ON public.reward_ledger;

CREATE POLICY reward_ledger_select_own ON public.reward_ledger
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS wallet_ledger_select_own ON public.wallet_ledger;

CREATE POLICY wallet_ledger_select_own ON public.wallet_ledger
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS payment_intents_select_own ON public.payment_intents;

CREATE POLICY payment_intents_select_own ON public.payment_intents
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS payment_transactions_select_own ON public.payment_transactions;

CREATE POLICY payment_transactions_select_own ON public.payment_transactions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS withdrawal_requests_select_own ON public.withdrawal_requests;

CREATE POLICY withdrawal_requests_select_own ON public.withdrawal_requests
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

DROP POLICY IF EXISTS bank_accounts_select_own ON public.bank_accounts;

CREATE POLICY bank_accounts_select_own ON public.bank_accounts
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin','compliance_reviewer']));

DROP POLICY IF EXISTS kyc_records_select_own ON public.kyc_records;

CREATE POLICY kyc_records_select_own ON public.kyc_records
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','compliance_reviewer']));

DROP POLICY IF EXISTS referral_codes_select_own ON public.referral_codes;

CREATE POLICY referral_codes_select_own ON public.referral_codes
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS referral_attributions_select_own ON public.referral_attributions;

CREATE POLICY referral_attributions_select_own ON public.referral_attributions
  FOR SELECT USING (referrer_user_id = public.current_firebase_uid() OR referred_user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

DROP POLICY IF EXISTS referral_events_select_own ON public.referral_events;

CREATE POLICY referral_events_select_own ON public.referral_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.referral_attributions ra
      WHERE ra.id = referral_events.attribution_id
        AND (ra.referrer_user_id = public.current_firebase_uid() OR public.is_active_admin(NULL))
    )
  );

DROP POLICY IF EXISTS announcement_reads_own ON public.announcement_reads;

CREATE POLICY announcement_reads_own ON public.announcement_reads
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS notifications_select_own ON public.notifications;

CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT USING (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

DROP POLICY IF EXISTS support_tickets_select_own ON public.support_tickets;

CREATE POLICY support_tickets_select_own ON public.support_tickets
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','support_agent']));

DROP POLICY IF EXISTS support_messages_select_own ON public.support_messages;

CREATE POLICY support_messages_select_own ON public.support_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_messages.ticket_id
        AND (st.user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','support_agent']))
    )
  );

DROP POLICY IF EXISTS legal_acceptances_select_own ON public.legal_acceptances;

CREATE POLICY legal_acceptances_select_own ON public.legal_acceptances
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','compliance_reviewer']));

-- Server-only / Admin-only tables (no direct anon/authenticated member access)
DROP POLICY IF EXISTS email_otp_records_deny_client ON public.email_otp_records;
CREATE POLICY email_otp_records_deny_client ON public.email_otp_records
  FOR ALL USING (false);

DROP POLICY IF EXISTS admin_users_admin_read ON public.admin_users;

CREATE POLICY admin_users_admin_read ON public.admin_users
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin']));

DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;

CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT USING (public.is_active_admin(ARRAY['super_admin','finance_admin','compliance_reviewer']));

DROP POLICY IF EXISTS campaign_budget_ledger_admin_read ON public.campaign_budget_ledger;

CREATE POLICY campaign_budget_ledger_admin_read ON public.campaign_budget_ledger
  FOR SELECT USING (public.is_active_admin(ARRAY['super_admin','finance_admin','campaign_admin']));

-- -----------------------------------------------------------------------------
-- Atomic Server-Side Reward Credit Function (invoke ONLY with service role)
-- Guarantees: idempotency, budget check, user reward cap, ledger immutability.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.credit_verified_campaign_reward(
  p_user_id TEXT,
  p_campaign_id UUID,
  p_task_id UUID,
  p_task_session_id UUID,
  p_idempotency_key TEXT,
  p_watched_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_campaign public.campaigns%ROWTYPE;
  v_task public.campaign_tasks%ROWTYPE;
  v_existing public.reward_ledger%ROWTYPE;
  v_completion_id UUID;
  v_wallet_id UUID;
  v_ref_no TEXT;
  v_user_count INTEGER;
  v_reward_paise BIGINT;
BEGIN
  -- 1. Idempotency short-circuit
  SELECT * INTO v_existing
  FROM public.reward_ledger
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'already_credited',
      'reference_no', v_existing.reference_no,
      'amount_paise', v_existing.amount_paise
    );
  END IF;

  -- 2. Lock campaign row to prevent budget overspend races
  SELECT * INTO v_campaign
  FROM public.campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND OR v_campaign.status <> 'active' THEN
    RAISE EXCEPTION 'campaign_not_active';
  END IF;

  IF NOT v_campaign.is_funded THEN
    RAISE EXCEPTION 'campaign_not_funded';
  END IF;

  IF (v_campaign.starts_at IS NOT NULL AND now() < v_campaign.starts_at)
     OR (v_campaign.ends_at IS NOT NULL AND now() > v_campaign.ends_at) THEN
    RAISE EXCEPTION 'campaign_outside_schedule';
  END IF;

  -- 3. Validate task & watch duration
  SELECT * INTO v_task
  FROM public.campaign_tasks
  WHERE id = p_task_id AND campaign_id = p_campaign_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'task_not_found';
  END IF;

  IF p_watched_seconds < v_task.min_watch_seconds THEN
    RAISE EXCEPTION 'watch_requirement_not_met';
  END IF;

  -- 4. Check per-user reward cap
  SELECT COUNT(*) INTO v_user_count
  FROM public.task_completions
  WHERE user_id = p_user_id
    AND campaign_id = p_campaign_id
    AND verification_status = 'verified';

  IF v_user_count >= v_campaign.max_rewards_per_user THEN
    RAISE EXCEPTION 'user_reward_limit_reached';
  END IF;

  v_reward_paise := GREATEST(v_task.reward_paise, 0);
  IF v_reward_paise = 0 THEN
    v_reward_paise := v_campaign.reward_per_completion_paise;
  END IF;

  IF v_reward_paise <= 0 THEN
    RAISE EXCEPTION 'no_reward_configured';
  END IF;

  -- 5. Verify available campaign budget
  IF (v_campaign.spent_budget_paise + v_reward_paise) > v_campaign.total_budget_paise THEN
    RAISE EXCEPTION 'campaign_budget_exhausted';
  END IF;

  -- 6. Debit campaign budget & record immutable campaign budget ledger entry
  UPDATE public.campaigns
  SET spent_budget_paise = spent_budget_paise + v_reward_paise
  WHERE id = p_campaign_id;

  v_ref_no := 'RMC-RW-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.campaign_budget_ledger (
    campaign_id, entry_type, amount_paise, direction, reference_id, idempotency_key, notes
  ) VALUES (
    p_campaign_id, 'reward_debit', v_reward_paise, 'debit', v_ref_no, p_idempotency_key || ':budget',
    'Verified task completion reward debit'
  );

  -- 7. Record task completion
  INSERT INTO public.task_completions (
    user_id, campaign_id, task_id, task_session_id, idempotency_key,
    verification_status, reward_paise, verified_at
  ) VALUES (
    p_user_id, p_campaign_id, p_task_id, p_task_session_id, p_idempotency_key,
    'verified', v_reward_paise, now()
  )
  RETURNING id INTO v_completion_id;

  -- 8. Record reward ledger entry
  INSERT INTO public.reward_ledger (
    reference_no, user_id, campaign_id, task_completion_id,
    entry_type, direction, amount_paise, status, description, idempotency_key, is_demo
  ) VALUES (
    v_ref_no, p_user_id, p_campaign_id, v_completion_id,
    'campaign_reward', 'credit', v_reward_paise, 'verified',
    'Verified reward: ' || v_campaign.title, p_idempotency_key, v_campaign.is_demo
  );

  -- 9. Ensure verified_rewards wallet bucket exists and credit it
  INSERT INTO public.wallet_accounts (user_id, bucket, balance_paise, is_withdrawable)
  VALUES (p_user_id, 'verified_rewards', 0, true)
  ON CONFLICT (user_id, bucket) DO NOTHING;

  SELECT id INTO v_wallet_id
  FROM public.wallet_accounts
  WHERE user_id = p_user_id AND bucket = 'verified_rewards'
  FOR UPDATE;

  UPDATE public.wallet_accounts
  SET balance_paise = balance_paise + v_reward_paise
  WHERE id = v_wallet_id;

  INSERT INTO public.wallet_ledger (
    reference_no, user_id, wallet_account_id, bucket, direction, amount_paise,
    entry_type, related_entity_type, related_entity_id, idempotency_key, description, is_sandbox
  ) VALUES (
    v_ref_no, p_user_id, v_wallet_id, 'verified_rewards', 'credit', v_reward_paise,
    'reward_credit', 'task_completion', v_completion_id::text, p_idempotency_key,
    'Verified campaign reward: ' || v_campaign.title, v_campaign.is_demo
  );

  RETURN jsonb_build_object(
    'status', 'credited',
    'reference_no', v_ref_no,
    'amount_paise', v_reward_paise,
    'task_completion_id', v_completion_id,
    'is_demo', v_campaign.is_demo
  );
END;
$$;

REVOKE ALL ON FUNCTION public.credit_verified_campaign_reward(TEXT, UUID, UUID, UUID, TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.credit_verified_campaign_reward(TEXT, UUID, UUID, UUID, TEXT, INTEGER) FROM anon, authenticated;
-- <<< END migrations/0002_rls_and_functions.sql

-- >>> BEGIN migrations/0003_supabase_only_and_video_engine.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0003: Supabase-Only Auth Compatibility, Typography, Push
-- Notifications, & Randomized Unseen Video Distribution Engine (~300+ videos)
--
-- Non-destructive additive migration: reuses existing tables and preserves data.
-- =============================================================================

-- 1. Update auth helper to use Supabase Auth directly (auth.uid()::text)
--    while keeping compatibility with existing TEXT user_id columns.
CREATE OR REPLACE FUNCTION public.current_user_uid()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    auth.uid()::text,
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb->>'sub',
    ''
  );
$$;

-- Keep legacy function name pointing to Supabase Auth so existing RLS policies work
CREATE OR REPLACE FUNCTION public.current_firebase_uid()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT public.current_user_uid();
$$;

-- 2. Extend user_preferences with font_family & text_size
ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS font_family TEXT NOT NULL DEFAULT 'default'
    CHECK (font_family IN ('default', 'arial', 'times')),
  ADD COLUMN IF NOT EXISTS text_size TEXT NOT NULL DEFAULT 'medium'
    CHECK (text_size IN ('small', 'medium', 'large', 'xlarge'));

-- 3. Extend profiles with mobile verification state
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;

-- 4. Update auth_identities allowed providers for Supabase Auth
ALTER TABLE public.auth_identities DROP CONSTRAINT IF EXISTS auth_identities_provider_check;
ALTER TABLE public.auth_identities
  ADD CONSTRAINT auth_identities_provider_check
  CHECK (provider IN ('google', 'email', 'supabase_email', 'email_otp'));

-- 5. Web Push Subscriptions table (lightweight)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  user_agent TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON public.push_subscriptions (user_id, is_active);

-- 6. Randomized Video Assignments & Progress Tracking (~300 licensed videos)
--    Unique (user_id, campaign_id) prevents assigning or showing duplicates.
CREATE TABLE IF NOT EXISTS public.video_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  last_position_seconds INTEGER NOT NULL DEFAULT 0 CHECK (last_position_seconds >= 0),
  watch_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (watch_duration_seconds >= 0),
  status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned', 'in_progress', 'completed', 'expired', 'skipped')),
  reward_eligible BOOLEAN NOT NULL DEFAULT false,
  reward_status TEXT NOT NULL DEFAULT 'none'
    CHECK (reward_status IN ('none', 'pending', 'verified', 'not_eligible', 'rejected')),
  reward_reference_no TEXT,
  sort_position INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, campaign_id)
);
CREATE INDEX IF NOT EXISTS idx_video_assignments_user_status
  ON public.video_assignments (user_id, status, sort_position, assigned_at);
CREATE INDEX IF NOT EXISTS idx_video_assignments_campaign
  ON public.video_assignments (campaign_id, status);

-- 7. Coin integer unit clarity on wallet_accounts (optional helper column)
ALTER TABLE public.wallet_accounts
  ADD COLUMN IF NOT EXISTS coin_units BIGINT NOT NULL DEFAULT 0 CHECK (coin_units >= 0);

-- 8. Campaign required_plan_id shortcut for fast assignment filtering
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS required_plan_id TEXT REFERENCES public.membership_plans(id),
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS poster_url TEXT,
  ADD COLUMN IF NOT EXISTS duration_seconds INTEGER NOT NULL DEFAULT 15 CHECK (duration_seconds > 0),
  ADD COLUMN IF NOT EXISTS min_watch_seconds INTEGER NOT NULL DEFAULT 10 CHECK (min_watch_seconds >= 0),
  ADD COLUMN IF NOT EXISTS is_daily_task BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS completed_views_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_views_count >= 0);

-- 9. Enable RLS on new tables
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS push_subscriptions_own ON public.push_subscriptions;
CREATE POLICY push_subscriptions_own ON public.push_subscriptions
  FOR ALL USING (user_id = public.current_user_uid())
  WITH CHECK (user_id = public.current_user_uid());

DROP POLICY IF EXISTS video_assignments_select_own ON public.video_assignments;
CREATE POLICY video_assignments_select_own ON public.video_assignments
  FOR SELECT USING (user_id = public.current_user_uid() OR public.is_active_admin(NULL));

-- Writes to video_assignments happen strictly via server-side API / SECURITY DEFINER RPCs.

-- Updated_at triggers
DROP TRIGGER IF EXISTS trg_push_subscriptions_updated_at ON public.push_subscriptions;
CREATE TRIGGER trg_push_subscriptions_updated_at
  BEFORE UPDATE ON public.push_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_video_assignments_updated_at ON public.video_assignments;
CREATE TRIGGER trg_video_assignments_updated_at
  BEFORE UPDATE ON public.video_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Atomic Randomized Video Assignment RPC (handles concurrency safely)
--     - Picks one unseen eligible active, non-expired, non-exhausted campaign at random
--     - Resumes an existing assigned/in_progress video before picking a new one
--     - NEVER repeats completed videos for the same user
CREATE OR REPLACE FUNCTION public.assign_next_eligible_video(p_user_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.video_assignments%ROWTYPE;
  v_campaign public.campaigns%ROWTYPE;
  v_next_pos INTEGER;
  v_assignment public.video_assignments%ROWTYPE;
BEGIN
  -- Serialize per-user assignment requests to prevent duplicate concurrent picks
  PERFORM pg_advisory_xact_lock(hashtext('rmc_assign:' || p_user_id));

  -- 1. If user has an unfinished assignment for a still-active campaign, resume it
  SELECT va.* INTO v_existing
  FROM public.video_assignments va
  JOIN public.campaigns c ON c.id = va.campaign_id
  WHERE va.user_id = p_user_id
    AND va.status IN ('assigned', 'in_progress')
    AND c.status = 'active'
    AND (c.ends_at IS NULL OR c.ends_at > now())
  ORDER BY va.sort_position ASC, va.assigned_at ASC
  LIMIT 1;

  IF FOUND THEN
    SELECT * INTO v_campaign FROM public.campaigns WHERE id = v_existing.campaign_id;
    RETURN jsonb_build_object(
      'status', 'resumed',
      'assignment', to_jsonb(v_existing),
      'campaign', to_jsonb(v_campaign)
    );
  END IF;

  -- 2. Randomly select one eligible unseen campaign
  SELECT c.* INTO v_campaign
  FROM public.campaigns c
  WHERE c.status = 'active'
    AND (c.starts_at IS NULL OR c.starts_at <= now())
    AND (c.ends_at IS NULL OR c.ends_at > now())
    AND (
      c.is_funded = false
      OR c.reward_per_completion_paise = 0
      OR (c.spent_budget_paise + c.reward_per_completion_paise) <= c.total_budget_paise
    )
    AND (
      c.required_plan_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.memberships m
        WHERE m.user_id = p_user_id
          AND m.plan_id = c.required_plan_id
          AND m.status = 'active'
          AND (m.expires_at IS NULL OR m.expires_at > now())
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.video_assignments va
      WHERE va.user_id = p_user_id
        AND va.campaign_id = c.id
    )
  ORDER BY random()
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'all_completed',
      'assignment', NULL,
      'campaign', NULL
    );
  END IF;

  SELECT COALESCE(MAX(sort_position), 0) + 1 INTO v_next_pos
  FROM public.video_assignments
  WHERE user_id = p_user_id;

  INSERT INTO public.video_assignments (
    user_id, campaign_id, status, reward_eligible, reward_status, sort_position
  ) VALUES (
    p_user_id,
    v_campaign.id,
    'assigned',
    (v_campaign.is_funded AND v_campaign.reward_per_completion_paise > 0),
    CASE WHEN (v_campaign.is_funded AND v_campaign.reward_per_completion_paise > 0) THEN 'pending' ELSE 'not_eligible' END,
    v_next_pos
  )
  ON CONFLICT (user_id, campaign_id) DO NOTHING
  RETURNING * INTO v_assignment;

  IF NOT FOUND THEN
    SELECT * INTO v_assignment
    FROM public.video_assignments
    WHERE user_id = p_user_id AND campaign_id = v_campaign.id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'assigned',
    'assignment', to_jsonb(v_assignment),
    'campaign', to_jsonb(v_campaign)
  );
END;
$$;

-- 11. Save partial watch progress for resume across refreshes/devices
CREATE OR REPLACE FUNCTION public.save_video_progress(
  p_user_id TEXT,
  p_campaign_id UUID,
  p_position_seconds INTEGER,
  p_watch_duration_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.video_assignments%ROWTYPE;
BEGIN
  UPDATE public.video_assignments
  SET
    started_at = COALESCE(started_at, now()),
    last_position_seconds = GREATEST(last_position_seconds, p_position_seconds),
    watch_duration_seconds = GREATEST(watch_duration_seconds, p_watch_duration_seconds),
    status = CASE WHEN status = 'completed' THEN 'completed' ELSE 'in_progress' END
  WHERE user_id = p_user_id
    AND campaign_id = p_campaign_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'assignment_not_found');
  END IF;

  RETURN jsonb_build_object('ok', true, 'assignment', to_jsonb(v_row));
END;
$$;

-- 12. Complete video & atomically credit eligible verified reward (idempotent)
CREATE OR REPLACE FUNCTION public.complete_assigned_video(
  p_user_id TEXT,
  p_campaign_id UUID,
  p_watched_seconds INTEGER,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_campaign public.campaigns%ROWTYPE;
  v_assignment public.video_assignments%ROWTYPE;
  v_existing public.reward_ledger%ROWTYPE;
  v_wallet_id UUID;
  v_ref_no TEXT;
  v_reward_paise BIGINT;
BEGIN
  -- 1. Check idempotency ledger first
  SELECT * INTO v_existing
  FROM public.reward_ledger
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'already_credited',
      'reference_no', v_existing.reference_no,
      'amount_paise', v_existing.amount_paise
    );
  END IF;

  -- 2. Lock campaign & assignment rows
  SELECT * INTO v_campaign
  FROM public.campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND OR v_campaign.status <> 'active' THEN
    RAISE EXCEPTION 'campaign_not_active';
  END IF;

  SELECT * INTO v_assignment
  FROM public.video_assignments
  WHERE user_id = p_user_id AND campaign_id = p_campaign_id
  FOR UPDATE;

  IF FOUND AND v_assignment.status = 'completed' THEN
    RETURN jsonb_build_object(
      'status', 'already_completed',
      'reference_no', v_assignment.reward_reference_no,
      'amount_paise', 0
    );
  END IF;

  IF p_watched_seconds < v_campaign.min_watch_seconds THEN
    RAISE EXCEPTION 'watch_requirement_not_met';
  END IF;

  v_reward_paise := v_campaign.reward_per_completion_paise;

  -- 3. Mark completed even if informational / unfunded (so it never repeats)
  IF NOT v_campaign.is_funded OR v_reward_paise <= 0
     OR (v_campaign.spent_budget_paise + v_reward_paise) > v_campaign.total_budget_paise THEN
    INSERT INTO public.video_assignments (
      user_id, campaign_id, started_at, completed_at, watch_duration_seconds,
      status, reward_eligible, reward_status
    ) VALUES (
      p_user_id, p_campaign_id, now(), now(), p_watched_seconds,
      'completed', false, 'not_eligible'
    )
    ON CONFLICT (user_id, campaign_id) DO UPDATE SET
      completed_at = now(),
      watch_duration_seconds = GREATEST(video_assignments.watch_duration_seconds, p_watched_seconds),
      status = 'completed',
      reward_status = 'not_eligible';

    UPDATE public.campaigns
    SET completed_views_count = completed_views_count + 1
    WHERE id = p_campaign_id;

    RETURN jsonb_build_object(
      'status', 'completed_no_reward',
      'reference_no', NULL,
      'amount_paise', 0
    );
  END IF;

  -- 4. Debit campaign budget & record immutable entries
  v_ref_no := 'RMC-RW-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  UPDATE public.campaigns
  SET
    spent_budget_paise = spent_budget_paise + v_reward_paise,
    completed_views_count = completed_views_count + 1
  WHERE id = p_campaign_id;

  INSERT INTO public.campaign_budget_ledger (
    campaign_id, entry_type, amount_paise, direction, reference_id, idempotency_key, notes
  ) VALUES (
    p_campaign_id, 'reward_debit', v_reward_paise, 'debit', v_ref_no, p_idempotency_key || ':budget',
    'Verified video assignment completion debit'
  );

  INSERT INTO public.reward_ledger (
    reference_no, user_id, campaign_id, entry_type, direction, amount_paise,
    status, description, idempotency_key, is_demo
  ) VALUES (
    v_ref_no, p_user_id, p_campaign_id, 'campaign_reward', 'credit', v_reward_paise,
    'verified', 'Verified reward: ' || v_campaign.title, p_idempotency_key, v_campaign.is_demo
  );

  INSERT INTO public.wallet_accounts (user_id, bucket, balance_paise, is_withdrawable)
  VALUES (p_user_id, 'verified_rewards', 0, true)
  ON CONFLICT (user_id, bucket) DO NOTHING;

  SELECT id INTO v_wallet_id
  FROM public.wallet_accounts
  WHERE user_id = p_user_id AND bucket = 'verified_rewards'
  FOR UPDATE;

  UPDATE public.wallet_accounts
  SET balance_paise = balance_paise + v_reward_paise
  WHERE id = v_wallet_id;

  INSERT INTO public.wallet_ledger (
    reference_no, user_id, wallet_account_id, bucket, direction, amount_paise,
    entry_type, related_entity_type, related_entity_id, idempotency_key, description, is_sandbox
  ) VALUES (
    v_ref_no, p_user_id, v_wallet_id, 'verified_rewards', 'credit', v_reward_paise,
    'reward_credit', 'campaign', p_campaign_id::text, p_idempotency_key,
    'Verified campaign reward: ' || v_campaign.title, v_campaign.is_demo
  );

  INSERT INTO public.video_assignments (
    user_id, campaign_id, started_at, completed_at, watch_duration_seconds,
    status, reward_eligible, reward_status, reward_reference_no
  ) VALUES (
    p_user_id, p_campaign_id, now(), now(), p_watched_seconds,
    'completed', true, 'verified', v_ref_no
  )
  ON CONFLICT (user_id, campaign_id) DO UPDATE SET
    completed_at = now(),
    watch_duration_seconds = GREATEST(video_assignments.watch_duration_seconds, p_watched_seconds),
    status = 'completed',
    reward_eligible = true,
    reward_status = 'verified',
    reward_reference_no = v_ref_no;

  RETURN jsonb_build_object(
    'status', 'credited',
    'reference_no', v_ref_no,
    'amount_paise', v_reward_paise,
    'is_demo', v_campaign.is_demo
  );
END;
$$;

REVOKE ALL ON FUNCTION public.assign_next_eligible_video(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_video_progress(TEXT, UUID, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_assigned_video(TEXT, UUID, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
-- <<< END migrations/0003_supabase_only_and_video_engine.sql

-- >>> BEGIN migrations/0004_final_updates.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0004: Kannada Language, Notification Deletion, Referral Generator,
-- Last Login Tracking & Engagement Guards
-- =============================================================================

-- 1. Allow Kannada ('kn') alongside en, hi, ta, te, mr
ALTER TABLE public.user_preferences DROP CONSTRAINT IF EXISTS user_preferences_language_check;
ALTER TABLE public.user_preferences
  ADD CONSTRAINT user_preferences_language_check
  CHECK (language IN ('en', 'hi', 'ta', 'te', 'mr', 'kn'));

-- 2. Track last_login_at on profiles for admin operational records
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 3. Soft-delete support for user notifications (persists across devices)
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_notifications_user_active
  ON public.notifications (user_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Allow users to soft-delete / manage only their own notifications via RLS
DROP POLICY IF EXISTS notifications_delete_own ON public.notifications;
CREATE POLICY notifications_delete_own ON public.notifications
  FOR DELETE USING (user_id = public.current_user_uid());

-- 4. Unique backend referral code generator (idempotent per user)
CREATE OR REPLACE FUNCTION public.ensure_user_referral_code(p_user_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
  v_attempts INTEGER := 0;
BEGIN
  SELECT code INTO v_code
  FROM public.referral_codes
  WHERE user_id = p_user_id;

  IF FOUND THEN
    RETURN v_code;
  END IF;

  LOOP
    v_attempts := v_attempts + 1;
    v_code := 'RMC' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 7));
    BEGIN
      INSERT INTO public.referral_codes (user_id, code, is_active)
      VALUES (p_user_id, v_code, true);
      RETURN v_code;
    EXCEPTION WHEN unique_violation THEN
      IF v_attempts >= 10 THEN
        RAISE EXCEPTION 'could_not_generate_unique_referral_code';
      END IF;
    END;
  END LOOP;
END;
$$;

-- 5. Safe referral attribution helper (blocks self-referrals and duplicates)
CREATE OR REPLACE FUNCTION public.attribute_referral_code(
  p_referred_user_id TEXT,
  p_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_id TEXT;
BEGIN
  SELECT user_id INTO v_referrer_id
  FROM public.referral_codes
  WHERE upper(code) = upper(trim(p_code))
    AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_referral_code');
  END IF;

  IF v_referrer_id = p_referred_user_id THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'self_referral_not_allowed');
  END IF;

  INSERT INTO public.referral_attributions (
    referrer_user_id, referred_user_id, referral_code, status
  ) VALUES (
    v_referrer_id, p_referred_user_id, upper(trim(p_code)), 'attributed'
  )
  ON CONFLICT (referred_user_id) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'referrer_user_id', v_referrer_id);
END;
$$;

-- 6. Real unique-user like count view helper
CREATE OR REPLACE FUNCTION public.get_campaign_like_count(p_campaign_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER
  FROM public.video_likes
  WHERE campaign_id = p_campaign_id;
$$;

REVOKE ALL ON FUNCTION public.ensure_user_referral_code(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.attribute_referral_code(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
-- <<< END migrations/0004_final_updates.sql

-- >>> BEGIN migrations/0005_max_6_per_level.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0005: Max 6 Quantity per Level Rule + Configurable Campaign Slots
-- =============================================================================

ALTER TABLE public.membership_plans
  ADD COLUMN IF NOT EXISTS max_quantity_per_user INTEGER NOT NULL DEFAULT 6
    CHECK (max_quantity_per_user >= 1 AND max_quantity_per_user <= 6),
  ADD COLUMN IF NOT EXISTS videos_per_day INTEGER
    CHECK (videos_per_day IS NULL OR videos_per_day >= 0),
  ADD COLUMN IF NOT EXISTS reward_per_video_paise BIGINT
    CHECK (reward_per_video_paise IS NULL OR reward_per_video_paise >= 0);

-- Enforce max 6 active/pending memberships of the same plan per user
CREATE OR REPLACE FUNCTION public.enforce_max_6_per_level()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_count INTEGER;
  v_max INTEGER;
BEGIN
  IF NEW.status NOT IN ('active', 'pending') THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(max_quantity_per_user, 6) INTO v_max
  FROM public.membership_plans
  WHERE id = NEW.plan_id;

  SELECT COUNT(*) INTO v_count
  FROM public.memberships
  WHERE user_id = NEW.user_id
    AND plan_id = NEW.plan_id
    AND status IN ('active', 'pending')
    AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

  IF v_count >= v_max THEN
    RAISE EXCEPTION 'max_quantity_per_level_reached (% max)', v_max;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_memberships_max_6 ON public.memberships;
CREATE TRIGGER trg_memberships_max_6
  BEFORE INSERT OR UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_6_per_level();
-- <<< END migrations/0005_max_6_per_level.sql

-- >>> BEGIN migrations/0006_levels_config_values.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0006: Exact L1–L14 Planning Configuration Values
--
-- Non-destructive UPDATE preserving existing user memberships and records.
-- All plans remain status = 'draft' (not live for purchase) until approved.
-- =============================================================================

INSERT INTO public.membership_plans (
  id, level_number, slug, name, proposed_price_paise, duration_days, status,
  max_quantity_per_user, videos_per_day, reward_per_video_paise, badge_url, accent_hex
) VALUES
('L1',  1,  'starter',    'Starter',    200000,    365, 'draft', 6, 6,  1000,  'https://ik.imagekit.io/zwh8qb9f7/starter.png',      '#00D5E8'),
('L2',  2,  'bronze',     'Bronze',     600000,    365, 'draft', 6, 10, 2000,  'https://ik.imagekit.io/zwh8qb9f7/bronze.png',       '#CD7F32'),
('L3',  3,  'silver',     'Silver',     1200000,   365, 'draft', 6, 15, 3000,  'https://ik.imagekit.io/zwh8qb9f7/Silver.png',       '#C0C7D4'),
('L4',  4,  'gold',       'Gold',       2500000,   365, 'draft', 6, 20, 5000,  'https://ik.imagekit.io/zwh8qb9f7/Gold.png',         '#FFD447'),
('L5',  5,  'platinum',   'Platinum',   5000000,   365, 'draft', 6, 25, 8000,  'https://ik.imagekit.io/zwh8qb9f7/Platinum.png',     '#9BE7FF'),
('L6',  6,  'titanium',   'Titanium',   8500000,   365, 'draft', 6, 30, 12000, 'https://ik.imagekit.io/zwh8qb9f7/Titanium.png',     '#7C93B0'),
('L7',  7,  'sapphire',   'Sapphire',   13000000,  365, 'draft', 6, 35, 16000, 'https://ik.imagekit.io/zwh8qb9f7/Sapphire.png',     '#168BFF'),
('L8',  8,  'emerald',    'Emerald',    19000000,  365, 'draft', 6, 40, 20000, 'https://ik.imagekit.io/zwh8qb9f7/Emerald.png',      '#1ED760'),
('L9',  9,  'ruby',       'Ruby',       27500000,  365, 'draft', 6, 45, 25000, 'https://ik.imagekit.io/zwh8qb9f7/Ruby.png',         '#FF3B6B'),
('L10', 10, 'diamond',    'Diamond',    40000000,  365, 'draft', 6, 50, 32000, 'https://ik.imagekit.io/zwh8qb9f7/Diamond.png',      '#7CEBFF'),
('L11', 11, 'crown',      'Crown',      57500000,  365, 'draft', 6, 55, 42000, 'https://ik.imagekit.io/zwh8qb9f7/Crown.png',        '#F6AA36'),
('L12', 12, 'imperial',   'Imperial',   80000000,  365, 'draft', 6, 60, 55000, 'https://ik.imagekit.io/zwh8qb9f7/Imperial.png',     '#C04BFF'),
('L13', 13, 'sovereign',  'Sovereign',  115000000, 365, 'draft', 6, 70, 70000, 'https://ik.imagekit.io/zwh8qb9f7/Sovereign.png',    '#FF5C93'),
('L14', 14, 'rmc-legend', 'RMC Legend', 160000000, 365, 'draft', 6, 80, 90000, 'https://ik.imagekit.io/zwh8qb9f7/RMC%20Legend.png', '#FFD447')
ON CONFLICT (id) DO UPDATE SET
  proposed_price_paise = EXCLUDED.proposed_price_paise,
  max_quantity_per_user = EXCLUDED.max_quantity_per_user,
  videos_per_day = EXCLUDED.videos_per_day,
  reward_per_video_paise = EXCLUDED.reward_per_video_paise;
-- <<< END migrations/0006_levels_config_values.sql

-- >>> BEGIN migrations/0007_onboarding_and_withdrawal_window.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0007: First-Time Onboarding Progress, Single Consolidated Consent
-- Log & App Settings (Withdrawal Window Limits)
--
-- Non-destructive additive migration preserving all existing records.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.onboarding_progress (
  user_id TEXT PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT false,
  skipped BOOLEAN NOT NULL DEFAULT false,
  last_step INTEGER NOT NULL DEFAULT 0 CHECK (last_step >= 0),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.user_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  agreement_version TEXT NOT NULL,
  agreement_sha256 TEXT NOT NULL,
  accepted_user_agreement BOOLEAN NOT NULL DEFAULT false,
  accepted_privacy_policy BOOLEAN NOT NULL DEFAULT false,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ip_prefix TEXT,
  user_agent TEXT,
  UNIQUE (user_id, agreement_version)
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.app_settings (key, value)
VALUES (
  'withdrawal_policy',
  jsonb_build_object(
    'min_withdrawal_paise', 10000,
    'max_withdrawal_paise', 5000000,
    'timezone', 'Asia/Kolkata',
    'allowed_days', jsonb_build_array('Mon','Tue','Wed','Thu','Fri'),
    'start_hour_ist', 9,
    'end_hour_ist', 18
  )
), (
  'official_admin',
  jsonb_build_object('email', 'support.rmc26@gmail.com')
)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.onboarding_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS onboarding_progress_own ON public.onboarding_progress;
CREATE POLICY onboarding_progress_own ON public.onboarding_progress
  FOR ALL USING (user_id = public.current_user_uid())
  WITH CHECK (user_id = public.current_user_uid());

DROP POLICY IF EXISTS user_consents_select_own ON public.user_consents;
CREATE POLICY user_consents_select_own ON public.user_consents
  FOR SELECT USING (user_id = public.current_user_uid() OR public.is_active_admin(ARRAY['super_admin','compliance_reviewer']));

DROP POLICY IF EXISTS app_settings_read_all ON public.app_settings;
CREATE POLICY app_settings_read_all ON public.app_settings
  FOR SELECT USING (true);

DROP TRIGGER IF EXISTS trg_onboarding_progress_updated_at ON public.onboarding_progress;
CREATE TRIGGER trg_onboarding_progress_updated_at
  BEFORE UPDATE ON public.onboarding_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- <<< END migrations/0007_onboarding_and_withdrawal_window.sql

-- >>> BEGIN migrations/0008_unique_mobile_and_profile_completion.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Migration 0008: Unique Mobile Constraint, Registration Completion Flag &
-- Secure Bank UPI Field
--
-- Non-destructive additive migration preserving all existing user records.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS registration_completed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_preferred_language_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_preferred_language_check
  CHECK (preferred_language IN ('en', 'hi', 'ta', 'te', 'mr', 'kn'));

-- Enforce ONE mobile number per user (ignoring empty/null until provided)
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_unique_mobile
  ON public.profiles (phone_optional)
  WHERE phone_optional IS NOT NULL AND phone_optional <> '';

-- Optional validated UPI ID on private bank_accounts table (never on public profiles)
ALTER TABLE public.bank_accounts
  ADD COLUMN IF NOT EXISTS upi_id TEXT;
-- <<< END migrations/0008_unique_mobile_and_profile_completion.sql

-- >>> BEGIN seed.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Development Seed Data (clearly labelled draft/demo records only)
-- =============================================================================

-- 14 Proposed Membership Plans (ALL status = 'draft', NOT enabled for live sale)
INSERT INTO public.membership_plans (
  id, level_number, slug, name, proposed_price_paise, duration_days, status,
  short_description, services_included, privileges, campaign_categories,
  support_tier, max_concurrent_campaigns, badge_url, accent_hex
) VALUES
('L1', 1, 'starter', 'Starter', 200000, 365, 'draft', 'Basic access to brand clips and member tools.', '["Standard campaign discovery","Basic earnings calendar & history","Saved video playlist"]'::jsonb, '["Standard email ticket support"]'::jsonb, '["General Brand Clips","App Introductions"]'::jsonb, 'Standard (48h target)', 2, 'https://ik.imagekit.io/zwh8qb9f7/starter.png', '#00D5E8'),
('L2', 2, 'bronze', 'Bronze', 600000, 365, 'draft', 'Expanded campaign catalogue and downloadable statements.', '["All Starter services","Downloadable CSV statements"]'::jsonb, '["Campaign start reminders"]'::jsonb, '["General Brand Clips","Regional Promotions"]'::jsonb, 'Standard (36h target)', 4, 'https://ik.imagekit.io/zwh8qb9f7/bronze.png', '#CD7F32'),
('L3', 3, 'silver', 'Silver', 1200000, 365, 'draft', 'Regional campaign access and analytics filters.', '["All Bronze services","Category breakdown analytics"]'::jsonb, '["Priority campaign notifications"]'::jsonb, '["General Brand Clips","Regional Promotions","Entertainment Teasers"]'::jsonb, 'Priority Email (24h target)', 6, 'https://ik.imagekit.io/zwh8qb9f7/Silver.png', '#C0C7D4'),
('L4', 4, 'gold', 'Gold', 2500000, 365, 'draft', 'Brand preview access and enhanced reporting.', '["All Silver services","Early trailer screening polls"]'::jsonb, '["Gold member badge"]'::jsonb, '["General Brand Clips","Entertainment Teasers","Consumer Brands"]'::jsonb, 'Priority Queue (24h target)', 8, 'https://ik.imagekit.io/zwh8qb9f7/Gold.png', '#FFD447'),
('L5', 5, 'platinum', 'Platinum', 5000000, 365, 'draft', 'Media screening access and dedicated category alerts.', '["All Gold services","Annual analytics export"]'::jsonb, '["Screening invite eligibility"]'::jsonb, '["Consumer Brands","Entertainment Teasers","Event Promotions"]'::jsonb, 'Fast-track (18h target)', 10, 'https://ik.imagekit.io/zwh8qb9f7/Platinum.png', '#9BE7FF'),
('L6', 6, 'titanium', 'Titanium', 8500000, 365, 'draft', 'Studio preview briefings and multi-brand tools.', '["All Platinum services","Studio preview digest"]'::jsonb, '["Beta feature previews"]'::jsonb, '["Entertainment Teasers","Event Promotions","Digital Media"]'::jsonb, 'Fast-track (12h target)', 12, 'https://ik.imagekit.io/zwh8qb9f7/Titanium.png', '#7C93B0'),
('L7', 7, 'sapphire', 'Sapphire', 13000000, 365, 'draft', 'Expanded event passes and brand feedback access.', '["All Titanium services","Partner festival updates"]'::jsonb, '["Online Q&A invites"]'::jsonb, '["Digital Media","Event Promotions","Film Launches"]'::jsonb, 'Dedicated Desk (12h target)', 14, 'https://ik.imagekit.io/zwh8qb9f7/Sapphire.png', '#168BFF'),
('L8', 8, 'emerald', 'Emerald', 19000000, 365, 'draft', 'Regional showcase access and structured reporting.', '["All Sapphire services","Regional film showcase calendar"]'::jsonb, '["Showcase RSVP access"]'::jsonb, '["Film Launches","Regional Cinema","Brand Stories"]'::jsonb, 'Dedicated Desk (10h target)', 16, 'https://ik.imagekit.io/zwh8qb9f7/Emerald.png', '#1ED760'),
('L9', 9, 'ruby', 'Ruby', 27500000, 365, 'draft', 'Priority cinema announcements and member lounge.', '["All Emerald services","Multi-year statement archive"]'::jsonb, '["Priority dispute review"]'::jsonb, '["Regional Cinema","Brand Stories","OTT Releases"]'::jsonb, 'Priority Desk (8h target)', 18, 'https://ik.imagekit.io/zwh8qb9f7/Ruby.png', '#FF3B6B'),
('L10', 10, 'diamond', 'Diamond', 40000000, 365, 'draft', 'Executive screening invites and full analytics suite.', '["All Ruby services","Executive campaign reporting"]'::jsonb, '["Virtual screening passes"]'::jsonb, '["OTT Releases","Film Launches","National Brands"]'::jsonb, 'Direct Specialist (8h target)', 20, 'https://ik.imagekit.io/zwh8qb9f7/Diamond.png', '#7CEBFF'),
('L11', 11, 'crown', 'Crown', 57500000, 365, 'draft', 'Curated festival access and advisor-level support.', '["All Diamond services","Audit-ready export pack"]'::jsonb, '["Advisory panel eligibility"]'::jsonb, '["National Brands","Film Launches","Premieres"]'::jsonb, 'Named Specialist (6h target)', 22, 'https://ik.imagekit.io/zwh8qb9f7/Crown.png', '#F6AA36'),
('L12', 12, 'imperial', 'Imperial', 80000000, 365, 'draft', 'Premiere event briefings and account concierge.', '["All Crown services","Premiere calendar access"]'::jsonb, '["Guest-list eligibility"]'::jsonb, '["Premieres","Studio Partnerships","National Brands"]'::jsonb, 'Account Concierge (4h target)', 25, 'https://ik.imagekit.io/zwh8qb9f7/Imperial.png', '#C04BFF'),
('L13', 13, 'sovereign', 'Sovereign', 115000000, 365, 'draft', 'Full studio calendar access and priority concierge.', '["All Imperial services","Studio slate briefings"]'::jsonb, '["Executive briefing invite"]'::jsonb, '["Studio Partnerships","Premieres","Flagship Events"]'::jsonb, 'Priority Concierge (4h target)', 28, 'https://ik.imagekit.io/zwh8qb9f7/Sovereign.png', '#FF5C93'),
('L14', 14, 'rmc-legend', 'RMC Legend', 160000000, 365, 'draft', 'Top service tier with full RMC event and desk access.', '["All Sovereign services","Custom statement pack"]'::jsonb, '["Executive support desk"]'::jsonb, '["Studio Partnerships","Premieres","Flagship Events","Special Releases"]'::jsonb, 'Executive Desk (2h target)', 30, 'https://ik.imagekit.io/zwh8qb9f7/RMC%20Legend.png', '#FFD447')
ON CONFLICT (id) DO NOTHING;

-- Draft announcements
INSERT INTO public.announcements (
  id, title, summary, body, priority, requires_acknowledgement, status, is_demo
) VALUES
(
  '10000000-0000-4000-8000-000000000001',
  'RMC Earning App preview mode',
  'Membership sales and live payouts stay disabled until approvals are complete.',
  'You are viewing the RMC Earning App in preview/sandbox mode. Membership plans L1–L14 are currently draft proposals, live payments are turned off, and 1 INR = 1 RMC Coin conversion stays disabled pending legal review.',
  'urgent',
  true,
  'active',
  true
),
(
  '10000000-0000-4000-8000-000000000002',
  'How Watch rewards work',
  'Rewards credit only after server checks and budget confirmation.',
  'Campaign clips only credit rewards once the backend verifies completion requirements, checks your reward cap, and confirms funded campaign budget availability.',
  'important',
  false,
  'active',
  true
)
ON CONFLICT (id) DO NOTHING;
-- <<< END seed.sql

-- >>> BEGIN seed_sample_videos.sql
-- =============================================================================
-- RMC — Real Movie Company
-- Verified Non-Copyrighted (Creative Commons / CC0) Starter Video Seed
-- Run inside Supabase SQL Editor AFTER migrations 0001–0005.
-- Replace or append up to 300 licensed ImageKit video URLs anytime!
-- =============================================================================

INSERT INTO public.campaigns (
  slug, sponsor_name, title, description, category, status,
  reward_per_completion_paise, total_budget_paise, duration_seconds, min_watch_seconds,
  video_url, is_daily_task, is_funded, is_demo
) VALUES
('sintel-open-trailer-hd', 'Blender Foundation (CC BY)', 'Sintel — Fantasy Short Film Trailer', 'Open-license Creative Commons HD movie trailer.', 'Open Cinema', 'active', 0, 0, 20, 15, 'https://media.w3.org/2010/05/sintel/trailer_hd.mp4', true, false, true),
('big-buck-bunny-trailer', 'Blender Foundation (CC BY)', 'Big Buck Bunny — Animation Trailer', 'Open-source animated short trailer.', 'Animation', 'active', 0, 0, 20, 12, 'https://media.w3.org/2010/05/bunny/trailer.mp4', true, false, true),
('elephants-dream-open-film', 'Blender Foundation (CC BY)', 'Elephants Dream — Sci-Fi Short', 'Open-license sci-fi cinema clip.', 'Sci-Fi Cinema', 'active', 0, 0, 20, 15, 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4', true, false, true),
('w3c-open-motion-clip', 'W3C Open Media', 'Cinematic Motion Sample Reel', 'Lightweight open MP4 clip.', 'Short Clip', 'active', 0, 0, 15, 10, 'https://media.w3.org/2010/05/video/movie_300.mp4', true, false, true),
('mdn-cc0-flower-clip', 'MDN CC0 Public Domain', 'Nature Macro — Public Domain Short', 'Fast-loading CC0 public domain clip.', 'Nature', 'active', 0, 0, 12, 8, 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', true, false, true),
('mdn-cc0-friday-clip', 'MDN CC0 Public Domain', 'City Evening — Public Domain Short', 'Public domain short reel.', 'Lifestyle', 'active', 0, 0, 12, 8, 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4', true, false, true),
('big-buck-bunny-full-720p', 'Blender Foundation (CC BY)', 'Big Buck Bunny — HD Feature Clip', 'HD Creative Commons open movie clip.', 'Open Cinema', 'active', 0, 0, 20, 15, 'https://archive.org/download/BigBuckBunny_124/Content/big_buck_bunny_720p_surround.mp4', true, false, true),
('sintel-teaser-clip', 'Blender Foundation (CC BY)', 'Sintel — Action Teaser Cut', 'Creative Commons cinema teaser clip.', 'Open Cinema', 'active', 0, 0, 20, 12, 'https://media.w3.org/2010/05/sintel/trailer.mp4', true, false, true)
ON CONFLICT (slug) DO NOTHING;
-- <<< END seed_sample_videos.sql
