"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { activeMilestone, formatNum, useStore } from "@/lib/store";
import { Page } from "@/components/shell";
import { Button, Callout, Checkbox, cn, Empty, ProgressBar, Skeleton, Tag } from "@/components/ui/primitives";
import { CHECK_LABEL, dailyIndex, daysUntil, diffDays, dueCheckType, formatLong, greeting, openCheckTypes, yearProgress } from "@/lib/dates";
import { REASON_TAGS, YEAR_START } from "@/lib/constants";
import { celebrateSmall } from "@/lib/celebrate";
import { computeStreaks } from "@/lib/progress";
import { useDailyCompletion, useStatsStart } from "@/lib/use-completion";
import { RitualsEditor } from "@/components/rituals-editor";
import { PageGuide, SectionHeading } from "@/components/ui/help";
import { useToast } from "@/components/ui/toast";
import type { CheckType, Goal, Milestone } from "@/lib/types";

export default function TodayPage() {
  const store = useStore();
  const toast = useToast();
  const { today, loggingActive } = store;
  const statsFrom = useStatsStart();
  const days = useDailyCompletion(statsFrom, today);
  const streak = useMemo(() => (days ? computeStreaks(days, today) : { current: 0, longest: 0 }), [days, today]);

  const doneIds = new Set(store.weekLogs.filter((l) => l.date === today && l.done).map((l) => l.task_id));
  const tasks = store.todaysTasks;
  const doneCount = tasks.filter((t) => doneIds.has(t.id)).length;

  // Celebrate when all of today's rituals become done.
  const prevAll = useRef<boolean | null>(null);
  const allRitualsDone = tasks.length > 0 && doneCount === tasks.length;
  useEffect(() => {
    if (store.loading) return;
    if (prevAll.current === false && allRitualsDone) celebrateSmall();
    prevAll.current = allRitualsDone;
  }, [allRitualsDone, store.loading]);

  // 1–9 toggles rituals
  useEffect(() => {
    if (!loggingActive) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 9 && tasks[n - 1]) store.toggleTask(tasks[n - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tasks, loggingActive, store]);

  // Check-ins: for each active goal with an active milestone, the earliest open check not yet done.
  const open = openCheckTypes(today);
  const pendingChecks = store.activeGoals
    .map((g) => {
      const m = activeMilestone(store.milestones, g.id);
      const done = store.weekChecks.filter((c) => c.goal_id === g.id);
      const next = open.find((t) => !done.some((c) => c.check_type === t));
      return m && next ? { goal: g, milestone: m, type: next } : null;
    })
    .filter(Boolean) as { goal: Goal; milestone: Milestone; type: CheckType }[];

  const firstActions = store.activeGoals.filter(
    (g) => g.first_action.trim() && !g.first_action_done && diffDays(today, g.created_at.slice(0, 10) < YEAR_START && today >= YEAR_START ? YEAR_START : g.created_at.slice(0, 10)) < 14
  );

  const weekChecksDone = store.weekChecks.filter((c) => c.result === "done").length;
  const weekChecksTotal = store.activeGoals.length * open.length;

  const goalsWithWhy = store.activeGoals.filter((g) => g.why_deeper || g.why || g.outcome);
  const whyGoal = goalsWithWhy[dailyIndex(today, goalsWithWhy.length)];

  const endDoneForAll = store.activeGoals.length > 0 && store.activeGoals.every((g) => store.weekChecks.some((c) => c.goal_id === g.id && c.check_type === "end"));
  const name = store.profile?.display_name?.split(" ")[0];
  const pre2027 = today < YEAR_START;

  const everythingDone = loggingActive && (tasks.length === 0 || allRitualsDone) && pendingChecks.length === 0 && firstActions.length === 0 && (tasks.length > 0 || store.activeGoals.length > 0);

  if (store.loading) return <TodaySkeleton />;

  return (
    <Page
      icon="📅"
      title={formatLong(today)}
      properties={
        <div className="space-y-0.5 text-sm">
          <Prop label="2027">
            <div className="flex w-full max-w-[220px] items-center gap-2">
              <ProgressBar value={yearProgress(today)} />
              <span className="shrink-0 tabular-nums text-muted">{Math.round(yearProgress(today) * 100)}%</span>
            </div>
          </Prop>
          <Prop label="Streak">
            <span className="tabular-nums">{streak.current > 0 ? `🔥 ${streak.current} day${streak.current === 1 ? "" : "s"}` : <span className="text-faint">Start today</span>}</span>
          </Prop>
          {tasks.length > 0 && (
            <Prop label="Today">
              <span className="tabular-nums">
                {doneCount}/{tasks.length} rituals
              </span>
            </Prop>
          )}
        </div>
      }
    >
      <p className="mb-2 mt-2 text-muted">
        {greeting(store.profile?.timezone ?? "UTC")}
        {name ? `, ${name}` : ""}.
      </p>

      <PageGuide>
        <p>This is your daily page. Each day you:</p>
        <ul className="list-disc space-y-0.5 pl-5">
          <li>tick off your <span className="text-fg">rituals</span>, the small habits you want to do every day;</li>
          <li>answer a quick <span className="text-fg">check-in</span> for each goal on Monday, mid-week and at the weekend;</li>
          <li>see a reminder of <span className="text-fg">why</span> one of your goals matters to you.</li>
        </ul>
        {pre2027 && <p>Ticking and check-ins open on 1 January 2027. Until then, set up your goals and rituals, or turn on Practice week to try everything now.</p>}
      </PageGuide>

      {pre2027 && !loggingActive && (
        <Callout icon="⏳" className="mt-4">
          <p className="font-medium">2027 begins in {daysUntil(YEAR_START, today)} days</p>
          <p className="mt-0.5 text-sm text-muted">
            Logging starts on 1 January. Until then, use the time to sharpen your goals — or turn on <span className="text-fg">Practice week</span> in Settings → General to try it out now.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => store.updateProfile({ practice_mode: true })}>
              🧪 Try it now with Practice week
            </Button>
            <Link href="/goals" className="rounded px-2 py-1 text-sm shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover">
              Review my goals
            </Link>
          </div>
        </Callout>
      )}
      {pre2027 && loggingActive && (
        <Callout icon="🧪" className="mt-4">
          <p className="text-sm">
            <span className="font-medium">Practice mode.</span> <span className="text-muted">Everything you log now counts as practice. 2027 begins in {daysUntil(YEAR_START, today)} days.</span>
          </p>
        </Callout>
      )}

      {everythingDone ? (
        <Callout icon="✨" className="mt-6 animate-slide-up">
          <p className="font-medium">All done for today</p>
          <p className="mt-0.5 text-sm text-muted">
            This week: {weekChecksDone} of {weekChecksTotal} check-ins ✓{streak.current > 1 ? ` · ${streak.current}-day streak` : ""}. See you tomorrow.
          </p>
        </Callout>
      ) : null}

      {/* Rituals */}
      <section id="rituals">
        {(!everythingDone || tasks.length > 0) && (
          <SectionHeading
            title="Today's rituals"
            aside={tasks.length > 0 && <span className="text-sm tabular-nums text-faint">{doneCount}/{tasks.length}</span>}
            help={
              <>
                <p>Small things you want to do every day, like drinking water. Tap one to tick it off, and tap again to undo. You can also press 1–9 on your keyboard.</p>
                <p>A day counts towards your streak when you tick at least 70% of that day&apos;s rituals. Add or change rituals in Settings → Daily rituals.</p>
                {!loggingActive && <p className="text-fg">You can&apos;t tick them yet: ticking opens on 1 January 2027. Turn on Practice week to try it now.</p>}
              </>
            }
          />
        )}
        {tasks.length === 0 ? (
          store.tasks.filter((t) => t.is_active).length === 0 ? (
            <div>
              <Empty>No rituals yet — add the small things you want to do every day.</Empty>
              <RitualsEditor />
            </div>
          ) : (
            <Empty>Nothing scheduled for today. Enjoy it.</Empty>
          )
        ) : (
          <div className="-mx-2">
            {tasks.map((t, i) => {
              const done = doneIds.has(t.id);
              const goal = store.goals.find((g) => g.id === t.linked_goal_id);
              return (
                <button
                  key={t.id}
                  aria-disabled={!loggingActive}
                  onClick={() =>
                    loggingActive
                      ? store.toggleTask(t.id)
                      : toast.show("Rituals open on 1 January 2027.", {
                          action: { label: "Try Practice week", onClick: () => store.updateProfile({ practice_mode: true }) },
                        })
                  }
                  className={cn("group flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left transition-colors hover:bg-hover", !loggingActive && "cursor-default opacity-60")}
                  aria-pressed={done}
                >
                  <Checkbox checked={done} />
                  <span className={cn("flex-1 transition-colors", done && "text-faint line-through")}>{t.title}</span>
                  {goal && (
                    <Tag color={goal.color} className="hidden max-w-[160px] sm:inline-flex">
                      {goal.icon} {goal.title}
                    </Tag>
                  )}
                  {i < 9 && loggingActive && <kbd className="hidden text-[11px] text-faint opacity-0 group-hover:opacity-100 md:inline">{i + 1}</kbd>}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* First actions */}
      {firstActions.length > 0 && (
        <section>
          <SectionHeading
            title="First steps"
            help={<p>The first small action you planned for each new goal. Tick it once you&apos;ve done it. It disappears after you tick it, or two weeks after the goal starts.</p>}
          />
          <div className="-mx-2">
            {firstActions.map((g) => (
              <button key={g.id} onClick={() => store.markFirstActionDone(g.id, true)} className="flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left hover:bg-hover">
                <Checkbox checked={false} />
                <span className="flex-1">{g.first_action}</span>
                <Tag color={g.color} className="hidden sm:inline-flex">
                  {g.icon} {g.title}
                </Tag>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Milestone check-in */}
      {loggingActive && pendingChecks.length > 0 && (
        <section id="checkin">
          <SectionHeading
            title="Milestone check-in"
            help={
              <>
                <p>Each goal works on one milestone at a time (marked &ldquo;Now&rdquo; on the goal page). Three times a week you say whether you&apos;re on track with it: Monday (start), Wednesday or Thursday (mid-week) and the weekend (end).</p>
                <p>Tap ✓ if it went well or ✗ if not. If you choose ✗, pick a reason; reasons show up on the Progress page. Missed one earlier in the week? You can still answer it until Sunday. The weekend check-in also asks for your latest number, such as your weight.</p>
              </>
            }
          />
          <p className="-mt-1 mb-3 text-sm text-muted">One tap per goal. Honest answers make the charts worth looking at.</p>
          <div className="divide-y divide-[var(--line)] rounded-md shadow-[inset_0_0_0_1px_var(--line)]">
            {pendingChecks.map((p) => (
              <CheckRow key={p.goal.id} goal={p.goal} milestone={p.milestone} type={p.type} isCatchUp={dueCheckType(today) !== p.type} />
            ))}
          </div>
        </section>
      )}

      {/* Weekly reflection prompt */}
      {loggingActive && endDoneForAll && (
        <ReflectionNudge />
      )}

      {/* Remember why */}
      {whyGoal && (
        <section>
          <SectionHeading
            title="Remember why"
            help={<p>The reason you wrote down when you set up a goal. It shows a different goal each day, to keep you motivated.</p>}
          />
          <Callout icon="💡">
            <p className="font-semibold leading-snug">{whyGoal.outcome || whyGoal.title}</p>
            {(whyGoal.why_deeper || whyGoal.why) && <p className="mt-1.5 text-[15px]">{whyGoal.why_deeper || whyGoal.why}</p>}
            {whyGoal.not_sacrificing && <p className="mt-2 text-sm text-muted">Without sacrificing: {whyGoal.not_sacrificing}</p>}
            <Link href={`/goals/${whyGoal.id}`} className="mt-2 inline-block text-xs text-faint hover:underline">
              {whyGoal.icon} {whyGoal.title}
            </Link>
          </Callout>
        </section>
      )}

      {store.activeGoals.length === 0 && (
        <Callout icon="🎯" className="mt-8">
          <p className="font-medium">No active goals yet</p>
          <p className="mt-0.5 text-sm text-muted">Sharpen your first goal — it takes about 10 minutes.</p>
          <Link href="/goals/new" className="mt-2 inline-block rounded bg-accent px-3 py-1 text-sm font-medium text-white">
            New goal
          </Link>
        </Callout>
      )}

      <p className="mt-16 hidden text-xs text-faint md:block">Tip: press 1–9 to tick rituals, ⌘K to search, ? for shortcuts.</p>
    </Page>
  );
}

function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[28px] items-center gap-2">
      <span className="w-20 shrink-0 text-muted">{label}</span>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}

function CheckRow({ goal, milestone, type, isCatchUp }: { goal: Goal; milestone: Milestone; type: CheckType; isCatchUp: boolean }) {
  const store = useStore();
  const [missing, setMissing] = useState(false);
  const [reason, setReason] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [metric, setMetric] = useState<string>(goal.current_value != null ? String(goal.current_value) : "");
  const [busy, setBusy] = useState(false);
  const numeric = goal.metric_direction !== "binary" && !!goal.metric_name;
  const showMetric = type === "end" && numeric;

  const submit = async (result: "done" | "missed") => {
    setBusy(true);
    if (showMetric && metric.trim() !== "" && !Number.isNaN(Number(metric))) {
      await store.logMetric(goal.id, Number(metric));
    }
    await store.recordCheck({ goal_id: goal.id, milestone_id: milestone.id, check_type: type, result, reason, reason_tag: tag });
    setBusy(false);
  };

  return (
    <div className="px-3 py-3 animate-slide-up">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Tag color={goal.color}>
              {goal.icon} {goal.title}
            </Tag>
            <span className="text-xs text-faint">
              {CHECK_LABEL[type].name}
              {isCatchUp ? " · catch-up" : ""}
            </span>
          </div>
          <p className="mt-1 text-[15px]">{milestone.title}</p>
          {milestone.done_when && <p className="text-[13px] text-faint">Done when {milestone.done_when}</p>}
          <p className="mt-1 text-sm text-muted">{CHECK_LABEL[type].question}</p>
        </div>
        {!missing && (
          <div className="flex shrink-0 gap-1.5">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => submit("done")} aria-label={`Done: ${goal.title}`}>
              <Check className="h-3.5 w-3.5 text-[#448361]" strokeWidth={2.5} /> Done
            </Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setMissing(true)} aria-label={`Missed: ${goal.title}`}>
              <X className="h-3.5 w-3.5 text-[#D44C47]" strokeWidth={2.5} /> Missed
            </Button>
          </div>
        )}
      </div>

      {showMetric && !missing && (
        <label className="mt-2 flex items-center gap-2 text-sm text-muted">
          Current {goal.metric_name}:
          <input
            type="number"
            inputMode="decimal"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            className="input-box w-28 py-1"
            aria-label={`Current ${goal.metric_name}`}
          />
          <span>{goal.metric_unit}</span>
          <span className="text-faint">(target {formatNum(goal.target_value, goal.metric_unit)})</span>
        </label>
      )}

      {missing && (
        <div className="mt-3 animate-fade-in space-y-2 rounded bg-callout p-3">
          <p className="text-sm font-medium">What got in the way?</p>
          <div className="flex flex-wrap gap-1.5">
            {REASON_TAGS.map((r) => (
              <button
                key={r}
                onClick={() => setTag(tag === r ? null : r)}
                className={cn("rounded-[3px] px-2 py-0.5 text-[13px]", tag === r ? "bg-accent/15 text-accent" : "bg-bg text-muted hover:bg-hover")}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (reason.trim() || tag) && submit("missed")}
            placeholder="A few words, for future you"
            className="input-box"
          />
          {showMetric && (
            <label className="flex items-center gap-2 text-sm text-muted">
              Current {goal.metric_name}:
              <input type="number" inputMode="decimal" value={metric} onChange={(e) => setMetric(e.target.value)} className="input-box w-28 py-1" />
              {goal.metric_unit}
            </label>
          )}
          <div className="flex gap-1.5">
            <Button size="sm" variant="primary" disabled={busy || (!reason.trim() && !tag)} onClick={() => submit("missed")}>
              Save
            </Button>
            <Button size="sm" onClick={() => setMissing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReflectionNudge() {
  const store = useStore();
  const [has, setHas] = useState<boolean | null>(null);
  useEffect(() => {
    import("@/lib/supabase/client").then(({ createClient }) =>
      createClient()
        .from("weekly_reflections")
        .select("id")
        .eq("week_start", store.week)
        .maybeSingle()
        .then(({ data }: { data: { id: string } | null }) => setHas(!!data))
    );
  }, [store.week]);
  if (has !== false) return null;
  return (
    <Callout icon="📝" className="mt-6">
      <p className="font-medium">Week done. Two minutes to reflect?</p>
      <p className="mt-0.5 text-sm text-muted">Biggest win, one lesson, and your energy. Totally optional.</p>
      <Link href="/review" className="mt-2 inline-block rounded px-2 py-1 text-sm shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover">
        Reflect on this week
      </Link>
    </Callout>
  );
}

function TodaySkeleton() {
  return (
    <div className="mx-auto max-w-[900px] px-6 pt-20 md:px-24">
      <Skeleton className="h-16 w-16" />
      <Skeleton className="mt-4 h-10 w-72" />
      <Skeleton className="mt-4 h-4 w-56" />
      <Skeleton className="mt-2 h-4 w-40" />
      <Skeleton className="mt-10 h-6 w-48" />
      <div className="mt-4 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-5 w-full max-w-md" />
        ))}
      </div>
    </div>
  );
}
