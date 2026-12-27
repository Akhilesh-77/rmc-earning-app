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
