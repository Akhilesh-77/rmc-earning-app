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
