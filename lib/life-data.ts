"use client";

import { createClient } from "@/lib/supabase/client";
import { QUESTIONS, type AreaKey, type LifeAnswer, type QuestionKey, type Reflection, type WheelEntry, type WheelGoal } from "@/lib/life";

/** Reads and writes for the life plan. Every call runs as the signed-in user, so RLS keeps it to their rows. */

type Result<T> = { data: T | null; error: { message: string } | null };

async function userId() {
  const {
    data: { user },
  } = await createClient().auth.getUser();
  if (!user) throw new Error("You are signed out. Please sign in again.");
  return user.id;
}

function check<T>({ data, error }: Result<T>): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export async function loadAnswers(): Promise<LifeAnswer[]> {
  const rows = check<LifeAnswer[]>(await createClient().from("life_answers").select("question, answer, image_paths")) ?? [];
  // Answers to retired questions stay in the database but aren't shown.
  return rows.filter((r) => QUESTIONS.some((q) => q.key === r.question));
}

export async function saveAnswer(question: QuestionKey, fields: Partial<Pick<LifeAnswer, "answer" | "image_paths">>) {
  const user_id = await userId();
  check(await createClient().from("life_answers").upsert({ user_id, question, ...fields, updated_at: new Date().toISOString() }, { onConflict: "user_id,question" }));
}

/** The letter to your future self, written during onboarding (a life_answers row, migration 0010). */
export async function loadLetter(): Promise<string> {
  const rows = check<{ answer: string }[]>(await createClient().from("life_answers").select("answer").eq("question", "letter")) ?? [];
  return rows[0]?.answer ?? "";
}

export async function saveLetter(answer: string) {
  const user_id = await userId();
  check(await createClient().from("life_answers").upsert({ user_id, question: "letter", answer, updated_at: new Date().toISOString() }, { onConflict: "user_id,question" }));
}

export async function loadWheel(): Promise<{ goals: WheelGoal[]; entries: WheelEntry[] }> {
  const supabase = createClient();
  const [goals, entries] = await Promise.all([
    supabase.from("wheel_goals").select("area, goal"),
    supabase.from("wheel_entries").select("month, area, week1, week2, week3, week4, feedback, goal, why"),
  ]);
  return { goals: check<WheelGoal[]>(goals) ?? [], entries: check<WheelEntry[]>(entries) ?? [] };
}

export async function saveWheelGoal(area: AreaKey, goal: string) {
  const user_id = await userId();
  check(await createClient().from("wheel_goals").upsert({ user_id, area, goal, updated_at: new Date().toISOString() }, { onConflict: "user_id,area" }));
}

export async function saveWheelEntry(month: number, area: AreaKey, fields: Partial<Omit<WheelEntry, "month" | "area">>) {
  const user_id = await userId();
  check(await createClient().from("wheel_entries").upsert({ user_id, month, area, ...fields, updated_at: new Date().toISOString() }, { onConflict: "user_id,month,area" }));
}

export async function loadReflections(): Promise<Reflection[]> {
  return check<Reflection[]>(await createClient().from("reflections").select("id, date, mood, thoughts").order("date", { ascending: false })) ?? [];
}

export async function saveReflection(date: string, fields: { mood: number | null; thoughts: string }): Promise<Reflection> {
  const user_id = await userId();
  return check<Reflection>(
    await createClient()
      .from("reflections")
      .upsert({ user_id, date, ...fields, updated_at: new Date().toISOString() }, { onConflict: "user_id,date" })
      .select("id, date, mood, thoughts")
      .single()
  );
}
