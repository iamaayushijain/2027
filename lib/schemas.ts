import { z } from "zod";
import { MAX_MILESTONES, MIN_MILESTONES } from "./constants";

const text = (max = 2000) => z.string().max(max).default("");
const num = z.number().finite().nullable().default(null);
const date2027 = z
  .string()
  .regex(/^2027-\d{2}-\d{2}$/, "Pick a date in 2027")
  .nullable()
  .default(null);

export const milestoneDraftSchema = z.object({
  id: z.string().uuid().optional(),
  key: z.string(),
  title: z.string().max(200),
  done_when: text(400),
  target_week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
  status: z.enum(["pending", "active", "done"]).optional(),
});

export const goalDraftSchema = z.object({
  id: z.string().uuid().optional(),
  title: text(120),
  raw_dream: text(500),
  icon: z.string().min(1).max(16).default("🎯"),
  color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).default("blue"),
  category: z.enum(["Health", "Career", "Money", "Relationships", "Learning", "Creative", "Mind", "Other"]).default("Other"),
  outcome: text(600),
  metric_name: text(80),
  metric_unit: text(30),
  metric_direction: z.enum(["increase", "decrease", "binary"]).default("increase"),
  baseline_value: num,
  target_value: num,
  definition_of_done: text(600),
  scope_in: text(600),
  scope_out: text(600),
  identity: text(400),
  why: text(1000),
  why_deeper: text(1000),
  cost_of_not_doing: text(1000),
  not_sacrificing: text(600),
  obstacles: text(1000),
  if_then_plan: text(600),
  weekly_time_commitment: z.number().min(0).max(80).nullable().default(null),
  confidence: z.number().int().min(1).max(10).nullable().default(null),
  first_action: text(300),
  target_date: date2027,
  milestones: z.array(milestoneDraftSchema).max(MAX_MILESTONES, `At most ${MAX_MILESTONES} milestones`).default([]),
});

/** Extra rules a goal must meet before it can be committed (made active). */
export const committedGoalSchema = goalDraftSchema.superRefine((g, ctx) => {
  if (!g.title.trim()) ctx.addIssue({ code: "custom", path: ["title"], message: "Give your goal a short title" });
  if (!g.outcome.trim()) ctx.addIssue({ code: "custom", path: ["outcome"], message: "Describe the exact result" });
  if (!g.target_date) ctx.addIssue({ code: "custom", path: ["target_date"], message: "Pick a target date in 2027" });
  const ms = g.milestones.filter((m) => m.title.trim());
  if (ms.length < MIN_MILESTONES)
    ctx.addIssue({ code: "custom", path: ["milestones"], message: `Add at least ${MIN_MILESTONES} milestones` });
});

export const checkSchema = z
  .object({
    goal_id: z.string().uuid(),
    milestone_id: z.string().uuid().nullable(),
    week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    check_type: z.enum(["start", "mid", "end"]),
    result: z.enum(["done", "missed"]),
    reason: z.string().max(500).nullable(),
    reason_tag: z.string().max(60).nullable(),
  })
  .refine((c) => c.result === "done" || !!c.reason?.trim() || !!c.reason_tag, {
    message: "Tell yourself what got in the way",
    path: ["reason"],
  });

export const dailyTaskSchema = z.object({
  title: z.string().trim().min(1, "Give the ritual a name").max(140),
  day_type: z.enum(["weekday", "weekend", "both"]),
  icon: z.string().max(16).nullable().default(null),
  linked_goal_id: z.string().uuid().nullable().default(null),
});

export const reflectionSchema = z.object({
  week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  win: z.string().max(1000),
  lesson: z.string().max(1000),
  energy: z.number().int().min(1).max(5).nullable(),
});

export type GoalDraftInput = z.input<typeof goalDraftSchema>;
