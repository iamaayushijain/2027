"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { goalMilestones, metricProgress, useStore } from "@/lib/store";
import { Page } from "@/components/shell";
import { PaceTag } from "@/components/goal-detail";
import { Divider, Empty, ProgressBar, useIsDark } from "@/components/ui/primitives";
import { addDays, daysUntil, diffDays, eachDay, formatDayMonth, formatShort, isoDow } from "@/lib/dates";
import { TAG_COLORS, YEAR_END, YEAR_START } from "@/lib/constants";
import { computeStreaks, paceStatus } from "@/lib/progress";
import { useDailyCompletion, useStatsStart } from "@/lib/use-completion";
import { PageGuide, SectionHeading } from "@/components/ui/help";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function ProgressPage() {
  const store = useStore();
  const { today } = store;
  const statsFrom = useStatsStart();
  const streakDays = useDailyCompletion(statsFrom, today);
  const yearDays = useDailyCompletion(YEAR_START, YEAR_END);
  const [weekly, setWeekly] = useState<{ week_start: string; total: number; done: number }[]>([]);
  const [reasons, setReasons] = useState<{ reason_tag: string; count: number }[]>([]);
  const [checksDone, setChecksDone] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    // include practice weeks before 2027 too
    supabase.rpc("weekly_consistency", { p_from: addDays(YEAR_START, -60), p_to: YEAR_END }).then(({ data }: { data: { week_start: string; total: number; done: number }[] | null }) => {
      const rows = (data ?? []).map((r) => ({ ...r, week_start: String(r.week_start).slice(0, 10) }));
      setWeekly(rows);
      setChecksDone(rows.reduce((s, r) => s + r.done, 0));
    });
    supabase.rpc("missed_reasons").then(({ data }: { data: { reason_tag: string; count: number }[] | null }) => setReasons(data ?? []));
  }, [store.weekChecks]);

  const streak = useMemo(() => (streakDays ? computeStreaks(streakDays, today) : { current: 0, longest: 0 }), [streakDays, today]);
  const bestWeek = weekly.reduce<{ week_start: string; pct: number } | null>((best, w) => {
    const pct = w.total ? w.done / w.total : 0;
    return !best || pct > best.pct ? { week_start: w.week_start, pct } : best;
  }, null);

  const goals = store.goals.filter((g) => g.status !== "archived");

  return (
    <Page icon="📈" title="Progress" wide>
      <p className="-mt-1 text-muted">Every check-in you make shows up here. Honest data, slowly filling a year.</p>

      <PageGuide>
        <p>This page fills up by itself as you use the Today page. You don&apos;t need to enter anything here.</p>
        <p>Ticking rituals builds your streaks and the year calendar. Answering check-ins builds the weekly chart and the &ldquo;What gets in the way&rdquo; list. Logging your numbers moves the goal progress bars. Until you start logging, most sections stay empty.</p>
      </PageGuide>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Current streak" value={streak.current} unit={streak.current === 1 ? "day" : "days"} icon="🔥" />
        <Stat label="Longest streak" value={streak.longest} unit={streak.longest === 1 ? "day" : "days"} icon="🏔️" />
        <Stat label="Best week" value={bestWeek ? Math.round(bestWeek.pct * 100) : 0} unit="%" icon="⭐" sub={bestWeek ? `week of ${formatDayMonth(bestWeek.week_start)}` : undefined} />
        <Stat label="Check-ins done" value={checksDone} unit="✓" icon="✅" />
      </div>

      <SectionHeading
        title="2027 at a glance"
        help={<p>One square per day of 2027. The darker the square, the more of that day&apos;s rituals you ticked. Your streak counts days in a row where you ticked at least 70% of them.</p>}
      />
      <Heatmap days={yearDays ?? []} today={today} />

      <Divider />
      <SectionHeading
        className="mt-0"
        title="Goals"
        help={
          <>
            <p><span className="text-fg">Days left</span>: days until the goal&apos;s target date.</p>
            <p><span className="text-fg">Milestones</span>: how many of the goal&apos;s steps are done. Mark a milestone done on the goal&apos;s page.</p>
            <p><span className="text-fg">The second bar</span> (for example &ldquo;body weight&rdquo;): how far you are from your starting number to your target. It moves when you log a new number in the weekend check-in or on the goal&apos;s page.</p>
            <p>Once 2027 starts, a tag shows if you&apos;re <span className="text-fg">ahead</span>, <span className="text-fg">on pace</span> or <span className="text-fg">behind</span>: your progress compared with how much time has passed.</p>
          </>
        }
      />
      {goals.length === 0 ? (
        <Empty>No goals yet.</Empty>
      ) : (
        <div className="divide-y divide-[var(--line)]">
          {goals.map((g) => {
            const ms = goalMilestones(store.milestones, g.id);
            const msDone = ms.filter((m) => m.status === "done").length;
            const msP = ms.length ? msDone / ms.length : 0;
            const mP = metricProgress(g);
            const c = TAG_COLORS[g.color];
            return (
              <div key={g.id} className="grid grid-cols-1 items-center gap-2 py-3 md:grid-cols-[minmax(0,1.4fr)_1fr_1fr_auto]">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xl">{g.icon}</span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{g.title}</p>
                    <p className="text-xs text-muted">{g.status === "achieved" ? "Achieved 🏆" : g.target_date ? `${Math.max(0, daysUntil(g.target_date, today))} days left` : "No date"}</p>
                  </div>
                </div>
                <Meter label="Milestones" value={msP} text={`${msDone}/${ms.length}`} color={c.solid} />
                {mP != null ? <Meter label={g.metric_name ?? "Metric"} value={mP} text={`${Math.round(mP * 100)}%`} color={c.solid} /> : <div className="hidden md:block" />}
                <div className="md:text-right">
                  <PaceTag pace={paceStatus(g, mP ?? msP, today)} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Divider />
      <SectionHeading
        className="mt-0"
        title="Weekly consistency"
        help={<p>Each bar is one week: the share of your check-ins (Monday, mid-week, weekend) that you answered ✓. The line is the average of the last 4 weeks, so you can see whether you&apos;re improving overall.</p>}
      />
      <WeeklyChart rows={weekly} />

      <Divider />
      <SectionHeading
        className="mt-0"
        title="Your 2027 timeline"
        help={<p>Each goal is a bar from its start to its target date (🏁). Milestones appear as dots: ● done, ○ planned. A milestone only gets a dot once it has a target week, which you can set with Re-sharpen on the goal&apos;s page. The red line is today.</p>}
      />
      <Timeline />

      <Divider />
      <SectionHeading
        className="mt-0"
        title="What gets in the way"
        help={<p>When you answer ✗ in a check-in, you pick a reason, such as Time or Energy. This counts them so you can spot your most common blocker. If it&apos;s often &ldquo;Unclear next step&rdquo;, try making that milestone more specific.</p>}
      />
      {reasons.length === 0 ? (
        <Empty>Nothing yet. When you miss a check-in, the reasons collect here so you can spot patterns.</Empty>
      ) : (
        <div className="max-w-xl space-y-2">
          {reasons.map((r) => {
            const max = reasons[0].count;
            return (
              <div key={r.reason_tag} className="group grid grid-cols-[150px_1fr_32px] items-center gap-3 text-sm" title={`${r.reason_tag}: ${r.count}`}>
                <span className="truncate text-muted">{r.reason_tag}</span>
                <div className="h-4 rounded-r-[4px] bg-[#D9730D]/70 transition-opacity group-hover:opacity-100" style={{ width: `${(r.count / max) * 100}%`, minWidth: 4 }} />
                <span className="tabular-nums text-muted">{r.count}</span>
              </div>
            );
          })}
        </div>
      )}
    </Page>
  );
}

function Stat({ label, value, unit, icon, sub }: { label: string; value: number; unit: string; icon: string; sub?: string }) {
  return (
    <div className="rounded-md bg-callout px-4 py-3">
      <p className="text-xs text-muted">
        {icon} {label}
      </p>
      <p className="mt-1 text-[28px] font-semibold leading-tight tabular-nums">
        {value}
        <span className="ml-1 text-sm font-normal text-muted">{unit}</span>
      </p>
      {sub && <p className="text-xs text-faint">{sub}</p>}
    </div>
  );
}

function Meter({ label, value, text, color }: { label: string; value: number; text: string; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-muted">
        <span className="truncate">{label}</span>
        <span className="tabular-nums">{text}</span>
      </div>
      <ProgressBar value={value} color={color} />
    </div>
  );
}

/* ── Heatmap: Jan–Dec 2027, one cell per day, single-hue scale ─────────────── */
function Heatmap({ days, today }: { days: { day: string; total: number; done: number }[]; today: string }) {
  const dark = useIsDark();
  const [hover, setHover] = useState<{ day: string; text: string; x: number; y: number } | null>(null);
  const map = new Map(days.map((d) => [d.day, d]));
  const first = YEAR_START;
  const gridStart = addDays(first, 1 - isoDow(first)); // Monday on/before Jan 1
  const all = eachDay(gridStart, YEAR_END);
  const weeks: string[][] = [];
  for (let i = 0; i < all.length; i += 7) weeks.push(all.slice(i, i + 7));

  // accent blue, light → dark (no data / future = neutral)
  const steps = dark ? ["#1E3A55", "#1F5A8C", "#2A7AC0", "#58A6EE"] : ["#CFE4F8", "#93C3EE", "#4D9BE3", "#1F6FC0"];
  const color = (d: string) => {
    const s = map.get(d);
    if (d < YEAR_START || d > YEAR_END) return "transparent";
    if (d > today || !s || s.total === 0) return "var(--hover)";
    const p = s.done / s.total;
    if (p === 0) return "var(--pressed)";
    return steps[Math.min(3, Math.floor(p * 4 - 0.0001))];
  };

  return (
    <div className="relative">
      <div className="scrollbar-thin overflow-x-auto pb-2">
        <div className="inline-flex flex-col gap-1">
          <div className="ml-7 flex gap-[3px] text-[10px] text-faint">
            {weeks.map((w, i) => {
              const firstOfMonth = w.find((d) => d.endsWith("-01") && d >= YEAR_START);
              return (
                <span key={i} className="w-[12px] overflow-visible whitespace-nowrap">
                  {firstOfMonth ? MONTHS[Number(firstOfMonth.slice(5, 7)) - 1] : ""}
                </span>
              );
            })}
          </div>
          <div className="flex gap-[3px]">
            <div className="flex w-6 flex-col gap-[3px] text-[10px] leading-[12px] text-faint">
              {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((l, i) => (
                <span key={i} className="h-[12px]">
                  {l}
                </span>
              ))}
            </div>
            {weeks.map((w, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {w.map((d) => {
                  const s = map.get(d);
                  const inYear = d >= YEAR_START && d <= YEAR_END;
                  return (
                    <div
                      key={d}
                      className="h-[12px] w-[12px] rounded-[3px]"
                      style={{ background: color(d), outline: d === today ? "1.5px solid rgb(var(--fg) / 0.6)" : undefined }}
                      onMouseEnter={(e) => {
                        if (!inYear) return;
                        const r = (e.target as HTMLElement).getBoundingClientRect();
                        const parent = (e.currentTarget.closest(".relative") as HTMLElement).getBoundingClientRect();
                        setHover({
                          day: d,
                          text: d > today ? "Upcoming" : s && s.total ? `${s.done}/${s.total} rituals (${Math.round((s.done / s.total) * 100)}%)` : "Nothing scheduled",
                          x: r.left - parent.left + 6,
                          y: r.top - parent.top,
                        });
                      }}
                      onMouseLeave={() => setHover(null)}
                      aria-label={inYear ? `${d}: ${s ? `${s.done} of ${s.total}` : "no data"}` : undefined}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {hover && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-[#2F2F2F] px-2 py-1 text-xs text-white shadow-pop" style={{ left: hover.x, top: hover.y - 6 }}>
          <span className="font-medium">{formatShort(hover.day)}</span> · {hover.text}
        </div>
      )}
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-faint">
        <span>Less</span>
        {["var(--pressed)", ...steps].map((c) => (
          <span key={c} className="h-[10px] w-[10px] rounded-[2px]" style={{ background: c }} />
        ))}
        <span>More</span>
        <span className="ml-3">Based on daily rituals completed.</span>
      </div>
    </div>
  );
}

/* ── Weekly consistency: bars + 4-week moving average ─────────────────────── */
function WeeklyChart({ rows }: { rows: { week_start: string; total: number; done: number }[] }) {
  if (rows.length === 0) return <Empty>No check-ins yet. After your first week, a bar appears here.</Empty>;
  const data = rows.map((r, i) => {
    const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
    const window = rows.slice(Math.max(0, i - 3), i + 1);
    const avg = Math.round((window.reduce((s, w) => s + (w.total ? w.done / w.total : 0), 0) / window.length) * 100);
    return { week: formatDayMonth(r.week_start), pct, avg, detail: `${r.done}/${r.total}` };
  });
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: "rgb(var(--faint))" }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "rgb(var(--faint))" }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: "var(--hover)" }}
            contentStyle={{ background: "rgb(var(--bg))", border: "none", borderRadius: 6, boxShadow: "0 0 0 1px rgba(15,15,15,0.05), 0 3px 6px rgba(15,15,15,0.1)", fontSize: 12 }}
            formatter={(v, name, item) => (name === "pct" ? [`${v}% (${(item?.payload as { detail?: string } | undefined)?.detail ?? ""})`, "This week"] : [`${v}%`, "4-week avg"])}
          />
          <Bar dataKey="pct" fill="rgb(var(--accent))" fillOpacity={0.75} radius={[4, 4, 0, 0]} maxBarSize={18} />
          <Line dataKey="avg" stroke="rgb(var(--fg))" strokeOpacity={0.55} strokeWidth={2} dot={false} type="monotone" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Timeline: one row per goal across 2027 ───────────────────────────────── */
function Timeline() {
  const store = useStore();
  const goals = store.goals.filter((g) => g.status !== "archived" && g.target_date);
  const total = diffDays(YEAR_END, YEAR_START) + 1;
  const pos = (d: string) => (Math.max(0, Math.min(total, diffDays(d < YEAR_START ? YEAR_START : d > YEAR_END ? YEAR_END : d, YEAR_START))) / total) * 100;
  const todayPos = store.today >= YEAR_START && store.today <= YEAR_END ? pos(store.today) : null;

  if (!goals.length) return <Empty>Goals with target dates appear here.</Empty>;

  return (
    <div className="scrollbar-thin overflow-x-auto">
      <div className="min-w-[680px]">
        <div className="ml-[180px] grid grid-cols-12 border-b border-[var(--line)] pb-1 text-[11px] text-faint">
          {MONTHS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="relative">
          {todayPos != null && <div className="pointer-events-none absolute bottom-0 top-0 z-10 w-px bg-[#EB5757]" style={{ left: `calc(180px + (100% - 180px) * ${todayPos / 100})` }} title="Today" />}
          {goals.map((g) => {
            const c = TAG_COLORS[g.color];
            const start = g.start_date < YEAR_START ? YEAR_START : g.start_date;
            const ms = goalMilestones(store.milestones, g.id);
            return (
              <div key={g.id} className="flex items-center border-b border-[var(--line)] py-2">
                <div className="w-[180px] shrink-0 truncate pr-3 text-sm">
                  {g.icon} {g.title}
                </div>
                <div className="relative h-6 flex-1">
                  <div
                    className="absolute top-1 h-4 rounded-[4px]"
                    style={{ left: `${pos(start)}%`, width: `${Math.max(1, pos(g.target_date!) - pos(start))}%`, background: c.solid, opacity: 0.25 }}
                    title={`${formatShort(start)} → ${formatShort(g.target_date)}`}
                  />
                  {ms
                    .filter((m) => m.completed_at || m.target_week)
                    .map((m) => {
                      const d = m.completed_at ? m.completed_at.slice(0, 10) : m.target_week!;
                      return (
                        <span
                          key={m.id}
                          className="absolute top-[7px] h-2.5 w-2.5 -translate-x-1/2 rounded-full ring-2 ring-bg"
                          style={{ left: `${pos(d)}%`, background: m.status === "done" ? c.solid : "rgb(var(--bg))", boxShadow: m.status === "done" ? undefined : `inset 0 0 0 1.5px ${c.solid}` }}
                          title={`${m.title} — ${m.status === "done" ? `done ${formatShort(d)}` : `target ${formatShort(d)}`}`}
                        />
                      );
                    })}
                  <span className="absolute top-0 -translate-x-1/2 text-sm" style={{ left: `${pos(g.target_date!)}%` }} title={`Target ${formatShort(g.target_date)}`}>
                    {g.status === "achieved" ? "🏆" : "🏁"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-faint">● milestone done · ○ milestone planned · 🏁 target date{todayPos != null ? " · red line = today" : ""}</p>
      </div>
    </div>
  );
}
