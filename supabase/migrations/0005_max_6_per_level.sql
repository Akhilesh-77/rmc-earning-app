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
