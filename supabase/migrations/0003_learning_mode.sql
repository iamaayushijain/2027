-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — learning mode
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0002.
-- ═══════════════════════════════════════════════════════════════════════════

-- When on, pages show "how this works" explanations. On by default so new
-- users get guided; they can switch it off in Settings → General.
alter table public.profiles add column if not exists learning_mode boolean not null default true;
