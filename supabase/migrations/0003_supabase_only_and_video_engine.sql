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
