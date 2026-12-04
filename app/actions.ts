"use server";

import { createClient } from "@/lib/supabase/server";
import { committedGoalSchema, goalDraftSchema } from "@/lib/schemas";
import { scoreClarity } from "@/lib/clarity";
import { MAX_GOALS } from "@/lib/constants";
import type { GoalDraft, GoalStatus } from "@/lib/types";

export interface SaveGoalResult {
  ok: boolean;
  id?: string;
  clarity?: number;
  error?: string;
}

/**
 * Saves a goal and its milestones. Validates with Zod and recomputes the
 * clarity score on the server so the stored score can always be trusted.
 *
 * mode:
 *  - "draft"  → save progress of the Sharpen flow (goal stays a draft unless already active)
 *  - "commit" → full validation, goal becomes active
 *  - "update" → full validation, keeps the current status
 */
export async function saveGoal(
  draft: GoalDraft,
  mode: "draft" | "commit" | "update",
  draftStep = 0
): Promise<SaveGoalResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You are signed out. Please sign in again." };

  const parsed = (mode === "draft" ? goalDraftSchema : committedGoalSchema).safeParse(draft);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid goal" };
  const g = parsed.data;

  const milestones = g.milestones.filter((m) => m.title.trim());
  const clarity = scoreClarity({ ...g, milestones }).score;

  let currentStatus: GoalStatus | null = null;
  if (g.id) {
    const { data: existing, error } = await supabase.from("goals").select("status").eq("id", g.id).maybeSingle();
    if (error || !existing) return { ok: false, error: "Goal not found" };
    currentStatus = existing.status as GoalStatus;
  }

  let status: GoalStatus;
  if (mode === "commit") status = currentStatus === "achieved" ? "achieved" : "active";
  else status = currentStatus ?? "draft";

  if (status === "active" && currentStatus !== "active") {
    const { count } = await supabase.from("goals").select("id", { count: "exact", head: true }).eq("status", "active");
    if ((count ?? 0) >= MAX_GOALS) return { ok: false, error: `You already have ${MAX_GOALS} active goals. Archive one first.` };
  }

  const row = {
    title: g.title.trim(),
    raw_dream: g.raw_dream,
    icon: g.icon,
    color: g.color,
    category: g.category,
    outcome: g.outcome.trim(),
    metric_name: g.metric_direction === "binary" ? null : g.metric_name.trim() || null,
    metric_unit: g.metric_direction === "binary" ? null : g.metric_unit.trim() || null,
    metric_direction: g.metric_direction,
    baseline_value: g.metric_direction === "binary" ? null : g.baseline_value,
    target_value: g.metric_direction === "binary" ? null : g.target_value,
    definition_of_done: g.definition_of_done,
    scope_in: g.scope_in,
    scope_out: g.scope_out,
    identity: g.identity,
    why: g.why,
    why_deeper: g.why_deeper,
    cost_of_not_doing: g.cost_of_not_doing,
    not_sacrificing: g.not_sacrificing,
    obstacles: g.obstacles,
    if_then_plan: g.if_then_plan,
    weekly_time_commitment: g.weekly_time_commitment,
    confidence: g.confidence,
    first_action: g.first_action,
    target_date: g.target_date,
    clarity_score: clarity,
    status,
    draft_step: draftStep,
  };

  let goalId = g.id;
  if (goalId) {
    const { error } = await supabase.from("goals").update(row).eq("id", goalId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { count } = await supabase.from("goals").select("id", { count: "exact", head: true });
    const { data, error } = await supabase
      .from("goals")
      .insert({ ...row, user_id: user.id, position: count ?? 0 })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.message ?? "Could not save goal" };
    goalId = data.id as string;
  }

  // ── Sync milestones: delete removed → update existing → insert new ──
  const { data: existingMs } = await supabase.from("milestones").select("id").eq("goal_id", goalId);
  const keepIds = new Set(milestones.filter((m) => m.id).map((m) => m.id!));
  const toDelete = (existingMs ?? []).map((m) => m.id as string).filter((id) => !keepIds.has(id));
  if (toDelete.length) {
    const { error } = await supabase.from("milestones").delete().in("id", toDelete);
    if (error) return { ok: false, error: error.message };
  }
  for (const [i, m] of milestones.entries()) {
    const fields = { title: m.title.trim(), done_when: m.done_when, target_week: m.target_week, position: i };
    if (m.id) {
      const { error } = await supabase.from("milestones").update(fields).eq("id", m.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("milestones").insert({ ...fields, goal_id: goalId, user_id: user.id });
      if (error) return { ok: false, error: error.message };
    }
  }

  return { ok: true, id: goalId, clarity };
}
