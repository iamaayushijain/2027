import type { DayType } from "./types";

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

export function formatLong(d: string): string {
  return toUTC(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

export function formatShort(d: string | null | undefined): string {
  if (!d) return "—";
  return toUTC(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

