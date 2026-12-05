-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — vision board categories
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0005.
-- ═══════════════════════════════════════════════════════════════════════════

-- The board asks for 4 pictures in each area of life. Items added before this
-- (no category) are treated as "anything goes".
alter table public.vision_items
  add column if not exists category text
  check (category is null or category in ('physical', 'emotional', 'social', 'career', 'looks', 'random'));
