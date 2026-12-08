/** The life plan: "what do I want?" questions, the wheel of life areas, and how months carry forward. */

export const QUESTIONS = [
  {
    key: "movie",
    text: "What would the audience in a movie of your life scream at you to do?",
    hint: "Name the one thing you know you should do right now but keep putting off.",
    placeholder: "The thing I keep putting off is…",
    tone: "bg-blush",
  },
  {
    key: "wins",
    text: "If you fast-forward to the end of the year, what are three work wins and three life wins you want?",
    hint: "Keep the list short and concrete.",
    placeholder: "Work wins:\n1.\n2.\n3.\n\nLife wins:\n1.\n2.\n3.",
    tone: "bg-sky",
  },
  {
    key: "leverage",
    text: "If everything else stays the same, where would one change make the biggest difference?",
    hint: "Spot your highest-leverage habit, boundary, or project.",
    placeholder: "If I only changed one thing, it would be…",
    tone: "bg-mint",
  },
  {
    key: "lookback",
    text: "What happened this year that you're proud of, and what didn't go to plan?",
    hint: "Flip through your calendar to spot real wins, challenges, and new relationships.",
    placeholder: "I'm proud that…\nWhat didn't go to plan…\nNew people in my life…",
    tone: "bg-butter",
  },
  {
    key: "why",
    text: "Why do I actually want this goal?",
    hint: "Ask \"why\" five times to get past surface pressure and find what truly motivates you.",
    placeholder: "My goal is…\nWhy? …\nWhy? …\nWhy? …\nWhy? …\nWhy? …",
    tone: "bg-lilac",
  },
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
/** Names for the three groups, used in the wheel chart legend. */
export const GROUP_LABELS = ["Self", "Work", "Love"] as const;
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
