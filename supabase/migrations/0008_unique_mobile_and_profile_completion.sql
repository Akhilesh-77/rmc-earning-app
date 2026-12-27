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
