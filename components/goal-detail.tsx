"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Clock, Flag, Gauge, Hash, Layers, Maximize2, Sparkles, Target, TrendingUp, Wand2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { formatNum, goalMilestones, metricProgress, useStore } from "@/lib/store";
import { addDays, daysUntil, formatDayMonth, formatShort } from "@/lib/dates";
import { TAG_COLORS, YEAR_START } from "@/lib/constants";
import { paceStatus } from "@/lib/progress";
import { clarityLabel } from "@/lib/clarity";
import { celebrateBig } from "@/lib/celebrate";
import type { Goal, MetricLog, MilestoneCheck } from "@/lib/types";
import { Button, Callout, Checkbox, cn, Empty, H2, Modal, ProgressBar, PropertyRow, Tag, ToggleBlock } from "@/components/ui/primitives";
import { SectionHeading } from "@/components/ui/help";

export function PaceTag({ pace }: { pace: ReturnType<typeof paceStatus> }) {
  if (!pace) return null;
  const map = { ahead: ["green", "Ahead"], "on-pace": ["blue", "On pace"], behind: ["orange", "Behind"], done: ["green", "Achieved"] } as const;
  const [color, label] = map[pace];
  return <Tag color={color}>{label}</Tag>;
}

export function GoalDetail({ goal, peek = false }: { goal: Goal; peek?: boolean }) {
  const store = useStore();
  const ms = goalMilestones(store.milestones, goal.id);
  const [checks, setChecks] = useState<MilestoneCheck[]>([]);
  const [logs, setLogs] = useState<MetricLog[]>([]);
  const [achieveOpen, setAchieveOpen] = useState(false);
  const [logValue, setLogValue] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("milestone_checks")
      .select("*")
      .eq("goal_id", goal.id)
      .order("week_start", { ascending: false })
      .then(({ data }: { data: MilestoneCheck[] | null }) => setChecks(data ?? []));
    supabase
      .from("goal_metric_logs")
      .select("*")
      .eq("goal_id", goal.id)
      .order("week_start")
      .then(({ data }: { data: MetricLog[] | null }) => setLogs(data ?? []));
  }, [goal.id, store.weekChecks, goal.current_value]);

  const progress = metricProgress(goal);
  const msDone = ms.filter((m) => m.status === "done").length;
  const pace = paceStatus(goal, progress ?? (ms.length ? msDone / ms.length : null), store.today);
  const numeric = goal.metric_direction !== "binary" && goal.baseline_value != null && goal.target_value != null;
  const activeMs = ms.find((m) => m.status === "active");
  const solid = TAG_COLORS[goal.color]?.solid ?? "#2383E2";

  // group checks by week
  const weeks = Array.from(new Set(checks.map((c) => c.week_start)));
  const missed = checks.filter((c) => c.result === "missed");

  return (
    <div className={cn(peek ? "px-8 py-8 md:px-12" : "")}>
      {peek && (
        <div className="mb-6 flex items-center justify-end gap-1">
          <Link href={`/goals/${goal.id}`} className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-sm text-muted hover:bg-hover">
            <Maximize2 className="h-3.5 w-3.5" /> Open as full page
          </Link>
        </div>
      )}
      {peek && (
        <>
          <div className="text-5xl">{goal.icon}</div>
          <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight">{goal.title}</h1>
        </>
      )}

      {/* The goal */}
      {goal.outcome && <p className="mt-4 text-xl font-medium leading-relaxed">{goal.outcome}</p>}
      <div className="mt-5">
        <PropertyRow icon={<Hash className="h-3.5 w-3.5" />} label="Status">
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag color={goal.status === "active" ? "blue" : goal.status === "achieved" ? "green" : "gray"}>{goal.status}</Tag>
            <PaceTag pace={pace} />
          </div>
        </PropertyRow>
        <PropertyRow icon={<Layers className="h-3.5 w-3.5" />} label="Category">
          <Tag color={goal.color}>{goal.category}</Tag>
        </PropertyRow>
        <PropertyRow icon={<CalendarClock className="h-3.5 w-3.5" />} label="Target date">
          {goal.target_date ? (
            <span>
              {formatShort(goal.target_date)}{" "}
              {goal.status === "active" && <span className="text-muted">· {Math.max(0, daysUntil(goal.target_date, store.today))} days left</span>}
            </span>
          ) : (
            <span className="text-faint">Empty</span>
          )}
        </PropertyRow>
        {numeric && (
          <>
            <PropertyRow icon={<TrendingUp className="h-3.5 w-3.5" />} label="Metric">
              {goal.metric_name}
            </PropertyRow>
            <PropertyRow icon={<Gauge className="h-3.5 w-3.5" />} label="Progress">
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  {formatNum(goal.baseline_value)} → <span className="font-medium">{formatNum(goal.current_value ?? goal.baseline_value)}</span> → {formatNum(goal.target_value, goal.metric_unit)}
                </span>
              </div>
              <div className="mt-1.5 flex max-w-[260px] items-center gap-2">
                <ProgressBar value={progress ?? 0} color={solid} />
                <span className="text-xs tabular-nums text-muted">{Math.round((progress ?? 0) * 100)}%</span>
              </div>
            </PropertyRow>
          </>
        )}
        <PropertyRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Done when">
          {goal.definition_of_done || <span className="text-faint">Empty</span>}
        </PropertyRow>
        {(goal.scope_in || goal.scope_out) && (
          <PropertyRow icon={<Target className="h-3.5 w-3.5" />} label="Scope">
            {goal.scope_in && <p>In: {goal.scope_in}</p>}
            {goal.scope_out && <p className="text-muted">Out: {goal.scope_out}</p>}
          </PropertyRow>
        )}
        <PropertyRow icon={<Sparkles className="h-3.5 w-3.5" />} label="Clarity">
          <span>
            {goal.clarity_score}/100 · {clarityLabel(goal.clarity_score)}
          </span>
        </PropertyRow>
      </div>

      {/* Why */}
      {(goal.why || goal.why_deeper || goal.cost_of_not_doing || goal.identity) && (
        <>
          <H2>Why</H2>
          <Callout icon="💡">
            <div className="space-y-2 text-[15px]">
              {goal.why && <p>{goal.why}</p>}
              {goal.why_deeper && <p className="font-medium">{goal.why_deeper}</p>}
              {goal.cost_of_not_doing && <p className="text-sm text-muted">If I don&apos;t: {goal.cost_of_not_doing}</p>}
              {goal.identity && <p className="text-sm text-muted">I become: {goal.identity}</p>}
            </div>
          </Callout>
        </>
      )}

      {/* Boundaries */}
      <SectionHeading
        title="Boundaries"
        help={<p>What you wrote down while sharpening this goal: what you won&apos;t give up for it, what might get in the way, and your plan for when it does (&ldquo;if X happens, then I&apos;ll do Y&rdquo;). Change these with Re-sharpen.</p>}
      />
      <PropertyRow icon={<Flag className="h-3.5 w-3.5" />} label="Won't sacrifice">
        {goal.not_sacrificing || <span className="text-faint">Empty</span>}
      </PropertyRow>
      <PropertyRow icon={<Flag className="h-3.5 w-3.5" />} label="Obstacles">
        {goal.obstacles || <span className="text-faint">Empty</span>}
      </PropertyRow>
      <PropertyRow icon={<Flag className="h-3.5 w-3.5" />} label="If-then plan">
        {goal.if_then_plan || <span className="text-faint">Empty</span>}
      </PropertyRow>
      <PropertyRow icon={<Clock className="h-3.5 w-3.5" />} label="Time · confidence">
        {goal.weekly_time_commitment ?? "—"}h / week · {goal.confidence ?? "—"}/10
      </PropertyRow>

      {/* Milestones */}
      <SectionHeading
        title="Milestones"
        aside={
          <span className="text-sm tabular-nums text-faint">
            {msDone}/{ms.length}
          </span>
        }
        help={
          <>
            <p>The steps toward this goal, done in order. The one marked <span className="text-fg">Now</span> is what your weekly check-ins ask about.</p>
            <p>When you finish it, tick it or tap <span className="text-fg">Mark milestone done</span>, and the next one becomes Now. To add, reorder or set target weeks, use <span className="text-fg">Re-sharpen</span>.</p>
          </>
        }
      />
      <div className="-mx-2">
        {ms.map((m) => (
          <div key={m.id} className={cn("flex items-start gap-2.5 rounded px-2 py-1.5", m.status === "active" && "bg-hover")}>
            <button
              onClick={() => (m.status === "done" ? store.reopenMilestone(m.id) : store.completeMilestone(m.id).then(() => celebrateBig()))}
              className="mt-1"
              aria-label={m.status === "done" ? `Reopen ${m.title}` : `Complete ${m.title}`}
              disabled={goal.status !== "active"}
            >
              <Checkbox checked={m.status === "done"} />
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn(m.status === "done" && "text-faint line-through", m.status === "pending" && "text-muted")}>
                {m.title}
                {m.status === "active" && <span className="ml-2 align-middle text-[11px] font-medium uppercase tracking-wide text-accent">Now</span>}
              </p>
              <p className="text-[13px] text-faint">
                {m.done_when && `Done when ${m.done_when}`}
                {m.target_week && ` · target ${formatDayMonth(m.target_week)}`}
                {m.completed_at && ` · completed ${formatDayMonth(m.completed_at.slice(0, 10))}`}
              </p>
            </div>
          </div>
        ))}
        {ms.length === 0 && <Empty>No milestones yet.</Empty>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {activeMs && goal.status === "active" && (
          <Button variant="outline" size="sm" onClick={() => store.completeMilestone(activeMs.id).then(() => celebrateBig())}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark milestone done
          </Button>
        )}
        <Link href={`/goals/${goal.id}/sharpen`} className="inline-flex h-7 items-center gap-1.5 rounded px-2 text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover">
          <Wand2 className="h-3.5 w-3.5" /> Re-sharpen
        </Link>
        {goal.status === "active" && (
          <Button variant="outline" size="sm" onClick={() => setAchieveOpen(true)}>
            🏆 Mark goal achieved
          </Button>
        )}
        {goal.status === "achieved" && (
          <Button size="sm" onClick={() => store.setGoalStatus(goal.id, "active")}>
            Reopen goal
          </Button>
        )}
      </div>

      {/* Metric chart */}
      {numeric && (
        <section id="metric">
          <SectionHeading
            title={goal.metric_name}
            help={<p>Your number for this goal over time. Log a new value whenever you measure it, or in the weekend check-in. The goal&apos;s progress bar uses your latest value.</p>}
          />
          <MetricChart goal={goal} logs={logs} color={solid} />
          {goal.status === "active" && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="text-muted">Log this week:</span>
              <input type="number" inputMode="decimal" value={logValue} onChange={(e) => setLogValue(e.target.value)} className="input-box w-28 py-1" aria-label={`Log ${goal.metric_name}`} />
              <span className="text-muted">{goal.metric_unit}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={logValue.trim() === "" || Number.isNaN(Number(logValue))}
                onClick={async () => {
                  await store.logMetric(goal.id, Number(logValue));
                  setLogValue("");
                }}
              >
                Save
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Check-in history */}
      <SectionHeading
        title="Check-in history"
        help={<p>Your answers to the Monday, mid-week and weekend check-ins for this goal, week by week: ✓ on track, ✗ missed (with the reason you gave).</p>}
      />
      {weeks.length === 0 ? (
        <Empty>No check-ins yet. They&apos;ll appear here week by week.</Empty>
      ) : (
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-muted">
                <th className="py-1.5 pr-3 font-normal">Week of</th>
                <th className="px-2 py-1.5 text-center font-normal">Start</th>
                <th className="px-2 py-1.5 text-center font-normal">Mid</th>
                <th className="px-2 py-1.5 text-center font-normal">End</th>
                <th className="py-1.5 pl-3 font-normal">Notes</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => {
                const row = checks.filter((c) => c.week_start === w);
                const cell = (t: string) => {
                  const c = row.find((x) => x.check_type === t);
                  if (!c) return <span className="text-faint" aria-label="No check">–</span>;
                  return c.result === "done" ? (
                    <span className="text-[#448361]" aria-label="Done">✓</span>
                  ) : (
                    <span className="text-[#D44C47]" aria-label="Missed">✗</span>
                  );
                };
                return (
                  <tr key={w} className="border-b border-[var(--line)]">
                    <td className="py-1.5 pr-3">{formatDayMonth(w)}</td>
                    <td className="px-2 text-center">{cell("start")}</td>
                    <td className="px-2 text-center">{cell("mid")}</td>
                    <td className="px-2 text-center">{cell("end")}</td>
                    <td className="py-1.5 pl-3 text-muted">
                      {row
                        .filter((c) => c.result === "missed")
                        .map((c) => [c.reason_tag, c.reason].filter(Boolean).join(": "))
                        .join(" · ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {missed.length > 0 && (
        <div className="mt-6">
          <ToggleBlock title={`Missed reasons (${missed.length})`}>
            <ul className="space-y-1 text-sm">
              {missed.map((c) => (
                <li key={c.id} className="text-muted">
                  <span className="text-faint">{formatDayMonth(c.week_start)} · </span>
                  {c.reason_tag && <Tag color="gray" className="mr-1">{c.reason_tag}</Tag>}
                  {c.reason}
                </li>
              ))}
            </ul>
          </ToggleBlock>
        </div>
      )}

      <Modal open={achieveOpen} onClose={() => setAchieveOpen(false)} label="Mark goal achieved" className="max-w-md">
        <AchieveDialog goal={goal} onClose={() => setAchieveOpen(false)} />
      </Modal>
    </div>
  );
}

function AchieveDialog({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const store = useStore();
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="p-6">
      <div className="text-4xl">🏆</div>
      <h2 className="mt-2 text-xl font-semibold">Did you really do it?</h2>
      <p className="mt-2 text-sm text-muted">Your definition of done:</p>
      <p className="mt-1 rounded bg-callout px-3 py-2 text-[15px]">{goal.definition_of_done || goal.outcome || goal.title}</p>
      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" />
        Yes — the definition of done is met, with evidence.
      </label>
      <div className="mt-5 flex gap-2">
        <Button
          variant="primary"
          disabled={!confirmed}
          onClick={async () => {
            const ok = await store.setGoalStatus(goal.id, "achieved");
            if (ok) {
              celebrateBig();
              setTimeout(celebrateBig, 700);
            }
            onClose();
          }}
        >
          Mark achieved
        </Button>
        <Button onClick={onClose}>Not yet</Button>
      </div>
    </div>
  );
}

function MetricChart({ goal, logs, color }: { goal: Goal; logs: MetricLog[]; color: string }) {
  const store = useStore();
  if (goal.baseline_value == null || goal.target_value == null || !goal.target_date) return null;
  const start = goal.start_date < YEAR_START ? YEAR_START : goal.start_date;
  const end = goal.target_date;
  const t0 = Date.parse(start);
  const t1 = Date.parse(end);
  const ideal = (t: number) => goal.baseline_value! + ((goal.target_value! - goal.baseline_value!) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0 || 1))));
  const points = [
    { t: t0, ideal: goal.baseline_value, actual: logs.length ? undefined : goal.baseline_value },
    ...logs.map((l) => ({ t: Date.parse(l.week_start), ideal: Math.round(ideal(Date.parse(l.week_start)) * 100) / 100, actual: Number(l.value) })),
    { t: t1, ideal: goal.target_value, actual: undefined },
  ].sort((a, b) => a.t - b.t);
  if (logs.length) points.unshift({ t: t0 - 1, ideal: goal.baseline_value, actual: goal.baseline_value });
  const todayT = Date.parse(store.today);

  if (!logs.length) {
    return <Empty>No values logged yet. Log one at the end of each week to see if you&apos;re ahead of pace.</Empty>;
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={[t0, t1]} tickFormatter={(t) => formatDayMonth(new Date(t).toISOString().slice(0, 10))} tick={{ fontSize: 11, fill: "rgb(var(--faint))" }} axisLine={false} tickLine={false} />
          <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "rgb(var(--faint))" }} axisLine={false} tickLine={false} width={48} />
          <Tooltip
            contentStyle={{ background: "rgb(var(--bg))", border: "none", borderRadius: 6, boxShadow: "0 0 0 1px rgba(15,15,15,0.05), 0 3px 6px rgba(15,15,15,0.1)", fontSize: 12 }}
            labelFormatter={(t) => formatShort(new Date(Number(t)).toISOString().slice(0, 10))}
            formatter={(v, name) => [`${v} ${goal.metric_unit ?? ""}`, name === "ideal" ? "Ideal pace" : "Actual"]}
          />
          {todayT >= t0 && todayT <= t1 && <ReferenceLine x={todayT} stroke="rgb(var(--faint))" strokeDasharray="2 3" />}
          <Line dataKey="ideal" stroke="rgb(var(--faint))" strokeDasharray="4 4" dot={false} strokeWidth={1.5} isAnimationActive={false} connectNulls />
          <Line dataKey="actual" stroke={color} strokeWidth={2} dot={{ r: 3, fill: color }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
      <p className="mt-1 text-xs text-faint">Dashed line: ideal pace from {formatShort(start)} to {formatShort(addDays(end, 0))}.</p>
    </div>
  );
}
