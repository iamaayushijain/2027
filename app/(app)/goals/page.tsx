"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutGrid, Plus, Table2, Columns3 } from "lucide-react";
import { goalMilestones, metricProgress, formatNum, useStore } from "@/lib/store";
import { Page } from "@/components/shell";
import { GoalDetail, PaceTag } from "@/components/goal-detail";
import { PageGuide } from "@/components/ui/help";
import { cn, Empty, ProgressBar, SidePeek, Skeleton, Tag, CloseButton, useIsDark } from "@/components/ui/primitives";
import { daysUntil, formatShort } from "@/lib/dates";
import { MAX_GOALS, TAG_COLORS } from "@/lib/constants";
import { paceStatus } from "@/lib/progress";
import { clarityLabel } from "@/lib/clarity";
import type { Goal } from "@/lib/types";

type View = "gallery" | "table" | "board";

export default function GoalsPage() {
  const store = useStore();
  const [view, setView] = useState<View>("gallery");
  const [peek, setPeek] = useState<string | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem("goals-view") as View | null;
      if (v) setView(v);
    } catch {}
  }, []);
  const choose = (v: View) => {
    setView(v);
    try {
      localStorage.setItem("goals-view", v);
    } catch {}
  };

  const visible = store.goals.filter((g) => (view === "board" ? true : g.status !== "archived"));
  const peekGoal = store.goals.find((g) => g.id === peek);

  return (
    <Page icon="🎯" title="Goals" wide>
      <p className="-mt-1 mb-4 text-muted">
        {store.activeGoals.length} of {MAX_GOALS} active goals for 2027.
      </p>

      <PageGuide>
        <p>All your 2027 goals, up to {MAX_GOALS} at a time. Tap <span className="text-fg">New</span> to start one. A short guided flow turns a vague wish (&ldquo;get fit&rdquo;) into something measurable, with milestones and a reason why.</p>
        <p>Tap a goal to see its details, mark milestones done, log numbers or Re-sharpen it. Gallery, Table and Board are just different views of the same goals. Board also shows archived goals.</p>
        <p>The <span className="text-fg">clarity</span> score (0–100) shows how specific a goal is. Clearer goals are easier to track.</p>
      </PageGuide>

      {store.drafts.length > 0 && (
        <div className="mb-4 rounded-md bg-callout px-4 py-3 text-sm">
          <span className="text-muted">Unfinished: </span>
          {store.drafts.map((d, i) => (
            <span key={d.id}>
              {i > 0 && " · "}
              <Link href={`/goals/new?draft=${d.id}`} className="underline decoration-faint underline-offset-2 hover:text-accent">
                {d.icon} {d.title || d.raw_dream || "Untitled goal"}
              </Link>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-b border-[var(--line)]">
        <div className="flex gap-1 text-sm">
          {(
            [
              ["gallery", "Gallery", LayoutGrid],
              ["table", "Table", Table2],
              ["board", "Board", Columns3],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => choose(id)}
              className={cn("-mb-px flex items-center gap-1.5 border-b-2 px-2 pb-2 pt-1", view === id ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg")}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} /> {label}
            </button>
          ))}
        </div>
        {store.activeGoals.length < MAX_GOALS && (
          <Link href="/goals/new" className="mb-1.5 inline-flex h-7 items-center gap-1 rounded bg-accent px-2.5 text-[13px] font-medium text-white hover:brightness-95">
            <Plus className="h-3.5 w-3.5" /> New
          </Link>
        )}
      </div>

      <div className="pt-4">
        {store.loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <Empty>No goals yet — click New to sharpen your first one.</Empty>
        ) : view === "gallery" ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((g) => (
              <GoalCard key={g.id} goal={g} onOpen={() => setPeek(g.id)} />
            ))}
          </div>
        ) : view === "table" ? (
          <GoalTable goals={visible} onOpen={setPeek} />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {(["active", "achieved", "archived"] as const).map((s) => {
              const col = visible.filter((g) => g.status === s);
              return (
                <div key={s}>
                  <div className="mb-2 flex items-center gap-2 text-sm">
                    <Tag color={s === "active" ? "blue" : s === "achieved" ? "green" : "gray"}>{s[0].toUpperCase() + s.slice(1)}</Tag>
                    <span className="text-faint">{col.length}</span>
                  </div>
                  <div className="space-y-2">
                    {col.map((g) => (
                      <GoalCard key={g.id} goal={g} onOpen={() => setPeek(g.id)} compact />
                    ))}
                    {col.length === 0 && <p className="text-sm italic text-faint">Empty</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SidePeek open={!!peekGoal} onClose={() => setPeek(null)} label="Goal">
        <div className="absolute left-3 top-3">
          <CloseButton onClick={() => setPeek(null)} />
        </div>
        {peekGoal && <GoalDetail goal={peekGoal} peek />}
      </SidePeek>
    </Page>
  );
}

function GoalCard({ goal, onOpen, compact = false }: { goal: Goal; onOpen: () => void; compact?: boolean }) {
  const store = useStore();
  const dark = useIsDark();
  const ms = goalMilestones(store.milestones, goal.id);
  const msDone = ms.filter((m) => m.status === "done").length;
  const progress = metricProgress(goal);
  const pace = paceStatus(goal, progress ?? (ms.length ? msDone / ms.length : null), store.today);
  const c = TAG_COLORS[goal.color];
  const weekChecks = store.weekChecks.filter((x) => x.goal_id === goal.id);

  return (
    <button
      onClick={onOpen}
      className="group flex w-full flex-col overflow-hidden rounded-md text-left shadow-[0_0_0_1px_var(--line),0_2px_4px_var(--line)] transition-colors hover:bg-hover"
    >
      {!compact && <div className="h-14" style={{ background: dark ? c.darkBg : c.bg }} />}
      <div className={cn("px-3.5", compact ? "py-3" : "pb-3.5")}>
        <div className={cn("text-3xl", !compact && "-mt-5")}>{goal.icon}</div>
        <p className="mt-1 font-semibold leading-snug">{goal.title || "Untitled"}</p>
        {!compact && goal.outcome && <p className="mt-1 line-clamp-2 text-[13px] text-muted">{goal.outcome}</p>}
        {progress != null && (
          <div className="mt-2.5">
            <p className="text-[13px] tabular-nums text-muted">
              {formatNum(goal.baseline_value)} → <span className="text-fg">{formatNum(goal.current_value ?? goal.baseline_value)}</span> → {formatNum(goal.target_value, goal.metric_unit)}
            </p>
            <ProgressBar value={progress} color={c.solid} className="mt-1" />
          </div>
        )}
        <div className="mt-2.5 flex items-center gap-1" aria-label={`${msDone} of ${ms.length} milestones done`}>
          {ms.map((m) => (
            <span
              key={m.id}
              className={cn("h-2 w-2 rounded-full", m.status === "done" ? "" : m.status === "active" ? "ring-1 ring-inset" : "bg-pressed")}
              style={m.status === "done" ? { background: c.solid } : m.status === "active" ? { ["--tw-ring-color" as string]: c.solid } : undefined}
            />
          ))}
          <span className="ml-1 text-xs tabular-nums text-faint">
            {msDone}/{ms.length}
          </span>
        </div>
        {!compact && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {goal.target_date && goal.status === "active" && <span>{Math.max(0, daysUntil(goal.target_date, store.today))} days left</span>}
            {goal.status === "achieved" && <span>Achieved 🏆</span>}
            <PaceTag pace={pace} />
            <span className="text-faint">· {clarityLabel(goal.clarity_score)}</span>
            {goal.status === "active" && (
              <span className="ml-auto flex gap-1 font-medium" aria-label="This week's check-ins">
                {(["start", "mid", "end"] as const).map((t) => {
                  const ch = weekChecks.find((x) => x.check_type === t);
                  return (
                    <span key={t} title={`${t}: ${ch ? ch.result : "not yet"}`} className={ch ? (ch.result === "done" ? "text-[#448361]" : "text-[#D44C47]") : "text-faint"}>
                      {ch ? (ch.result === "done" ? "✓" : "✗") : "–"}
                    </span>
                  );
                })}
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  );
}

function GoalTable({ goals, onOpen }: { goals: Goal[]; onOpen: (id: string) => void }) {
  const store = useStore();
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-[var(--line)] text-left text-muted">
            <th className="py-2 pr-3 font-normal">Goal</th>
            <th className="px-3 py-2 font-normal">Category</th>
            <th className="px-3 py-2 font-normal">Target date</th>
            <th className="px-3 py-2 font-normal">Milestones</th>
            <th className="px-3 py-2 font-normal">Progress</th>
            <th className="px-3 py-2 font-normal">Clarity</th>
            <th className="px-3 py-2 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {goals.map((g) => {
            const ms = goalMilestones(store.milestones, g.id);
            const done = ms.filter((m) => m.status === "done").length;
            const p = metricProgress(g) ?? (ms.length ? done / ms.length : 0);
            return (
              <tr key={g.id} onClick={() => onOpen(g.id)} className="cursor-pointer border-b border-[var(--line)] hover:bg-hover">
                <td className="py-2 pr-3 font-medium">
                  {g.icon} {g.title}
                </td>
                <td className="px-3 py-2">
                  <Tag color={g.color}>{g.category}</Tag>
                </td>
                <td className="px-3 py-2 text-muted">{formatShort(g.target_date)}</td>
                <td className="px-3 py-2 tabular-nums">
                  {done}/{ms.length}
                </td>
                <td className="px-3 py-2">
                  <div className="flex w-28 items-center gap-2">
                    <ProgressBar value={p} color={TAG_COLORS[g.color].solid} />
                    <span className="text-xs tabular-nums text-muted">{Math.round(p * 100)}%</span>
                  </div>
                </td>
                <td className="px-3 py-2 tabular-nums text-muted">{g.clarity_score}</td>
                <td className="px-3 py-2">
                  <Tag color={g.status === "active" ? "blue" : g.status === "achieved" ? "green" : "gray"}>{g.status}</Tag>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
