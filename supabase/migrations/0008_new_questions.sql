-- The "What do I want?" questions were replaced with five new ones. The old keys stay allowed
-- so earlier answers (and their pictures) aren't lost; the app only shows the new five.
alter table public.life_answers drop constraint if exists life_answers_question_check;
alter table public.life_answers add constraint life_answers_question_check check (question in (
  'movie', 'wins', 'leverage', 'lookback', 'why',
  'learn', 'have', 'be', 'do', 'go', 'create', 'contribute', 'experience', 'see', 'try'
));

-- Send everyone back through onboarding (after the name step) to meet the new questions.
update public.profiles set onboarding_completed = false, onboarding_step = 1;
