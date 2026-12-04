import { STREAK_THRESHOLD, YEAR_END, YEAR_START } from "./constants";
import { diffDays } from "./dates";
import type { Goal, Milestone } from "./types";

export interface DayStat {
  day: string;
  total: number;
  done: number;
}

export function dayCounts(d: DayStat): boolean {
  return d.total > 0 && d.done / d.total >= STREAK_THRESHOLD;
}

/**
 * Streaks from daily completion stats (sorted ascending, ending today).
 * Today doesn't break the current streak while it's still in progress.
 */
export function computeStreaks(days: DayStat[], today: string) {
  let longest = 0;
  let run = 0;
  for (const d of days) {
    if (d.day > today) break;
    if (dayCounts(d)) {
      run++;
      longest = Math.max(longest, run);
    } else if (d.total > 0 && d.day !== today) {
      run = 0;
    }
  }
  // current streak: walk back from today
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.day > today) continue;
    if (dayCounts(d)) current++;
    else if (d.day === today || d.total === 0) continue;
    else break;
  }
  return { current, longest };
}

export type Pace = "ahead" | "on-pace" | "behind" | "done" | null;

/** Compare share of time elapsed vs share of progress made. */
export function paceStatus(goal: Goal, progress: number | null, today: string): Pace {
  if (goal.status === "achieved") return "done";
  if (progress == null || !goal.target_date) return null;
  const start = goal.start_date < YEAR_START ? YEAR_START : goal.start_date;
  if (today < start) return null;
  const total = Math.max(1, diffDays(goal.target_date, start));
  const elapsed = Math.min(1, Math.max(0, diffDays(today, start) / total));
  if (progress >= 1) return "done";
  if (progress - elapsed > 0.05) return "ahead";
  if (elapsed - progress > 0.1) return "behind";
  return "on-pace";
}

export function milestoneProgress(milestones: Milestone[]): number {
  if (!milestones.length) return 0;
  return milestones.filter((m) => m.status === "done").length / milestones.length;
}

export function clampToYear(d: string) {
  return d < YEAR_START ? YEAR_START : d > YEAR_END ? YEAR_END : d;
}
