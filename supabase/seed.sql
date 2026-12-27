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
