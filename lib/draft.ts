import type { Goal, GoalDraft, Milestone, MilestoneDraft, TagColor } from "./types";
import { GOAL_COLOR_ORDER } from "./constants";

export const newKey = () => Math.random().toString(36).slice(2, 10);

export function emptyMilestone(): MilestoneDraft {
  return { key: newKey(), title: "", done_when: "", target_week: null };
}

export function emptyDraft(existingCount: number): GoalDraft {
  const color: TagColor = GOAL_COLOR_ORDER[existingCount % GOAL_COLOR_ORDER.length];
  return {
    title: "",
    raw_dream: "",
    icon: "🎯",
    color,
    category: "Other",
    outcome: "",
    metric_name: "",
    metric_unit: "",
    metric_direction: "increase",
    baseline_value: null,
    target_value: null,
    definition_of_done: "",
    scope_in: "",
    scope_out: "",
    identity: "",
    why: "",
    why_deeper: "",
    cost_of_not_doing: "",
    not_sacrificing: "",
    obstacles: "",
    if_then_plan: "",
    weekly_time_commitment: 5,
    confidence: 7,
    first_action: "",
    target_date: null,
    milestones: [emptyMilestone(), emptyMilestone(), emptyMilestone()],
  };
}

export function goalToDraft(g: Goal, milestones: Milestone[]): GoalDraft {
  const ms = milestones
    .filter((m) => m.goal_id === g.id)
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ id: m.id, key: m.id, title: m.title, done_when: m.done_when, target_week: m.target_week, status: m.status }));
  return {
    id: g.id,
    title: g.title,
    raw_dream: g.raw_dream,
    icon: g.icon,
    color: g.color,
    category: g.category,
    outcome: g.outcome,
    metric_name: g.metric_name ?? "",
    metric_unit: g.metric_unit ?? "",
    metric_direction: g.metric_direction,
    baseline_value: g.baseline_value,
    target_value: g.target_value,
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
    milestones: ms.length ? ms : [emptyMilestone(), emptyMilestone(), emptyMilestone()],
  };
}

/** Suggest a short title from the outcome sentence. */
export function suggestTitle(d: GoalDraft): string {
  if (d.metric_direction !== "binary" && d.metric_name && d.target_value != null) {
    const unit = d.metric_unit ? (d.metric_unit === "₹" ? "" : ` ${d.metric_unit}`) : "";
    const val = d.metric_unit === "₹" ? `₹${d.target_value.toLocaleString("en-IN")}` : d.target_value.toLocaleString("en-IN");
    return `${d.metric_name}: ${val}${unit}`.slice(0, 60);
  }
  const raw = (d.raw_dream || d.outcome).trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1, 60);
}
