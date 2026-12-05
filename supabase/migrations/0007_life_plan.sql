-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — the life plan: "what do I want?", the wheel of life, daily reflections
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0006.
--
-- The earlier goal tables (goals, milestones, milestone_checks, goal_metric_logs,
-- weekly_reflections) are no longer used by the app. They're left in place so
-- nothing is lost and data exports still include them.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── "What do I want?" — one answer (and up to 6 pictures) per question ─────
create table public.life_answers (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  question text not null check (question in ('learn', 'have', 'be', 'do', 'go', 'create', 'contribute', 'experience', 'see', 'try')),
  answer text not null default '' check (char_length(answer) <= 4000),
  image_paths text[] not null default '{}' check (cardinality(image_paths) <= 6),
  updated_at timestamptz not null default now(),
  primary key (user_id, question)
);

-- ─── Wheel of life: a goal for 2027 in each area ────────────────────────────
create table public.wheel_goals (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  area text not null check (area in ('body', 'mind', 'soul', 'mission', 'money', 'growth', 'family', 'friends', 'romance')),
  goal text not null default '' check (char_length(goal) <= 600),
  updated_at timestamptz not null default now(),
  primary key (user_id, area)
);

-- ─── Wheel of life: one row per area per month ──────────────────────────────
-- week1..week4 are satisfaction scores out of 10. goal / why are null until
-- changed for that month; the app then carries the latest earlier value forward.
create table public.wheel_entries (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  month smallint not null check (month between 1 and 12),
  area text not null check (area in ('body', 'mind', 'soul', 'mission', 'money', 'growth', 'family', 'friends', 'romance')),
  week1 smallint check (week1 between 1 and 10),
  week2 smallint check (week2 between 1 and 10),
  week3 smallint check (week3 between 1 and 10),
  week4 smallint check (week4 between 1 and 10),
  feedback text not null default '' check (char_length(feedback) <= 600),
  goal text check (char_length(goal) <= 600),
  why text check (char_length(why) <= 600),
  updated_at timestamptz not null default now(),
  primary key (user_id, month, area)
);

-- ─── Daily reflections: how today felt ─────────────────────────────────────
create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  date date not null,
  mood smallint check (mood between 1 and 5),
  thoughts text not null default '' check (char_length(thoughts) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);
create index reflections_user_date_idx on public.reflections (user_id, date desc);

-- ─── Row Level Security: everyone sees only their own rows ──────────────────
do $$
declare
  t text;
begin
  foreach t in array array['life_answers', 'wheel_goals', 'wheel_entries', 'reflections']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows: select" on public.%I for select using (user_id = auth.uid())', t);
    execute format('create policy "own rows: insert" on public.%I for insert with check (user_id = auth.uid())', t);
    execute format('create policy "own rows: update" on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy "own rows: delete" on public.%I for delete using (user_id = auth.uid())', t);
  end loop;
end
$$;

-- ─── Everyone goes through the new onboarding once ──────────────────────────
update public.profiles set onboarding_completed = false, onboarding_step = 0;
