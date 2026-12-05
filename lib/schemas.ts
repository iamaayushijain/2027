import { z } from "zod";

export const dailyTaskSchema = z.object({
  title: z.string().trim().min(1, "Give the ritual a name").max(140),
  day_type: z.enum(["weekday", "weekend", "both"]),
  icon: z.string().max(16).nullable().default(null),
  linked_goal_id: z.string().uuid().nullable().default(null),
});
