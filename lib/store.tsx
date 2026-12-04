"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { addDays, appliesOn, detectTimezone, todayIn, weekStart } from "@/lib/dates";
import { YEAR_START } from "@/lib/constants";
import { checkSchema, dailyTaskSchema } from "@/lib/schemas";
import type {
  CheckResult,
  CheckType,
  DailyTask,
  DailyTaskLog,
  DayType,
  Goal,
  Milestone,
  MilestoneCheck,
  Profile,
} from "@/lib/types";

interface StoreState {
  loading: boolean;
  profile: Profile | null;
  email: string | null;
  goals: Goal[]; // every non-draft goal
  drafts: Goal[];
  milestones: Milestone[];
  tasks: DailyTask[];
  weekLogs: DailyTaskLog[]; // this week's ritual logs
  weekChecks: MilestoneCheck[]; // this week's milestone checks
}

export interface Store extends StoreState {
  today: string;
  week: string;
  loggingActive: boolean;
  activeGoals: Goal[];
  todaysTasks: DailyTask[];
  refresh: () => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  recordCheck: (input: {
    goal_id: string;
    milestone_id: string | null;
    check_type: CheckType;
    result: CheckResult;
    reason?: string | null;
    reason_tag?: string | null;
  }) => Promise<boolean>;
  undoCheck: (goalId: string, checkType: CheckType) => Promise<void>;
  completeMilestone: (milestoneId: string) => Promise<void>;
  reopenMilestone: (milestoneId: string) => Promise<void>;
  setGoalStatus: (goalId: string, status: Goal["status"]) => Promise<boolean>;
  updateGoalFields: (goalId: string, fields: Partial<Goal>) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  logMetric: (goalId: string, value: number) => Promise<void>;
  addTask: (input: { title: string; day_type: DayType; linked_goal_id?: string | null }) => Promise<void>;
  updateTask: (id: string, fields: Partial<DailyTask>) => Promise<void>;
  archiveTask: (id: string) => Promise<void>;
  reorderTasks: (ids: string[]) => Promise<void>;
  updateProfile: (fields: Partial<Profile>) => Promise<void>;
  markFirstActionDone: (goalId: string, done: boolean) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const toast = useToast();
  const [state, setState] = useState<StoreState>({
    loading: true,
    profile: null,
    email: null,
    goals: [],
    drafts: [],
    milestones: [],
    tasks: [],
    weekLogs: [],
    weekChecks: [],
  });
  const [clock, setClock] = useState(() => new Date());
  const stateRef = useRef(state);
  stateRef.current = state;

  const timezone = state.profile?.timezone || detectTimezone();
  const today = todayIn(timezone, clock);
  const week = weekStart(today);
  const loggingActive = today >= YEAR_START || !!state.profile?.practice_mode;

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
    const [goals, milestones, tasks, logs, checks] = await Promise.all([
      supabase.from("goals").select("*").order("position").order("created_at"),
      supabase.from("milestones").select("*").order("position").order("created_at"),
      supabase.from("daily_tasks").select("*").order("position").order("created_at"),
      supabase.from("daily_task_logs").select("*").gte("date", wk).lte("date", addDays(wk, 6)),
      supabase.from("milestone_checks").select("*").eq("week_start", wk),
    ]);
    const all = (goals.data ?? []) as Goal[];
    setState({
      loading: false,
      profile: p,
      email: user.email ?? null,
      goals: all.filter((g) => g.status !== "draft"),
      drafts: all.filter((g) => g.status === "draft"),
      milestones: (milestones.data ?? []) as Milestone[],
      tasks: (tasks.data ?? []) as DailyTask[],
      weekLogs: (logs.data ?? []) as DailyTaskLog[],
      weekChecks: (checks.data ?? []) as MilestoneCheck[],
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

  const activeGoals = useMemo(() => state.goals.filter((g) => g.status === "active"), [state.goals]);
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

  const recordCheck: Store["recordCheck"] = async (input) => {
    const row = {
      goal_id: input.goal_id,
      milestone_id: input.milestone_id,
      week_start: week,
      check_type: input.check_type,
      result: input.result,
      reason: input.result === "missed" ? input.reason?.trim() || null : null,
      reason_tag: input.result === "missed" ? input.reason_tag ?? null : null,
    };
    const parsed = checkSchema.safeParse(row);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return false;
    }
    const userId = stateRef.current.profile!.id;
    const temp: MilestoneCheck = { ...row, id: `tmp-${row.goal_id}-${row.check_type}`, user_id: userId, created_at: new Date().toISOString() };
    const ok = await optimistic(
      (s) => ({
        ...s,
        weekChecks: [...s.weekChecks.filter((c) => !(c.goal_id === row.goal_id && c.check_type === row.check_type)), temp],
      }),
      () => supabase.from("milestone_checks").upsert({ ...row, user_id: userId }, { onConflict: "goal_id,week_start,check_type" }),
      "Couldn't save check-in"
    );
    if (ok) {
      toast.show(row.result === "done" ? "Check-in saved ✓" : "Noted. Next week is a fresh start.", {
        action: { label: "Undo", onClick: () => undoCheck(row.goal_id, row.check_type) },
      });
    }
    return ok;
  };

  const undoCheck: Store["undoCheck"] = async (goalId, checkType) => {
    await optimistic(
      (s) => ({ ...s, weekChecks: s.weekChecks.filter((c) => !(c.goal_id === goalId && c.check_type === checkType)) }),
      () => supabase.from("milestone_checks").delete().eq("goal_id", goalId).eq("week_start", week).eq("check_type", checkType),
      "Couldn't undo"
    );
  };

  const reloadMilestones = async (goalId: string) => {
    const { data } = await supabase.from("milestones").select("*").eq("goal_id", goalId).order("position");
    if (data) patch((s) => ({ ...s, milestones: [...s.milestones.filter((m) => m.goal_id !== goalId), ...(data as Milestone[])] }));
  };

  const completeMilestone: Store["completeMilestone"] = async (id) => {
    const m = stateRef.current.milestones.find((x) => x.id === id);
    if (!m) return;
    const ok = await optimistic(
      (s) => ({ ...s, milestones: s.milestones.map((x) => (x.id === id ? { ...x, status: "done", completed_at: new Date().toISOString() } : x)) }),
      () => supabase.from("milestones").update({ status: "done" }).eq("id", id),
      "Couldn't complete milestone"
    );
    if (ok) {
      await reloadMilestones(m.goal_id);
      toast.show("Milestone complete 🎉", { action: { label: "Undo", onClick: () => reopenMilestone(id) } });
    }
  };

  const reopenMilestone: Store["reopenMilestone"] = async (id) => {
    const m = stateRef.current.milestones.find((x) => x.id === id);
    if (!m) return;
    const ok = await optimistic(
      (s) => ({ ...s, milestones: s.milestones.map((x) => (x.id === id ? { ...x, status: "pending", completed_at: null } : x)) }),
      () => supabase.from("milestones").update({ status: "pending" }).eq("id", id),
      "Couldn't reopen milestone"
    );
    if (ok) await reloadMilestones(m.goal_id);
  };

  const setGoalStatus: Store["setGoalStatus"] = async (goalId, status) =>
    optimistic(
      (s) => ({
        ...s,
        goals: s.goals.map((g) => (g.id === goalId ? { ...g, status, achieved_at: status === "achieved" ? new Date().toISOString() : null } : g)),
      }),
      () => supabase.from("goals").update({ status }).eq("id", goalId),
      "Couldn't update goal"
    );

  const updateGoalFields: Store["updateGoalFields"] = async (goalId, fields) => {
    await optimistic(
      (s) => ({ ...s, goals: s.goals.map((g) => (g.id === goalId ? { ...g, ...fields } : g)) }),
      () => supabase.from("goals").update(fields).eq("id", goalId),
      "Couldn't update goal"
    );
  };

  const deleteGoal: Store["deleteGoal"] = async (goalId) => {
    await optimistic(
      (s) => ({ ...s, goals: s.goals.filter((g) => g.id !== goalId), drafts: s.drafts.filter((g) => g.id !== goalId) }),
      () => supabase.from("goals").delete().eq("id", goalId),
      "Couldn't delete goal"
    );
  };

  const logMetric: Store["logMetric"] = async (goalId, value) => {
    const userId = stateRef.current.profile!.id;
    await optimistic(
      (s) => ({ ...s, goals: s.goals.map((g) => (g.id === goalId ? { ...g, current_value: value } : g)) }),
      () => supabase.from("goal_metric_logs").upsert({ goal_id: goalId, week_start: week, value, user_id: userId }, { onConflict: "goal_id,week_start" }),
      "Couldn't log value"
    );
  };

  const addTask: Store["addTask"] = async (input) => {
    const parsed = dailyTaskSchema.safeParse({ ...input, icon: null, linked_goal_id: input.linked_goal_id ?? null });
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

  const markFirstActionDone: Store["markFirstActionDone"] = async (goalId, done) => {
    await updateGoalFields(goalId, { first_action_done: done });
  };

  const value: Store = {
    ...state,
    today,
    week,
    loggingActive,
    activeGoals,
    todaysTasks,
    refresh,
    toggleTask,
    recordCheck,
    undoCheck,
    completeMilestone,
    reopenMilestone,
    setGoalStatus,
    updateGoalFields,
    deleteGoal,
    logMetric,
    addTask,
    updateTask,
    archiveTask,
    reorderTasks,
    updateProfile,
    markFirstActionDone,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** Milestones of a goal, sorted. */
export function goalMilestones(milestones: Milestone[], goalId: string) {
  return milestones.filter((m) => m.goal_id === goalId).sort((a, b) => a.position - b.position);
}

export function activeMilestone(milestones: Milestone[], goalId: string) {
  return goalMilestones(milestones, goalId).find((m) => m.status === "active") ?? null;
}

/** 0..1 metric progress (baseline → target), or null for binary goals. */
export function metricProgress(g: Goal): number | null {
  if (g.metric_direction === "binary" || g.baseline_value == null || g.target_value == null) return null;
  const span = g.target_value - g.baseline_value;
  if (span === 0) return null;
  const cur = g.current_value ?? g.baseline_value;
  return Math.max(0, Math.min(1, (cur - g.baseline_value) / span));
}

export function formatNum(n: number | null | undefined, unit?: string | null): string {
  if (n == null) return "—";
  const s = Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (!unit) return s;
  return unit === "₹" ? `₹${s}` : `${s} ${unit}`;
}
