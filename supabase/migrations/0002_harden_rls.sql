-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — security hardening
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0001.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Parent ownership on child rows ──────────────────────────────────────────
-- 0001 only checked user_id = auth.uid(), so a user could attach rows to a goal
-- or ritual they don't own. Unique constraints like (goal_id, week_start) would
-- then block the real owner's check-ins. Require the parent to be yours too.

drop policy "own rows: insert" on public.milestones;
drop policy "own rows: update" on public.milestones;
create policy "own rows: insert" on public.milestones for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
);
create policy "own rows: update" on public.milestones for update using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
);

drop policy "own rows: insert" on public.milestone_checks;
drop policy "own rows: update" on public.milestone_checks;
create policy "own rows: insert" on public.milestone_checks for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  and (milestone_id is null or exists (select 1 from public.milestones m where m.id = milestone_id and m.user_id = auth.uid()))
);
create policy "own rows: update" on public.milestone_checks for update using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  and (milestone_id is null or exists (select 1 from public.milestones m where m.id = milestone_id and m.user_id = auth.uid()))
);

drop policy "own rows: insert" on public.goal_metric_logs;
drop policy "own rows: update" on public.goal_metric_logs;
create policy "own rows: insert" on public.goal_metric_logs for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
);
create policy "own rows: update" on public.goal_metric_logs for update using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
);

drop policy "own rows: insert" on public.daily_tasks;
drop policy "own rows: update" on public.daily_tasks;
create policy "own rows: insert" on public.daily_tasks for insert with check (
  user_id = auth.uid()
  and (linked_goal_id is null or exists (select 1 from public.goals g where g.id = linked_goal_id and g.user_id = auth.uid()))
);
create policy "own rows: update" on public.daily_tasks for update using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and (linked_goal_id is null or exists (select 1 from public.goals g where g.id = linked_goal_id and g.user_id = auth.uid()))
);

drop policy "own rows: insert" on public.daily_task_logs;
drop policy "own rows: update" on public.daily_task_logs;
create policy "own rows: insert" on public.daily_task_logs for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.daily_tasks t where t.id = task_id and t.user_id = auth.uid())
);
create policy "own rows: update" on public.daily_task_logs for update using (user_id = auth.uid()) with check (
  user_id = auth.uid()
  and exists (select 1 from public.daily_tasks t where t.id = task_id and t.user_id = auth.uid())
);

-- ─── Bound the date-range RPC ────────────────────────────────────────────────
-- Without a cap, a huge range (e.g. year 1 → 9999) makes Postgres generate
-- millions of rows per call.
create or replace function public.daily_completion(p_from date, p_to date)
returns table (day date, total int, done int)
language sql
stable
as $$
  with days as (
    select d::date as day from generate_series(p_from, least(p_to, p_from + 800), interval '1 day') d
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

-- ─── Function exposure ───────────────────────────────────────────────────────
-- Postgres grants EXECUTE to PUBLIC by default; signed-out visitors don't need these.
revoke all on function public.daily_completion(date, date) from public, anon;
revoke all on function public.weekly_consistency(date, date) from public, anon;
revoke all on function public.missed_reasons() from public, anon;
revoke all on function public.normalize_milestones(uuid) from public, anon;
grant execute on function public.daily_completion(date, date) to authenticated;
grant execute on function public.weekly_consistency(date, date) to authenticated;
grant execute on function public.missed_reasons() to authenticated;
grant execute on function public.normalize_milestones(uuid) to authenticated;
