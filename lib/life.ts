/** The life plan: "what do I want?" questions, the wheel of life areas, and how months carry forward. */

export const QUESTIONS = [
  { key: "learn", text: "What do you want to learn?", star: true, placeholder: "A language, a skill, an instrument…" },
  { key: "have", text: "What do you want to have?", star: true, placeholder: "A home, savings, a calm morning…" },
  { key: "be", text: "Who do you want to be?", star: true, placeholder: "Someone who is kind, brave, healthy…" },
  { key: "do", text: "What do you want to do?", star: true, placeholder: "Run a half marathon, start a business…" },
  { key: "go", text: "Where do you want to go?", star: false, placeholder: "Places, trips, cities…" },
  { key: "create", text: "What do you want to create?", star: false, placeholder: "Art, a product, a garden…" },
  { key: "contribute", text: "What do you want to contribute to?", star: false, placeholder: "A cause, your community, a friend…" },
  { key: "experience", text: "What do you want to experience?", star: false, placeholder: "Moments, feelings, adventures…" },
  { key: "see", text: "What do you want to see?", star: false, placeholder: "Concerts, wonders, people…" },
  { key: "try", text: "What do you want to try?", star: false, placeholder: "Pottery, surfing, a new food…" },
] as const;
export type QuestionKey = (typeof QUESTIONS)[number]["key"];

export const AREAS = [
  { key: "body", label: "Body", emoji: "💪", group: 0, placeholder: "e.g. Lose 5 kg and keep it off, learn one sport" },
  { key: "mind", label: "Mind", emoji: "🧠", group: 0, placeholder: "e.g. Meditate 3× a week, stay focused" },
  { key: "soul", label: "Soul", emoji: "🌙", group: 0, placeholder: "e.g. Be more self-assured and confident" },
  { key: "mission", label: "Mission", emoji: "🎯", group: 1, placeholder: "e.g. Two paid internships" },
  { key: "money", label: "Money", emoji: "💰", group: 1, placeholder: "e.g. Earn ₹4 LPA, save ₹1 lakh" },
  { key: "growth", label: "Growth", emoji: "🌱", group: 1, placeholder: "e.g. Learn UI/UX and product design" },
  { key: "family", label: "Family", emoji: "🏡", group: 2, placeholder: "e.g. Include them in decisions, share more" },
  { key: "friends", label: "Friends", emoji: "🤝", group: 2, placeholder: "e.g. Throw a great party, call more often" },
  { key: "romance", label: "Romance", emoji: "💞", group: 2, placeholder: "e.g. Go on three trips together" },
] as const;
export type AreaKey = (typeof AREAS)[number]["key"];

/** Background tones for the three groups of the wheel: self, work, love. */
export const GROUP_TONES = ["bg-mint/60", "bg-sky/70", "bg-blush/60"] as const;
export const GROUP_HEX = ["#E4F6EA", "#E3EEFF", "#FFE6F0"] as const;

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKS = ["week1", "week2", "week3", "week4"] as const;
export type WeekKey = (typeof WEEKS)[number];

export interface LifeAnswer {
  question: QuestionKey;
  answer: string;
  image_paths: string[];
}

export interface WheelGoal {
  area: AreaKey;
  goal: string;
}

export interface WheelEntry {
  month: number;
  area: AreaKey;
  week1: number | null;
  week2: number | null;
  week3: number | null;
  week4: number | null;
  feedback: string;
  goal: string | null;
  why: string | null;
}

export interface Reflection {
  id: string;
  date: string;
  mood: number | null;
  thoughts: string;
}

export const MOODS = [
  { value: 1, emoji: "😞", label: "Low" },
  { value: 2, emoji: "😕", label: "Meh" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
] as const;

export function emptyEntry(month: number, area: AreaKey): WheelEntry {
  return { month, area, week1: null, week2: null, week3: null, week4: null, feedback: "", goal: null, why: null };
}

/**
 * The goal and "why" shown for an area in a month. A month's own value wins; otherwise the
 * latest earlier month's value carries forward; the goal finally falls back to the 2027 goal
 * set during onboarding.
 */
export function carriedForward(entries: WheelEntry[], goals: WheelGoal[], month: number, area: AreaKey): { goal: string; why: string } {
  const earlier = entries.filter((e) => e.area === area && e.month <= month).sort((a, b) => b.month - a.month);
  const goal = earlier.find((e) => e.goal != null)?.goal ?? goals.find((g) => g.area === area)?.goal ?? "";
  const why = earlier.find((e) => e.why != null)?.why ?? "";
  return { goal, why };
}

/** Which of the four week columns a day of the month falls in (days 29–31 count as week 4). */
export function weekOfMonth(day: number): WeekKey {
  return WEEKS[Math.min(3, Math.floor((day - 1) / 7))];
}
