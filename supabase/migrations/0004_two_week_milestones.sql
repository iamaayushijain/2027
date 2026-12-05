-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — 2-week milestones
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0003.
-- ═══════════════════════════════════════════════════════════════════════════

-- Each goal has 3 mini targets (rows in `milestones`). The target being worked
-- on carries a short "2-week milestone" that the user refreshes every 2 weeks.
-- Weekly check-ins are no longer used; `milestone_checks` stays so old answers
-- remain in data exports.
alter table public.milestones
  add column if not exists focus text not null default '' check (char_length(focus) <= 200),
  add column if not exists focus_set_on date;
