export type TagColor =
  | "default"
  | "gray"
  | "brown"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "pink"
  | "red";

export type Category = "Health" | "Career" | "Money" | "Relationships" | "Learning" | "Creative" | "Mind" | "Other";
export type GoalStatus = "draft" | "active" | "achieved" | "archived";
export type MetricDirection = "increase" | "decrease" | "binary";
export type MilestoneStatus = "pending" | "active" | "done";
export type CheckType = "start" | "mid" | "end";
export type CheckResult = "done" | "missed";
export type DayType = "weekday" | "weekend" | "both";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string;
  onboarding_completed: boolean;
  onboarding_step: number;
  practice_mode: boolean;
  learning_mode?: boolean;
  serif: boolean;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  raw_dream: string;
  icon: string;
  color: TagColor;
  category: Category;
  outcome: string;
  metric_name: string | null;
  metric_unit: string | null;
  metric_direction: MetricDirection;
  baseline_value: number | null;
  target_value: number | null;
  current_value: number | null;
  definition_of_done: string;
  scope_in: string;
  scope_out: string;
  identity: string;
  why: string;
  why_deeper: string;
  cost_of_not_doing: string;
  not_sacrificing: string;
  obstacles: string;
  if_then_plan: string;
  weekly_time_commitment: number | null;
  confidence: number | null;
  first_action: string;
  first_action_done: boolean;
  start_date: string;
  target_date: string | null;
  clarity_score: number;
  position: number;
  status: GoalStatus;
  draft_step: number;
  achieved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  done_when: string;
  position: number;
  target_week: string | null;
  status: MilestoneStatus;
  completed_at: string | null;
  created_at: string;
}

export interface MilestoneCheck {
  id: string;
  user_id: string;
  goal_id: string;
  milestone_id: string | null;
  week_start: string;
  check_type: CheckType;
  result: CheckResult;
  reason: string | null;
  reason_tag: string | null;
  created_at: string;
}

export interface MetricLog {
  id: string;
  user_id: string;
  goal_id: string;
  week_start: string;
  value: number;
  note: string | null;
  created_at: string;
}

export interface DailyTask {
  id: string;
  user_id: string;
  title: string;
  icon: string | null;
  day_type: DayType;
  linked_goal_id: string | null;
  position: number;
  is_active: boolean;
  active_from: string;
  archived_on: string | null;
  created_at: string;
}

export interface DailyTaskLog {
  id: string;
  user_id: string;
  task_id: string;
  date: string;
  done: boolean;
  created_at: string;
}

export interface WeeklyReflection {
  id: string;
  user_id: string;
  week_start: string;
  win: string;
  lesson: string;
  energy: number | null;
  created_at: string;
}

/** Shape edited by the Sharpen flow (a goal plus its milestones). */
export interface GoalDraft {
  id?: string;
  title: string;
  raw_dream: string;
  icon: string;
  color: TagColor;
  category: Category;
  outcome: string;
  metric_name: string;
  metric_unit: string;
  metric_direction: MetricDirection;
  baseline_value: number | null;
  target_value: number | null;
  definition_of_done: string;
  scope_in: string;
  scope_out: string;
  identity: string;
  why: string;
  why_deeper: string;
  cost_of_not_doing: string;
  not_sacrificing: string;
  obstacles: string;
  if_then_plan: string;
  weekly_time_commitment: number | null;
  confidence: number | null;
  first_action: string;
  target_date: string | null;
  milestones: MilestoneDraft[];
}

export interface MilestoneDraft {
  id?: string;
  key: string;
  title: string;
  done_when: string;
  target_week: string | null;
  status?: MilestoneStatus;
}
