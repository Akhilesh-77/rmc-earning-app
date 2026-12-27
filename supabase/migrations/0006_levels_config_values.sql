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
