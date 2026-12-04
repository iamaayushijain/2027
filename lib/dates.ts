import type { CheckType, DayType } from "./types";
import { YEAR_END, YEAR_START } from "./constants";

/** All dates are plain "YYYY-MM-DD" strings in the user's timezone. */

export function todayIn(timezone: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function toUTC(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

function fromUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(d: string, n: number): string {
  const x = toUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fromUTC(x);
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86400000);
}

/** ISO weekday: 1 = Monday … 7 = Sunday */
export function isoDow(d: string): number {
  const dow = toUTC(d).getUTCDay();
  return dow === 0 ? 7 : dow;
}

export function weekStart(d: string): string {
  return addDays(d, 1 - isoDow(d));
}

export function isWeekend(d: string): boolean {
  return isoDow(d) >= 6;
}

export function appliesOn(dayType: DayType, d: string): boolean {
  if (dayType === "both") return true;
  return dayType === "weekend" ? isWeekend(d) : !isWeekend(d);
}

/** Which milestone checks are open on a given day (catch-up allowed within the same week). */
export function openCheckTypes(d: string): CheckType[] {
  const dow = isoDow(d);
  const types: CheckType[] = ["start"];
  if (dow >= 3) types.push("mid");
  if (dow >= 6) types.push("end");
  return types;
}

/** The check that is "due" today (vs. a catch-up). */
export function dueCheckType(d: string): CheckType | null {
  const dow = isoDow(d);
  if (dow === 1) return "start";
  if (dow === 3 || dow === 4) return "mid";
  if (dow >= 6) return "end";
  return null;
}

export const CHECK_LABEL: Record<CheckType, { name: string; question: string }> = {
  start: { name: "Start of week", question: "Committed to this milestone this week?" },
  mid: { name: "Mid-week", question: "On track this week?" },
  end: { name: "End of week", question: "Made the progress you planned?" },
};

export function yearProgress(today: string): number {
  if (today < YEAR_START) return 0;
  if (today > YEAR_END) return 1;
  return (diffDays(today, YEAR_START) + 1) / 365;
}

export function daysUntil(target: string, today: string): number {
  return diffDays(target, today);
}

export function formatLong(d: string): string {
  return toUTC(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

export function formatShort(d: string | null | undefined): string {
  if (!d) return "—";
  return toUTC(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDayMonth(d: string): string {
  return toUTC(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function greeting(timezone: string): string {
  let h = 12;
  try {
    h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date()));
  } catch {}
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** Deterministic pick that changes once per day. */
export function dailyIndex(d: string, length: number): number {
  if (length <= 0) return 0;
  return Math.abs(diffDays(d, "2000-01-01")) % length;
}

export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
