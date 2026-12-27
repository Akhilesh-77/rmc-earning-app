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
