"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/lib/store";
import { addDays } from "@/lib/dates";
import type { DayStat } from "@/lib/progress";

/** Daily ritual completion from the database, for streaks and the heatmap. */
export function useDailyCompletion(from: string | null, to: string) {
  const store = useStore();
  const [days, setDays] = useState<DayStat[] | null>(null);
  // re-fetch when today's logs change so streaks stay live
  const todayKey = store.weekLogs.filter((l) => l.date === store.today).length;

  useEffect(() => {
    if (!from || from > to) {
      setDays([]);
      return;
    }
    let cancelled = false;
    createClient()
      .rpc("daily_completion", { p_from: from, p_to: to })
      .then(({ data }: { data: { day: string; total: number; done: number }[] | null }) => {
        if (!cancelled) setDays((data ?? []).map((d) => ({ day: String(d.day).slice(0, 10), total: d.total, done: d.done })));
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, todayKey]);

  return days;
}

/** Earliest day worth computing stats from (first ritual, capped to ~400 days). */
export function useStatsStart(): string | null {
  const store = useStore();
  if (!store.tasks.length) return null;
  const first = store.tasks.reduce((min, t) => (t.active_from < min ? t.active_from : min), store.tasks[0].active_from);
  const cap = addDays(store.today, -400);
  return first < cap ? cap : first;
}
