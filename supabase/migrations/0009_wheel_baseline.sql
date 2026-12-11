-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — wheel of life "before" snapshot
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0008.
-- ═══════════════════════════════════════════════════════════════════════════

-- During onboarding people score each of the nine areas (1–10) as they feel today, so the
-- end of the year has a before-and-after. Stored as {"body": 6, "mind": 4, …}.
-- The size check keeps the column small; profiles RLS already limits it to the owner.
alter table public.profiles
  add column if not exists wheel_baseline jsonb
  check (wheel_baseline is null or (jsonb_typeof(wheel_baseline) = 'object' and pg_column_size(wheel_baseline) <= 1024));
