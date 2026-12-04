/**
 * Rule-based goal clarity scoring. Pure functions — used live in the browser
 * and re-run on the server whenever a goal is saved.
 */

export const VAGUE_WORDS = [
  "better",
  "more",
  "improve",
  "healthier",
  "successful",
  "a lot",
  "some",
  "fit",
  "happy",
  "grow",
  "learn about",
  "try to",
  "maybe",
  "work on",
];

export interface ClarityInput {
  title?: string | null;
  outcome?: string | null;
  metric_name?: string | null;
  metric_direction?: "increase" | "decrease" | "binary" | null;
  baseline_value?: number | null;
  target_value?: number | null;
  definition_of_done?: string | null;
  target_date?: string | null;
  why?: string | null;
  why_deeper?: string | null;
  not_sacrificing?: string | null;
  if_then_plan?: string | null;
  milestones?: { title: string; done_when: string }[] | null;
}

export interface VagueMatch {
  word: string;
  start: number;
  end: number;
}

export interface ClarityRule {
  id: string;
  points: number;
  passed: boolean;
  hint: string;
}

export interface ClarityResult {
  score: number;
  label: "Vague" | "Getting there" | "Sharp" | "Crystal clear";
  rules: ClarityRule[];
  vague: VagueMatch[];
  penalty: number;
}

const wordCount = (s?: string | null) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;
const filled = (s?: string | null) => (s ?? "").trim().length > 0;
const hasNumber = (s: string) => /\d/.test(s);
const MONTHS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
const hasDate = (s: string) => MONTHS.test(s) || /\b20\d\d\b/.test(s) || /\d{1,2}[/-]\d{1,2}/.test(s);

/** Years and calendar dates don't make a vague word measurable. */
const withoutDates = (s: string) =>
  s
    .replace(/\b(19|20)\d{2}\b/g, "")
    .replace(/\b\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/gi, "")
    .replace(/\b\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?\b/g, "");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Vague words with no number within ~25 characters on either side. */
export function findVagueWords(text: string | null | undefined): VagueMatch[] {
  const t = text ?? "";
  const out: VagueMatch[] = [];
  for (const w of VAGUE_WORDS) {
    const re = new RegExp(`\\b${escape(w)}\\b`, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const start = m.index;
      const end = start + m[0].length;
      const windowText = t.slice(Math.max(0, start - 25), Math.min(t.length, end + 25));
      if (!hasNumber(withoutDates(windowText))) out.push({ word: m[0], start, end });
    }
  }
  // drop overlaps (e.g. "more" inside a longer phrase), keep earliest/longest
  out.sort((a, b) => a.start - b.start || b.end - a.end);
  const result: VagueMatch[] = [];
  for (const m of out) {
    const last = result[result.length - 1];
    if (!last || m.start >= last.end) result.push(m);
  }
  return result;
}

export function scoreClarity(g: ClarityInput): ClarityResult {
  const outcome = (g.outcome ?? "").trim();
  const isBinary = g.metric_direction === "binary";
  const milestones = g.milestones ?? [];

  const rules: ClarityRule[] = [
    {
      id: "outcome",
      points: 20,
      passed: wordCount(outcome) >= 8 && (hasNumber(outcome) || hasDate(outcome)),
      hint: wordCount(outcome) < 8 ? "Describe the result in a full sentence (8+ words)." : "Add a number or a date so you can see progress.",
    },
    {
      id: "metric",
      points: 20,
      passed: isBinary
        ? filled(g.definition_of_done)
        : filled(g.metric_name) && g.baseline_value != null && g.target_value != null && g.baseline_value !== g.target_value,
      hint: isBinary ? "For a yes/no goal, define exactly what 'done' looks like." : "Pick a metric with a starting value and a target.",
    },
    {
      id: "done",
      points: 15,
      passed: wordCount(g.definition_of_done) >= 6,
      hint: "How will you know without any doubt? Describe the evidence (6+ words).",
    },
    { id: "date", points: 10, passed: filled(g.target_date), hint: "Set a target date in 2027." },
    { id: "why", points: 10, passed: filled(g.why) && filled(g.why_deeper), hint: "Answer both the why and the second why." },
    { id: "sacrifice", points: 10, passed: filled(g.not_sacrificing), hint: "Name what you won't give up for this." },
    {
      id: "ifthen",
      points: 10,
      passed: /\bif\b/i.test(g.if_then_plan ?? "") && /\bthen\b/i.test(g.if_then_plan ?? ""),
      hint: "Write it as “If ___, then I will ___.”",
    },
    {
      id: "milestones",
      points: 5,
      passed: milestones.length >= 3 && milestones.every((m) => filled(m.title) && filled(m.done_when)),
      hint: "Add at least 3 milestones, each with a “done when”.",
    },
  ];

  const vague = [...findVagueWords(g.outcome), ...findVagueWords(g.title)];
  const distinct = new Set(vague.map((v) => v.word.toLowerCase()));
  const penalty = distinct.size * 10;

  const raw = rules.reduce((s, r) => s + (r.passed ? r.points : 0), 0) - penalty;
  const score = Math.max(0, Math.min(100, raw));
  return { score, label: clarityLabel(score), rules, vague: findVagueWords(g.outcome), penalty };
}

export function clarityLabel(score: number): ClarityResult["label"] {
  if (score >= 90) return "Crystal clear";
  if (score >= 70) return "Sharp";
  if (score >= 40) return "Getting there";
  return "Vague";
}

export function vagueHint(word: string): string {
  const w = word.toLowerCase();
  if (w === "more" || w === "a lot" || w === "some") return `“${word}” is hard to track — how much, by when?`;
  if (w === "better" || w === "improve") return `“${word}” compared to what? Add a number.`;
  if (w === "fit" || w === "healthier") return `What does “${word}” look like on a scale, a stopwatch or a calendar?`;
  if (w === "try to" || w === "maybe") return `Drop “${word}” — write it as if it already happened.`;
  return `“${word}” is vague — add a number so you can see progress.`;
}
