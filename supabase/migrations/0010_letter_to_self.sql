-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — the letter to your future self
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0009.
-- ═══════════════════════════════════════════════════════════════════════════

-- Onboarding now asks for one letter instead of five questions. It's stored as one more
-- life_answers row, question = 'letter'. The old keys stay allowed so earlier answers survive.
alter table public.life_answers drop constraint if exists life_answers_question_check;
alter table public.life_answers add constraint life_answers_question_check check (question in (
  'letter',
  'movie', 'wins', 'leverage', 'lookback', 'why',
  'learn', 'have', 'be', 'do', 'go', 'create', 'contribute', 'experience', 'see', 'try'
));

-- The onboarding steps were renumbered (name, welcome, wheel, letter, rituals, done), so
-- anyone midway through goes back to the welcome screen. Finished users are untouched.
update public.profiles set onboarding_step = least(onboarding_step, 1) where not onboarding_completed;
