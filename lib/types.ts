export type DayType = "weekday" | "weekend" | "both";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string;
  onboarding_completed: boolean;
  onboarding_step: number;
  learning_mode?: boolean;
  serif: boolean;
  /** Satisfaction per wheel area (1–10) as scored during onboarding; migration 0009. */
  wheel_baseline?: Record<string, number> | null;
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
