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
CREATE POLICY membership_plans_read_all ON public.membership_plans
  FOR SELECT USING (true);

CREATE POLICY campaigns_read_active ON public.campaigns
  FOR SELECT USING (status = 'active' OR public.is_active_admin(NULL));

CREATE POLICY campaign_assets_read_public ON public.campaign_assets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_assets.campaign_id
        AND (c.status = 'active' OR public.is_active_admin(NULL))
    )
    AND (is_private = false OR public.current_firebase_uid() <> '')
  );

CREATE POLICY campaign_eligibility_read_all ON public.campaign_eligibility
  FOR SELECT USING (true);

CREATE POLICY campaign_tasks_read_active ON public.campaign_tasks
  FOR SELECT USING (is_active = true OR public.is_active_admin(NULL));

CREATE POLICY announcements_read_active ON public.announcements
  FOR SELECT USING (status = 'active' OR public.is_active_admin(NULL));

CREATE POLICY legal_documents_read_active ON public.legal_documents
  FOR SELECT USING (is_active = true OR public.is_active_admin(NULL));

-- Member-owned policies (read own, restricted writes)
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

CREATE POLICY user_preferences_own ON public.user_preferences
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

CREATE POLICY user_sessions_select_own ON public.user_sessions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY auth_identities_select_own ON public.auth_identities
  FOR SELECT USING (user_id = public.current_firebase_uid());

CREATE POLICY memberships_select_own ON public.memberships
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY membership_purchases_select_own ON public.membership_purchases
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY membership_history_select_own ON public.membership_history
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY task_sessions_own ON public.task_sessions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY task_completions_select_own ON public.task_completions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY video_likes_own ON public.video_likes
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

CREATE POLICY saved_videos_own ON public.saved_videos
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

-- Financial tables: SELECT only for owners; all writes strictly server-side (service role / RPC)
CREATE POLICY wallet_accounts_select_own ON public.wallet_accounts
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY reward_ledger_select_own ON public.reward_ledger
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY wallet_ledger_select_own ON public.wallet_ledger
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY payment_intents_select_own ON public.payment_intents
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY payment_transactions_select_own ON public.payment_transactions
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY withdrawal_requests_select_own ON public.withdrawal_requests
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin']));

CREATE POLICY bank_accounts_select_own ON public.bank_accounts
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','finance_admin','compliance_reviewer']));

CREATE POLICY kyc_records_select_own ON public.kyc_records
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','compliance_reviewer']));

CREATE POLICY referral_codes_select_own ON public.referral_codes
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY referral_attributions_select_own ON public.referral_attributions
  FOR SELECT USING (referrer_user_id = public.current_firebase_uid() OR referred_user_id = public.current_firebase_uid() OR public.is_active_admin(NULL));

CREATE POLICY referral_events_select_own ON public.referral_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.referral_attributions ra
      WHERE ra.id = referral_events.attribution_id
        AND (ra.referrer_user_id = public.current_firebase_uid() OR public.is_active_admin(NULL))
    )
  );

CREATE POLICY announcement_reads_own ON public.announcement_reads
  FOR ALL USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT USING (user_id = public.current_firebase_uid());

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE USING (user_id = public.current_firebase_uid())
  WITH CHECK (user_id = public.current_firebase_uid());

CREATE POLICY support_tickets_select_own ON public.support_tickets
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','support_agent']));

CREATE POLICY support_messages_select_own ON public.support_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_messages.ticket_id
        AND (st.user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','support_agent']))
    )
  );

CREATE POLICY legal_acceptances_select_own ON public.legal_acceptances
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin','compliance_reviewer']));

-- Server-only / Admin-only tables (no direct anon/authenticated member access)
CREATE POLICY email_otp_records_deny_client ON public.email_otp_records
  FOR ALL USING (false);

CREATE POLICY admin_users_admin_read ON public.admin_users
  FOR SELECT USING (user_id = public.current_firebase_uid() OR public.is_active_admin(ARRAY['super_admin']));

CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT USING (public.is_active_admin(ARRAY['super_admin','finance_admin','compliance_reviewer']));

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
