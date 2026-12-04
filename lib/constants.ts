import type { Category, TagColor } from "./types";

/** Rename the app here. */
export const APP_NAME = "2027";
export const YEAR = 2027;
export const YEAR_START = "2027-01-01";
export const YEAR_END = "2027-12-31";

export const MAX_GOALS = 10;
export const MIN_MILESTONES = 3;
export const MAX_MILESTONES = 10;
/** A day counts towards the streak when at least this share of its rituals is done. */
export const STREAK_THRESHOLD = 0.7;
/** Below this clarity score we gently suggest sharpening the goal. */
export const CLARITY_GOOD = 70;

export const TAG_COLORS: Record<TagColor, { text: string; bg: string; darkText: string; darkBg: string; solid: string }> = {
  default: { text: "#37352F", bg: "rgba(227,226,224,0.5)", darkText: "#D4D4D4", darkBg: "#373737", solid: "#9B9A97" },
  gray: { text: "#787774", bg: "#F1F1EF", darkText: "#9B9B9B", darkBg: "#2F2F2F", solid: "#9B9A97" },
  brown: { text: "#9F6B53", bg: "#F4EEEE", darkText: "#BA856F", darkBg: "#4A3228", solid: "#A27763" },
  orange: { text: "#D9730D", bg: "#FBECDD", darkText: "#C77D48", darkBg: "#5C3B23", solid: "#D9730D" },
  yellow: { text: "#CB912F", bg: "#FBF3DB", darkText: "#CA9849", darkBg: "#564328", solid: "#CB912F" },
  green: { text: "#448361", bg: "#EDF3EC", darkText: "#529E72", darkBg: "#243D30", solid: "#4F9768" },
  blue: { text: "#337EA9", bg: "#E7F3F8", darkText: "#379AD3", darkBg: "#143A4E", solid: "#2E7CD1" },
  purple: { text: "#9065B0", bg: "#F6F3F9", darkText: "#9D68D3", darkBg: "#3C2D49", solid: "#9A6DD7" },
  pink: { text: "#C14C8A", bg: "#FAF1F5", darkText: "#D15796", darkBg: "#4E2C3C", solid: "#C14C8A" },
  red: { text: "#D44C47", bg: "#FDEBEC", darkText: "#E65B58", darkBg: "#522E2A", solid: "#E03E3E" },
};

export const GOAL_COLOR_ORDER: TagColor[] = ["blue", "green", "orange", "purple", "pink", "yellow", "red", "brown", "gray", "default"];

export const CATEGORIES: { name: Category; icon: string }[] = [
  { name: "Health", icon: "🏃" },
  { name: "Career", icon: "💼" },
  { name: "Money", icon: "💰" },
  { name: "Relationships", icon: "❤️" },
  { name: "Learning", icon: "📚" },
  { name: "Creative", icon: "🎨" },
  { name: "Mind", icon: "🧘" },
  { name: "Other", icon: "✨" },
];

export const EMOJI_CHOICES = [
  "🎯", "🏃", "💪", "🧘", "🥗", "😴", "💼", "🚀", "💰", "📈", "🏠", "✈️",
  "❤️", "👨‍👩‍👧", "🤝", "📚", "🧠", "💻", "🎨", "✍️", "🎸", "📷", "🌱", "⭐",
  "🔥", "🏆", "🗣️", "🌍", "🧩", "⛰️", "🚴", "🏊",
];

export const METRIC_SUGGESTIONS: Record<Category, { name: string; unit: string; direction: "increase" | "decrease" }[]> = {
  Health: [
    { name: "Body weight", unit: "kg", direction: "decrease" },
    { name: "10 km run time", unit: "min", direction: "decrease" },
    { name: "Workouts per week", unit: "workouts", direction: "increase" },
    { name: "Average sleep", unit: "hours", direction: "increase" },
  ],
  Money: [
    { name: "Monthly revenue", unit: "₹", direction: "increase" },
    { name: "Savings", unit: "₹", direction: "increase" },
    { name: "Investments", unit: "₹", direction: "increase" },
    { name: "Debt", unit: "₹", direction: "decrease" },
  ],
  Career: [
    { name: "Job offers", unit: "offers", direction: "increase" },
    { name: "Shipped projects", unit: "projects", direction: "increase" },
    { name: "Salary", unit: "₹ LPA", direction: "increase" },
  ],
  Learning: [
    { name: "Books read", unit: "books", direction: "increase" },
    { name: "Courses completed", unit: "courses", direction: "increase" },
    { name: "Practice hours", unit: "hours", direction: "increase" },
  ],
  Creative: [
    { name: "Pieces published", unit: "pieces", direction: "increase" },
    { name: "Followers", unit: "followers", direction: "increase" },
    { name: "Songs written", unit: "songs", direction: "increase" },
  ],
  Relationships: [
    { name: "Quality evenings per month", unit: "evenings", direction: "increase" },
    { name: "Calls with family per week", unit: "calls", direction: "increase" },
  ],
  Mind: [
    { name: "Meditation days per month", unit: "days", direction: "increase" },
    { name: "Screen time per day", unit: "hours", direction: "decrease" },
  ],
  Other: [],
};

export const NOT_SACRIFICING_PILLS = ["Sleep", "Family time", "Health", "Relationships", "Weekends", "Mental peace"];

export const REASON_TAGS = ["Time", "Energy", "Prioritised something else", "Unclear next step", "Life happened"] as const;

export const SHARP_EXAMPLES = [
  { vague: "Get fit", sharp: "By 30 Sep 2027, I run 10 km in under 55 minutes, measured on Strava." },
  { vague: "Make more money", sharp: "By 31 Dec 2027, my freelance income is ₹1,50,000/month for 3 consecutive months." },
  { vague: "Read more", sharp: "I read 24 books in 2027, tracked in my reading list, at least 2 per month." },
  { vague: "Learn to code", sharp: "By 30 Jun 2027, I ship one full-stack web app used by 50 real users." },
];

export const QUARTER_PICKS = [
  { label: "End of Q1", date: "2027-03-31" },
  { label: "End of Q2", date: "2027-06-30" },
  { label: "End of Q3", date: "2027-09-30" },
  { label: "End of Q4", date: "2027-12-31" },
];
