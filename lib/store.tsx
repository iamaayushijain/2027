"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { addDays, appliesOn, detectTimezone, todayIn, weekStart } from "@/lib/dates";
import { dailyTaskSchema } from "@/lib/schemas";
import type { DailyTask, DailyTaskLog, DayType, Profile } from "@/lib/types";

interface StoreState {
  loading: boolean;
  profile: Profile | null;
  tasks: DailyTask[];
  weekLogs: DailyTaskLog[]; // this week's ritual logs
}

export interface Store extends StoreState {
  today: string;
  week: string;
  todaysTasks: DailyTask[];
  refresh: () => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  addTask: (input: { title: string; day_type: DayType }) => Promise<void>;
  updateTask: (id: string, fields: Partial<DailyTask>) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;
  reorderTasks: (ids: string[]) => Promise<void>;
  updateProfile: (fields: Partial<Profile>) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const toast = useToast();
  const [state, setState] = useState<StoreState>({
    loading: true,
    profile: null,
    tasks: [],
    weekLogs: [],
  });
  const [clock, setClock] = useState(() => new Date());
  const stateRef = useRef(state);
  stateRef.current = state;

  const timezone = state.profile?.timezone || detectTimezone();
  const today = todayIn(timezone, clock);
  const week = weekStart(today);

  // Tick every minute so "today" rolls over at local midnight.
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const refresh = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    let p = profile as Profile | null;
    // First login: store the browser timezone.
    if (p && (!p.timezone || p.timezone === "UTC")) {
      const tz = detectTimezone();
      if (tz !== "UTC") {
        await supabase.from("profiles").update({ timezone: tz }).eq("id", user.id);
        p = { ...p, timezone: tz };
      }
    }
    const tz = p?.timezone || detectTimezone();
    const wk = weekStart(todayIn(tz));
    const [tasks, logs] = await Promise.all([
      supabase.from("daily_tasks").select("*").order("position").order("created_at"),
      supabase.from("daily_task_logs").select("*").gte("date", wk).lte("date", addDays(wk, 6)),
    ]);
    setState({
      loading: false,
      profile: p,
      tasks: (tasks.data ?? []) as DailyTask[],
      weekLogs: (logs.data ?? []) as DailyTaskLog[],
    });
  }, [supabase]);

  useEffect(() => {
    refresh();
  }, [refresh, week]);

  const patch = (fn: (s: StoreState) => StoreState) => setState((s) => fn(s));

  /** Optimistic helper: apply locally, run remote, roll back on error. */
  const optimistic = useCallback(
    async (apply: (s: StoreState) => StoreState, remote: () => PromiseLike<{ error: { message: string } | null }>, failMsg: string) => {
      const before = stateRef.current;
      setState(apply);
      const { error } = await remote();
      if (error) {
        setState(before);
        toast.error(`${failMsg}: ${error.message}`);
        return false;
      }
      return true;
    },
    [toast]
  );

  const todaysTasks = useMemo(
    () => state.tasks.filter((t) => t.is_active && appliesOn(t.day_type, today)),
    [state.tasks, today]
  );

  const toggleTask: Store["toggleTask"] = async (taskId) => {
    const existing = stateRef.current.weekLogs.find((l) => l.task_id === taskId && l.date === today);
    const userId = stateRef.current.profile!.id;
    if (existing?.done) {
      await optimistic(
        (s) => ({ ...s, weekLogs: s.weekLogs.filter((l) => l !== existing) }),
        () => supabase.from("daily_task_logs").delete().eq("task_id", taskId).eq("date", today),
        "Couldn't update ritual"
      );
    } else {
      const temp: DailyTaskLog = { id: `tmp-${taskId}`, user_id: userId, task_id: taskId, date: today, done: true, created_at: new Date().toISOString() };
      await optimistic(
        (s) => ({ ...s, weekLogs: [...s.weekLogs.filter((l) => !(l.task_id === taskId && l.date === today)), temp] }),
        () => supabase.from("daily_task_logs").upsert({ task_id: taskId, date: today, done: true, user_id: userId }, { onConflict: "task_id,date" }),
        "Couldn't update ritual"
      );
    }
  };

  const addTask: Store["addTask"] = async (input) => {
    const parsed = dailyTaskSchema.safeParse({ ...input, icon: null, linked_goal_id: null });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const { data, error } = await supabase
      .from("daily_tasks")
      .insert({ ...parsed.data, user_id: stateRef.current.profile!.id, position: stateRef.current.tasks.length, active_from: today })
      .select("*")
      .single();
    if (error) return toast.error(`Couldn't add ritual: ${error.message}`);
    patch((s) => ({ ...s, tasks: [...s.tasks, data as DailyTask] }));
  };

  const updateTask: Store["updateTask"] = async (id, fields) => {
    await optimistic(
      (s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...fields } : t)) }),
      () => supabase.from("daily_tasks").update(fields).eq("id", id),
      "Couldn't update ritual"
    );
  };

  const archiveTask: Store["archiveTask"] = async (id) => {
    const ok = await optimistic(
      (s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, is_active: false, archived_on: today } : t)) }),
      () => supabase.from("daily_tasks").update({ is_active: false, archived_on: today }).eq("id", id),
      "Couldn't remove ritual"
    );
    if (ok) toast.show("Ritual removed", { action: { label: "Undo", onClick: () => updateTask(id, { is_active: true, archived_on: null }) } });
  };

  const reorderTasks: Store["reorderTasks"] = async (ids) => {
    patch((s) => ({ ...s, tasks: s.tasks.map((t) => (ids.includes(t.id) ? { ...t, position: ids.indexOf(t.id) } : t)).sort((a, b) => a.position - b.position) }));
    await Promise.all(ids.map((id, i) => supabase.from("daily_tasks").update({ position: i }).eq("id", id)));
  };

  const updateProfile: Store["updateProfile"] = async (fields) => {
    const id = stateRef.current.profile!.id;
    await optimistic(
      (s) => ({ ...s, profile: s.profile ? { ...s.profile, ...fields } : s.profile }),
      () => supabase.from("profiles").update(fields).eq("id", id),
      "Couldn't save settings"
    );
  };

  const value: Store = {
    ...state,
    today,
    week,
    todaysTasks,
    refresh,
    toggleTask,
    addTask,
    updateTask,
    archiveTask,
    reorderTasks,
    updateProfile,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
