-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — initial schema
-- Run this once in Supabase → SQL Editor (or `supabase db push`).
-- ═══════════════════════════════════════════════════════════════════════════


-- ─── profiles ────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  timezone text not null default 'UTC',
  onboarding_completed boolean not null default false,
  onboarding_step int not null default 0,
  practice_mode boolean not null default false,
  serif boolean not null default false,
  created_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs in with Google for the first time.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── goals ───────────────────────────────────────────────────────────────────
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  -- identity
  title text not null default '' check (char_length(title) <= 120),
  raw_dream text not null default '',
  icon text not null default '🎯',
  color text not null default 'blue'
    check (color in ('default','gray','brown','orange','yellow','green','blue','purple','pink','red')),
  category text not null default 'Other'
    check (category in ('Health','Career','Money','Relationships','Learning','Creative','Mind','Other')),
  -- what exactly
  outcome text not null default '',
  metric_name text,
  metric_unit text,
  metric_direction text not null default 'increase' check (metric_direction in ('increase','decrease','binary')),
  baseline_value numeric,
  target_value numeric,
  current_value numeric,
  definition_of_done text not null default '',
  scope_in text not null default '',
  scope_out text not null default '',
  identity text not null default '',
  -- why & boundaries
  why text not null default '',
  why_deeper text not null default '',
  cost_of_not_doing text not null default '',
  not_sacrificing text not null default '',
  -- reality check
  obstacles text not null default '',
  if_then_plan text not null default '',
  weekly_time_commitment numeric check (weekly_time_commitment between 0 and 80),
  confidence int check (confidence between 1 and 10),
  first_action text not null default '',
  first_action_done boolean not null default false,
  -- timing & status
  start_date date not null default current_date,
  target_date date check (target_date is null or target_date between date '2027-01-01' and date '2027-12-31'),
  clarity_score int not null default 0 check (clarity_score between 0 and 100),
  position int not null default 0,
  status text not null default 'draft' check (status in ('draft','active','achieved','archived')),
  draft_step int not null default 0,
  achieved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id, status, position);

-- Max 10 active goals per user.
create or replace function public.enforce_goal_cap()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status is distinct from 'active') then
    if (select count(*) from public.goals g
        where g.user_id = new.user_id and g.status = 'active' and g.id <> new.id) >= 10 then
      raise exception 'You can have at most 10 active goals.' using errcode = 'check_violation';
    end if;
  end if;
  if new.status = 'achieved' and new.achieved_at is null then
    new.achieved_at := now();
  elsif new.status <> 'achieved' then
    new.achieved_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger goals_cap
  before insert or update on public.goals
  for each row execute function public.enforce_goal_cap();

-- ─── milestones ──────────────────────────────────────────────────────────────
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 200),
  done_when text not null default '',
  position int not null default 0,
  target_week date,
  status text not null default 'pending' check (status in ('pending','active','done')),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index milestones_goal_idx on public.milestones (goal_id, position);

-- Max 10 milestones per goal; keep completed_at in sync with status.
create or replace function public.milestone_before()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.milestones m where m.goal_id = new.goal_id) >= 10 then
      raise exception 'A goal can have at most 10 milestones.' using errcode = 'check_violation';
    end if;
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger milestones_before
  before insert or update on public.milestones
  for each row execute function public.milestone_before();

-- Exactly one active milestone per goal: the first non-done one by position.
create or replace function public.normalize_milestones(p_goal_id uuid)
returns void
language plpgsql
as $$
declare
  first_id uuid;
begin
  select id into first_id
  from public.milestones
  where goal_id = p_goal_id and status <> 'done'
  order by position, created_at
  limit 1;

  update public.milestones
  set status = case when id = first_id then 'active' else 'pending' end
  where goal_id = p_goal_id
    and status <> 'done'
    and status is distinct from (case when id = first_id then 'active' else 'pending' end);
end;
$$;

create or replace function public.milestone_after()
returns trigger
language plpgsql
as $$
begin
  if pg_trigger_depth() > 1 then
    return null;
  end if;
  if tg_op = 'DELETE' then
    perform public.normalize_milestones(old.goal_id);
  else
    perform public.normalize_milestones(new.goal_id);
  end if;
  return null;
end;
$$;

create trigger milestones_after
  after insert or update or delete on public.milestones
  for each row execute function public.milestone_after();

-- ─── milestone checks ────────────────────────────────────────────────────────
create table public.milestone_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  week_start date not null check (extract(isodow from week_start) = 1),
  check_type text not null check (check_type in ('start','mid','end')),
  result text not null check (result in ('done','missed')),
  reason text,
  reason_tag text check (reason_tag is null or reason_tag in ('Time','Energy','Prioritised something else','Unclear next step','Life happened')),
  created_at timestamptz not null default now(),
  unique (goal_id, week_start, check_type),
  check (result = 'done' or coalesce(char_length(trim(reason)), 0) > 0 or reason_tag is not null)
);
create index checks_user_week_idx on public.milestone_checks (user_id, week_start);

-- ─── metric logs ─────────────────────────────────────────────────────────────
create table public.goal_metric_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  week_start date not null,
  value numeric not null,
  note text,
  created_at timestamptz not null default now(),
  unique (goal_id, week_start)
);

create or replace function public.sync_current_value()
returns trigger
language plpgsql
as $$
declare
  gid uuid := coalesce(new.goal_id, old.goal_id);
begin
  update public.goals g
  set current_value = (
    select l.value from public.goal_metric_logs l
    where l.goal_id = gid
    order by l.week_start desc, l.created_at desc
    limit 1
  )
  where g.id = gid;
  return null;
end;
$$;

create trigger metric_logs_sync
  after insert or update or delete on public.goal_metric_logs
  for each row execute function public.sync_current_value();

-- ─── daily rituals ───────────────────────────────────────────────────────────
create table public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 140),
  icon text,
  day_type text not null default 'weekday' check (day_type in ('weekday','weekend','both')),
  linked_goal_id uuid references public.goals (id) on delete set null,
  position int not null default 0,
  is_active boolean not null default true,
  active_from date not null default current_date,
  archived_on date,
  created_at timestamptz not null default now()
);
create index daily_tasks_user_idx on public.daily_tasks (user_id, position);

create or replace function public.daily_task_archive()
returns trigger
language plpgsql
as $$
begin
  if new.is_active = false and old.is_active = true and new.archived_on is null then
    new.archived_on := current_date;
  elsif new.is_active = true then
    new.archived_on := null;
  end if;
  return new;
end;
$$;

create trigger daily_tasks_archive
  before update on public.daily_tasks
  for each row execute function public.daily_task_archive();

create table public.daily_task_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  task_id uuid not null references public.daily_tasks (id) on delete cascade,
  date date not null,
  done boolean not null default true,
  created_at timestamptz not null default now(),
  unique (task_id, date)
);
create index task_logs_user_date_idx on public.daily_task_logs (user_id, date);

-- ─── weekly reflections ──────────────────────────────────────────────────────
create table public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  week_start date not null,
  win text not null default '',
  lesson text not null default '',
  energy int check (energy between 1 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ─── Row Level Security ──────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.milestones enable row level security;
alter table public.milestone_checks enable row level security;
alter table public.goal_metric_logs enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.daily_task_logs enable row level security;
alter table public.weekly_reflections enable row level security;

create policy "own profile: select" on public.profiles for select using (id = auth.uid());
create policy "own profile: update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

do $$
declare
  t text;
begin
  foreach t in array array['goals','milestones','milestone_checks','goal_metric_logs','daily_tasks','daily_task_logs','weekly_reflections']
  loop
    execute format('create policy "own rows: select" on public.%I for select using (user_id = auth.uid())', t);
    execute format('create policy "own rows: insert" on public.%I for insert with check (user_id = auth.uid())', t);
    execute format('create policy "own rows: update" on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy "own rows: delete" on public.%I for delete using (user_id = auth.uid())', t);
  end loop;
end
$$;

-- ─── Visualization RPCs (run as the caller, so RLS applies) ──────────────────

-- Daily ritual completion for each day in a range.
create or replace function public.daily_completion(p_from date, p_to date)
returns table (day date, total int, done int)
language sql
stable
as $$
  with days as (
    select d::date as day from generate_series(p_from, p_to, interval '1 day') d
  )
  select
    days.day,
    count(t.id)::int as total,
    count(l.id) filter (where l.done)::int as done
  from days
  left join public.daily_tasks t
    on t.user_id = auth.uid()
   and t.active_from <= days.day
   and (t.archived_on is null or t.archived_on > days.day)
   and (
     t.day_type = 'both'
     or (t.day_type = 'weekday' and extract(isodow from days.day) between 1 and 5)
     or (t.day_type = 'weekend' and extract(isodow from days.day) in (6, 7))
   )
  left join public.daily_task_logs l
    on l.task_id = t.id and l.date = days.day
  group by days.day
  order by days.day;
$$;

-- Share of milestone checks marked done, per week.
create or replace function public.weekly_consistency(p_from date, p_to date)
returns table (week_start date, total int, done int)
language sql
stable
as $$
  select c.week_start,
         count(*)::int as total,
         count(*) filter (where c.result = 'done')::int as done
  from public.milestone_checks c
  where c.user_id = auth.uid() and c.week_start between p_from and p_to
  group by c.week_start
  order by c.week_start;
$$;

-- What gets in the way: missed checks grouped by reason tag.
create or replace function public.missed_reasons()
returns table (reason_tag text, count int)
language sql
stable
as $$
  select coalesce(c.reason_tag, 'Other') as reason_tag, count(*)::int
  from public.milestone_checks c
  where c.user_id = auth.uid() and c.result = 'missed'
  group by 1
  order by 2 desc;
$$;

-- Delete the signed-in user's account and all their data.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.daily_completion(date, date) to authenticated;
grant execute on function public.weekly_consistency(date, date) to authenticated;
grant execute on function public.missed_reasons() to authenticated;
