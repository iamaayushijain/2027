"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, GripVertical, Plus, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { saveGoal } from "@/app/actions";
import { scoreClarity, vagueHint } from "@/lib/clarity";
import {
  CATEGORIES,
  CLARITY_GOOD,
  EMOJI_CHOICES,
  MAX_MILESTONES,
  METRIC_SUGGESTIONS,
  MIN_MILESTONES,
  NOT_SACRIFICING_PILLS,
  QUARTER_PICKS,
  SHARP_EXAMPLES,
  TAG_COLORS,
  YEAR_END,
  YEAR_START,
} from "@/lib/constants";
import { addDays, diffDays, formatShort, weekStart } from "@/lib/dates";
import { emptyMilestone, newKey, suggestTitle } from "@/lib/draft";
import { celebrateBig } from "@/lib/celebrate";
import type { GoalDraft, MetricDirection, TagColor } from "@/lib/types";
import { Button, Callout, cn, ProgressBar, Tag, ToggleBlock } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

type StepId =
  | "dream"
  | "category"
  | "outcome"
  | "metric"
  | "numbers"
  | "done"
  | "scope"
  | "date"
  | "why"
  | "why_deeper"
  | "cost"
  | "identity"
  | "sacrifice"
  | "obstacles"
  | "ifthen"
  | "reality"
  | "milestones"
  | "first_action"
  | "summary";

const STEPS: { id: StepId; chapter: string }[] = [
  { id: "dream", chapter: "The dream" },
  { id: "category", chapter: "The dream" },
  { id: "outcome", chapter: "Make it specific" },
  { id: "metric", chapter: "Make it specific" },
  { id: "numbers", chapter: "Make it specific" },
  { id: "done", chapter: "Make it specific" },
  { id: "scope", chapter: "Make it specific" },
  { id: "date", chapter: "Make it specific" },
  { id: "why", chapter: "Why it matters" },
  { id: "why_deeper", chapter: "Why it matters" },
  { id: "cost", chapter: "Why it matters" },
  { id: "identity", chapter: "Why it matters" },
  { id: "sacrifice", chapter: "Boundaries & reality" },
  { id: "obstacles", chapter: "Boundaries & reality" },
  { id: "ifthen", chapter: "Boundaries & reality" },
  { id: "reality", chapter: "Boundaries & reality" },
  { id: "milestones", chapter: "The path" },
  { id: "first_action", chapter: "The path" },
  { id: "summary", chapter: "Your goal contract" },
];

export interface SharpenFlowProps {
  initial: GoalDraft;
  initialStep?: number;
  /** "resharpen" edits an existing committed goal and only saves at the end. */
  mode: "create" | "resharpen";
  today: string;
  onDone: (goalId: string) => void;
  onExit?: () => void;
  exitLabel?: string;
}

export function SharpenFlow({ initial, initialStep = 0, mode, today, onDone, onExit, exitLabel = "Exit" }: SharpenFlowProps) {
  const toast = useToast();
  const [d, setD] = useState<GoalDraft>(initial);
  const steps = useMemo(() => STEPS.filter((s) => !(s.id === "numbers" && d.metric_direction === "binary")), [d.metric_direction]);
  const [index, setIndex] = useState(Math.min(initialStep, steps.length - 1));
  const [saving, setSaving] = useState(false);
  const step = steps[Math.min(index, steps.length - 1)];
  const clarity = scoreClarity(d);

  const dRef = useRef(d);
  dRef.current = d;
  const chain = useRef<Promise<void>>(Promise.resolve());

  const set = <K extends keyof GoalDraft>(key: K, value: GoalDraft[K]) => setD((x) => ({ ...x, [key]: value }));

  // Scaffolds when entering certain steps.
  useEffect(() => {
    if (step.id === "outcome" && !d.outcome.trim()) set("outcome", "By [date], I ");
    if (step.id === "ifthen" && !d.if_then_plan.trim()) set("if_then_plan", "If , then I will ");
    if (step.id === "identity" && !d.identity.trim()) set("identity", "I am someone who ");
    if (step.id === "date" && !d.title.trim()) set("title", suggestTitle(d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  /** Persist progress in the background (create mode only), serialized so ids are reused. */
  const autosave = (nextIndex: number) => {
    if (mode !== "create") return;
    chain.current = chain.current.then(async () => {
      const res = await saveGoal(cleanDraft(dRef.current), "draft", nextIndex);
      if (res.ok && res.id && !dRef.current.id) setD((x) => ({ ...x, id: res.id }));
      if (res.ok && res.id) {
        // pick up milestone ids so the next save updates instead of re-inserting
        dRef.current = { ...dRef.current, id: res.id };
      }
    });
  };

  const go = (delta: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, index + delta));
    if (delta > 0) autosave(next);
    setIndex(next);
  };

  const commit = async () => {
    setSaving(true);
    await chain.current;
    const res = await saveGoal(cleanDraft(dRef.current), mode === "create" ? "commit" : "update", 0);
    setSaving(false);
    if (!res.ok || !res.id) {
      toast.error(res.error ?? "Couldn't save the goal");
      return;
    }
    celebrateBig();
    onDone(res.id);
  };

  const canContinue = stepValid(step.id, d);
  const chapterSteps = steps.filter((s) => s.chapter === step.chapter);
  const chapterIndex = chapterSteps.findIndex((s) => s.id === step.id);

  return (
    <div className="min-h-screen bg-bg">
      {/* top bar */}
      <div className="sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <ProgressBar value={(index + 1) / steps.length} className="h-[3px] rounded-none" />
        <div className="mx-auto flex h-12 max-w-[760px] items-center justify-between px-6">
          <div className="flex items-center gap-2 text-sm text-muted">
            {onExit && (
              <Button
                size="sm"
                aria-label={exitLabel}
                onClick={async () => {
                  if (mode === "create" && dRef.current.raw_dream.trim()) {
                    autosave(index);
                    await chain.current;
                  }
                  onExit();
                }}
              >
                <X className="h-4 w-4" /> <span className="hidden sm:inline">{exitLabel}</span>
              </Button>
            )}
            <span className="hidden truncate sm:inline">
              {d.icon} {d.title || d.raw_dream || "New goal"}
            </span>
          </div>
          <ClarityMeter score={clarity.score} label={clarity.label} />
        </div>
      </div>

      <div className="mx-auto max-w-[760px] px-6 pb-40 pt-10 md:px-12 md:pt-16">
        <div className="mb-3 flex items-center gap-2 text-[13px] font-medium uppercase tracking-wide text-faint">
          <span>{step.chapter}</span>
          {chapterSteps.length > 1 && (
            <span className="normal-case tracking-normal">
              · {chapterIndex + 1} of {chapterSteps.length}
            </span>
          )}
        </div>

        <div key={step.id} className="animate-slide-up">
          <StepBody id={step.id} d={d} set={set} setD={setD} today={today} clarity={clarity} goTo={(id) => setIndex(steps.findIndex((s) => s.id === id))} />
        </div>

        {step.id !== "summary" ? (
          <div className="mt-10 flex items-center gap-2">
            {index > 0 && (
              <Button variant="ghost" onClick={() => go(-1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            )}
            <Button variant="primary" onClick={() => go(1)} disabled={!canContinue}>
              Continue <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="ml-2 hidden text-xs text-faint sm:inline">
              {canContinue ? "or press ⌘/Ctrl + Enter" : stepRequirement(step.id)}
            </span>
            <KeyContinue enabled={canContinue} onContinue={() => go(1)} />
          </div>
        ) : (
          <div className="mt-10 space-y-4">
            {clarity.score < CLARITY_GOOD && (
              <Callout icon="🔍">
                <p className="font-medium">This goal is still a bit fuzzy.</p>
                <p className="mt-0.5 text-sm text-muted">Sharp goals get achieved more often. A couple more details could make a big difference.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setIndex(steps.findIndex((s) => s.id === firstFailingStep(clarity.rules.find((r) => !r.passed)?.id)))}>
                    <Wand2 className="h-3.5 w-3.5" /> Sharpen it
                  </Button>
                </div>
              </Callout>
            )}
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => go(-1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button variant="primary" onClick={commit} disabled={saving}>
                {saving ? "Saving…" : mode === "create" ? (clarity.score < CLARITY_GOOD ? "Commit anyway" : "Commit to this goal") : "Save changes"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function KeyContinue({ enabled, onContinue }: { enabled: boolean; onContinue: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (enabled && e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, onContinue]);
  return null;
}

function cleanDraft(d: GoalDraft): GoalDraft {
  const clean = (s: string, scaffolds: string[]) => (scaffolds.includes(s.trim()) ? "" : s);
  return {
    ...d,
    outcome: clean(d.outcome, ["By [date], I"]),
    if_then_plan: clean(d.if_then_plan, ["If , then I will"]),
    identity: clean(d.identity, ["I am someone who"]),
  };
}

function stepValid(id: StepId, d: GoalDraft): boolean {
  switch (id) {
    case "dream":
      return d.raw_dream.trim().length > 1;
    case "outcome":
      return cleanDraft(d).outcome.trim().length > 5;
    case "date":
      return !!d.target_date && d.title.trim().length > 0;
    case "milestones": {
      const n = d.milestones.filter((m) => m.title.trim()).length;
      return n >= MIN_MILESTONES && n <= MAX_MILESTONES;
    }
    default:
      return true;
  }
}

function stepRequirement(id: StepId): string {
  if (id === "dream") return "Write anything — messy is fine";
  if (id === "outcome") return "Describe the result to continue";
  if (id === "date") return "Pick a date and a short title";
  if (id === "milestones") return `Add at least ${MIN_MILESTONES} milestones`;
  return "";
}

function firstFailingStep(ruleId?: string): StepId {
  switch (ruleId) {
    case "outcome":
      return "outcome";
    case "metric":
      return "metric";
    case "done":
      return "done";
    case "date":
      return "date";
    case "why":
      return "why";
    case "sacrifice":
      return "sacrifice";
    case "ifthen":
      return "ifthen";
    case "milestones":
      return "milestones";
    default:
      return "outcome";
  }
}

/* ─────────────────────────────────────────────────────────────────────────── */

function ClarityMeter({ score, label }: { score: number; label: string }) {
  const color = score >= 90 ? "#448361" : score >= 70 ? "#2383E2" : score >= 40 ? "#CB912F" : "#9B9A97";
  return (
    <div className="flex items-center gap-2 text-xs" title={`Clarity ${score}/100`}>
      <span className="text-faint">Clarity</span>
      <div className="w-20">
        <ProgressBar value={score / 100} color={color} />
      </div>
      <span className="w-24 font-medium" style={{ color }}>
        {label}
      </span>
    </div>
  );
}

function Question({ title, why, children, examples = false }: { title: string; why?: string; children: React.ReactNode; examples?: boolean }) {
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight md:text-[32px]">{title}</h1>
      {why && <p className="mt-2 text-muted">{why}</p>}
      <div className="mt-6">{children}</div>
      {examples && (
        <div className="mt-6 text-sm">
          <ToggleBlock title={<span className="text-sm text-muted">Show examples</span>}>
            <div className="space-y-2.5 pb-1">
              {SHARP_EXAMPLES.map((e) => (
                <div key={e.vague} className="text-sm">
                  <span className="text-faint line-through">{e.vague}</span>
                  <span className="mx-2 text-faint">→</span>
                  <span>{e.sharp}</span>
                </div>
              ))}
            </div>
          </ToggleBlock>
        </div>
      )}
    </div>
  );
}

function TextArea({
  value,
  onChange,
  placeholder,
  rows = 3,
  autoFocus = true,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
      const len = ref.current.value.length;
      ref.current.setSelectionRange(len, len);
    }
  }, [autoFocus]);
  return (
    <textarea
      ref={ref}
      value={value}
      rows={rows}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="input-plain resize-none text-lg leading-relaxed"
    />
  );
}

function Pills<T extends string>({ options, value, onPick, multi = false }: { options: readonly T[]; value: string; onPick: (v: T) => void; multi?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = multi ? value.toLowerCase().includes(o.toLowerCase()) : value === o;
        return (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className={cn(
              "rounded-[3px] px-2 py-0.5 text-sm transition-colors",
              active ? "bg-accent/15 text-accent" : "bg-hover text-muted hover:bg-pressed"
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function VagueHints({ text }: { text: string }) {
  const matches = scoreClarity({ outcome: text }).vague;
  if (!matches.length) return null;
  // Render the sentence with vague words highlighted, plus a hint for the first one.
  const parts: React.ReactNode[] = [];
  let last = 0;
  matches.forEach((m, i) => {
    parts.push(text.slice(last, m.start));
    parts.push(
      <mark key={i} className="rounded-sm px-0.5 text-inherit underline decoration-[#CB912F] decoration-2 underline-offset-4" style={{ background: "var(--vague)" }}>
        {text.slice(m.start, m.end)}
      </mark>
    );
    last = m.end;
  });
  parts.push(text.slice(last));
  return (
    <div className="mt-3 space-y-1.5 rounded-md bg-callout px-3 py-2.5 text-sm">
      <p className="text-muted">{parts}</p>
      <p className="text-[13px] text-[#B7791F] dark:text-[#CA9849]">💡 {vagueHint(matches[0].word)}</p>
    </div>
  );
}

function NumberField({ value, onChange, placeholder, suffix, autoFocus }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; suffix?: string; autoFocus?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <input
        type="number"
        inputMode="decimal"
        autoFocus={autoFocus}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className="input-plain w-36 text-3xl font-semibold tabular-nums"
      />
      {suffix && <span className="text-lg text-muted">{suffix}</span>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */

function StepBody({
  id,
  d,
  set,
  setD,
  today,
  clarity,
  goTo,
}: {
  id: StepId;
  d: GoalDraft;
  set: <K extends keyof GoalDraft>(key: K, value: GoalDraft[K]) => void;
  setD: React.Dispatch<React.SetStateAction<GoalDraft>>;
  today: string;
  clarity: ReturnType<typeof scoreClarity>;
  goTo: (id: StepId) => void;
}) {
  switch (id) {
    case "dream":
      return (
        <Question title="What do you want?" why="Start raw. Messy is fine — we'll sharpen it together in the next few steps." examples>
          <TextArea value={d.raw_dream} onChange={(v) => set("raw_dream", v)} placeholder="e.g. get fit, grow my freelance income, write a book…" rows={2} />
        </Question>
      );

    case "category":
      return (
        <Question title="What area of life is this?" why="Helps suggest good metrics, and gives your goal an icon you'll recognise at a glance.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CATEGORIES.map((c) => (
              <button
                key={c.name}
                onClick={() => setD((x) => ({ ...x, category: c.name, icon: x.icon === "🎯" || CATEGORIES.some((k) => k.icon === x.icon) ? c.icon : x.icon }))}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
                  d.category === c.name ? "bg-accent/10 text-accent shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.5)]" : "shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover"
                )}
              >
                <span className="text-lg">{c.icon}</span> {c.name}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-8 text-sm text-muted">Icon</p>
          <div className="flex flex-wrap gap-1">
            {EMOJI_CHOICES.map((e) => (
              <button
                key={e}
                onClick={() => set("icon", e)}
                className={cn("flex h-9 w-9 items-center justify-center rounded text-xl hover:bg-hover", d.icon === e && "bg-pressed")}
                aria-label={`Icon ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-6 text-sm text-muted">Color</p>
          <ColorPicker value={d.color} onChange={(c) => set("color", c)} />
        </Question>
      );

    case "outcome":
      return (
        <Question title="Describe the exact result, as if it's 31 Dec 2027 and it already happened." why="A specific result is something you can see, count or show someone. Replace [date] and finish the sentence." examples>
          <TextArea value={d.outcome} onChange={(v) => set("outcome", v)} rows={3} />
          {d.raw_dream && (
            <p className="mt-2 text-sm text-faint">
              You started with: <span className="italic">“{d.raw_dream}”</span>
            </p>
          )}
          <VagueHints text={d.outcome} />
          {clarity.rules.find((r) => r.id === "outcome" && !r.passed) && d.outcome.length > 20 && (
            <p className="mt-2 text-[13px] text-muted">💡 {clarity.rules.find((r) => r.id === "outcome")!.hint}</p>
          )}
        </Question>
      );

    case "metric": {
      const suggestions = METRIC_SUGGESTIONS[d.category] ?? [];
      return (
        <Question title="What number tells you you're winning?" why="Progress you can't measure is progress you can't feel. Pick one number — or mark it as a yes-or-no goal.">
          <div className="mb-5 flex flex-wrap gap-1.5">
            {(
              [
                ["increase", "↑ Number goes up"],
                ["decrease", "↓ Number goes down"],
                ["binary", "✓ It's a yes-or-no thing"],
              ] as [MetricDirection, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                onClick={() => set("metric_direction", v)}
                className={cn(
                  "rounded px-2.5 py-1 text-sm transition-colors",
                  d.metric_direction === v ? "bg-accent/10 text-accent shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.5)]" : "shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {d.metric_direction === "binary" ? (
            <Callout icon="✓">
              <p className="text-sm">Got it — no number to track. In two steps you&apos;ll define exactly what “done” looks like, and your milestones will carry the progress.</p>
            </Callout>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                <label className="block">
                  <span className="text-sm text-muted">What is measured</span>
                  <input autoFocus value={d.metric_name} onChange={(e) => set("metric_name", e.target.value)} placeholder="e.g. Body weight" className="input-plain mt-1 text-lg" />
                </label>
                <label className="block">
                  <span className="text-sm text-muted">Unit</span>
                  <input value={d.metric_unit} onChange={(e) => set("metric_unit", e.target.value)} placeholder="kg, ₹, books…" className="input-plain mt-1 text-lg" />
                </label>
              </div>
              {suggestions.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[13px] text-faint">Suggestions for {d.category}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((s) => (
                      <button
                        key={s.name}
                        onClick={() => setD((x) => ({ ...x, metric_name: s.name, metric_unit: s.unit, metric_direction: s.direction }))}
                        className="rounded-[3px] bg-hover px-2 py-0.5 text-sm text-muted hover:bg-pressed"
                      >
                        {s.name} <span className="text-faint">({s.unit})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Question>
      );
    }

    case "numbers": {
      const delta = d.baseline_value != null && d.target_value != null ? d.target_value - d.baseline_value : null;
      const wrongWay =
        delta != null && ((d.metric_direction === "increase" && delta < 0) || (d.metric_direction === "decrease" && delta > 0));
      return (
        <Question title="Where are you today, and where will you be?" why={`Be honest about today. ${d.metric_name || "Your number"} is the line you'll watch move all year.`}>
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <p className="mb-1 text-sm text-muted">Today</p>
              <NumberField autoFocus value={d.baseline_value} onChange={(v) => set("baseline_value", v)} placeholder="72" suffix={d.metric_unit} />
            </div>
            <div className="pb-3 text-2xl text-faint">→</div>
            <div>
              <p className="mb-1 text-sm text-muted">Target</p>
              <NumberField value={d.target_value} onChange={(v) => set("target_value", v)} placeholder="65" suffix={d.metric_unit} />
            </div>
          </div>
          {delta != null && (
            <p className={cn("mt-5 text-sm", wrongWay ? "text-[#D44C47]" : "text-muted")}>
              {wrongWay
                ? `Heads up: you said this number should go ${d.metric_direction === "increase" ? "up" : "down"}.`
                : `That's a change of ${delta > 0 ? "+" : ""}${delta.toLocaleString("en-IN")} ${d.metric_unit}.`}
            </p>
          )}
        </Question>
      );
    }

    case "done":
      return (
        <Question title="How will you know, without any doubt, that it's done?" why="Describe the evidence — something you could screenshot or show a friend. Not a feeling.">
          <TextArea value={d.definition_of_done} onChange={(v) => set("definition_of_done", v)} placeholder="e.g. The official race result page shows a time under 2:00:00" rows={2} />
        </Question>
      );

    case "scope":
      return (
        <Question title="What's in, and what's out?" why="Saying what this goal is NOT protects it from quietly growing into something impossible.">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-[#448361]">In scope</span>
              <textarea autoFocus value={d.scope_in} onChange={(e) => set("scope_in", e.target.value)} rows={4} placeholder="e.g. Running, strength training twice a week" className="input-plain mt-1 resize-none" />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-[#D44C47]">Out of scope</span>
              <textarea value={d.scope_out} onChange={(e) => set("scope_out", e.target.value)} rows={4} placeholder="e.g. Full marathon, strict diet" className="input-plain mt-1 resize-none" />
            </label>
          </div>
        </Question>
      );

    case "date":
      return (
        <Question title="By when?" why="A date turns a wish into a plan. Pick any day in 2027.">
          <div className="flex flex-wrap items-center gap-2">
            {QUARTER_PICKS.map((q) => (
              <button
                key={q.date}
                onClick={() => set("target_date", q.date)}
                className={cn(
                  "rounded px-2.5 py-1 text-sm transition-colors",
                  d.target_date === q.date ? "bg-accent/10 text-accent shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.5)]" : "shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover"
                )}
              >
                {q.label}
              </button>
            ))}
            <input
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={d.target_date ?? ""}
              onChange={(e) => set("target_date", e.target.value || null)}
              className="input-box w-auto"
              aria-label="Target date"
            />
          </div>
          {d.target_date && (
            <p className="mt-3 text-sm text-muted">
              {formatShort(d.target_date)} · {Math.max(0, diffDays(d.target_date, today < YEAR_START ? YEAR_START : today))} days from {today < YEAR_START ? "1 Jan" : "today"}
            </p>
          )}
          <div className="mt-8">
            <span className="text-sm text-muted">Short title (shows in your sidebar)</span>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-2xl">{d.icon}</span>
              <input value={d.title} maxLength={120} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Hit 65 kg" className="input-plain text-2xl font-bold" />
            </div>
          </div>
        </Question>
      );

    case "why":
      return (
        <Question title="Why do you want this?" why="On the hard days, this is what you'll read.">
          <TextArea value={d.why} onChange={(v) => set("why", v)} placeholder="Because…" />
        </Question>
      );

    case "why_deeper":
      return (
        <Question title="And why does that matter to you?" why="The second why is usually the real one.">
          {d.why && <p className="mb-3 text-sm italic text-faint">“{d.why}”</p>}
          <TextArea value={d.why_deeper} onChange={(v) => set("why_deeper", v)} placeholder="Because underneath that…" />
        </Question>
      );

    case "cost":
      return (
        <Question title="If you don't do this, what does the end of 2027 look like?" why="Picture it honestly. Not to scare yourself — to remember the stakes.">
          <TextArea value={d.cost_of_not_doing} onChange={(v) => set("cost_of_not_doing", v)} placeholder="On 31 Dec 2027, if nothing changed…" />
        </Question>
      );

    case "identity":
      return (
        <Question title="Who do you become by achieving this?" why="Goals stick when they're about who you are, not just what you do.">
          <TextArea value={d.identity} onChange={(v) => set("identity", v)} rows={2} />
        </Question>
      );

    case "sacrifice":
      return (
        <Question title="What will you NOT sacrifice for this?" why="Your boundaries. A goal that costs you your health or your people isn't a win.">
          <Pills
            options={NOT_SACRIFICING_PILLS}
            value={d.not_sacrificing}
            multi
            onPick={(p) => {
              const parts = d.not_sacrificing.split(",").map((s) => s.trim()).filter(Boolean);
              const has = parts.some((x) => x.toLowerCase() === p.toLowerCase());
              set("not_sacrificing", (has ? parts.filter((x) => x.toLowerCase() !== p.toLowerCase()) : [...parts, p]).join(", "));
            }}
          />
          <div className="mt-4">
            <TextArea value={d.not_sacrificing} onChange={(v) => set("not_sacrificing", v)} rows={2} placeholder="e.g. 7 hours of sleep, Sunday dinners with family" />
          </div>
        </Question>
      );

    case "obstacles":
      return (
        <Question title="What will most likely get in your way?" why="Name it now, so it doesn't surprise you in March.">
          <TextArea value={d.obstacles} onChange={(v) => set("obstacles", v)} placeholder="e.g. Late work calls, travel, losing motivation after the first month" />
        </Question>
      );

    case "ifthen":
      return (
        <Question title="Your if-then plan" why="Decide now what you'll do when that obstacle shows up. “If ___, then I will ___.”">
          {d.obstacles && <p className="mb-3 text-sm italic text-faint">Obstacles: “{d.obstacles}”</p>}
          <TextArea value={d.if_then_plan} onChange={(v) => set("if_then_plan", v)} rows={2} />
          <p className="mt-2 text-sm text-faint">e.g. “If I miss a run on Tuesday, then I run Wednesday morning before work.”</p>
        </Question>
      );

    case "reality": {
      const conf = d.confidence ?? 7;
      return (
        <Question title="How many hours a week can you honestly give this?" why="Be realistic — not heroic.">
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={d.weekly_time_commitment ?? 5}
              onChange={(e) => set("weekly_time_commitment", Number(e.target.value))}
              className="w-full max-w-sm accent-[rgb(var(--accent))]"
              aria-label="Hours per week"
            />
            <span className="w-24 text-2xl font-semibold tabular-nums">{d.weekly_time_commitment ?? 5}h</span>
          </div>
          <h2 className="mt-10 text-xl font-semibold">How confident are you that you&apos;ll achieve it?</h2>
          <div className="mt-3 flex flex-wrap gap-1">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => set("confidence", n)}
                className={cn("h-9 w-9 rounded text-sm font-medium tabular-nums transition-colors", conf === n ? "bg-accent text-white" : "bg-hover text-muted hover:bg-pressed")}
              >
                {n}
              </button>
            ))}
          </div>
          {conf < 7 && (
            <Callout icon="🤔" className="mt-5">
              <p className="text-sm font-medium">What would make this an 8?</p>
              <p className="mt-0.5 text-sm text-muted">Consider a smaller target, a later date, or more time per week. A goal you believe in is one you&apos;ll keep showing up for.</p>
              <div className="mt-2 flex gap-2">
                {d.metric_direction !== "binary" && (
                  <Button size="sm" variant="outline" onClick={() => goTo("numbers")}>
                    Adjust target
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => goTo("date")}>
                  Adjust date
                </Button>
              </div>
            </Callout>
          )}
        </Question>
      );
    }

    case "milestones":
      return <MilestonesStep d={d} setD={setD} today={today} />;

    case "first_action":
      return (
        <Question title="What's the very first step you'll take this week?" why="Small and concrete. It'll show up on your Today page as a one-time to-do.">
          <TextArea value={d.first_action} onChange={(v) => set("first_action", v)} rows={2} placeholder="e.g. Buy running shoes and schedule 3 runs in my calendar" />
        </Question>
      );

    case "summary":
      return <GoalContract d={d} clarity={clarity} />;
  }
}

function ColorPicker({ value, onChange }: { value: TagColor; onChange: (c: TagColor) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(Object.keys(TAG_COLORS) as TagColor[])
        .filter((c) => c !== "default")
        .map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            aria-label={`Color ${c}`}
            className={cn("h-7 w-7 rounded-full transition-transform hover:scale-110", value === c && "ring-2 ring-offset-2 ring-offset-bg")}
            style={{ background: TAG_COLORS[c].solid, ["--tw-ring-color" as string]: TAG_COLORS[c].solid }}
          />
        ))}
    </div>
  );
}

function MilestonesStep({ d, setD, today }: { d: GoalDraft; setD: React.Dispatch<React.SetStateAction<GoalDraft>>; today: string }) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const filledCount = d.milestones.filter((m) => m.title.trim()).length;

  const update = (key: string, fields: Partial<GoalDraft["milestones"][number]>) =>
    setD((x) => ({ ...x, milestones: x.milestones.map((m) => (m.key === key ? { ...m, ...fields } : m)) }));

  const addAfter = (key: string | null) => {
    if (d.milestones.length >= MAX_MILESTONES) return;
    const m = emptyMilestone();
    setD((x) => {
      const i = key ? x.milestones.findIndex((y) => y.key === key) : x.milestones.length - 1;
      const ms = [...x.milestones];
      ms.splice(i + 1, 0, m);
      return { ...x, milestones: ms };
    });
    setTimeout(() => refs.current[m.key]?.focus(), 0);
  };

  const remove = (key: string) => setD((x) => ({ ...x, milestones: x.milestones.filter((m) => m.key !== key) }));

  const move = (from: string, to: string) =>
    setD((x) => {
      const ms = [...x.milestones];
      const a = ms.findIndex((m) => m.key === from);
      const b = ms.findIndex((m) => m.key === to);
      if (a < 0 || b < 0) return x;
      const [item] = ms.splice(a, 1);
      ms.splice(b, 0, item);
      return { ...x, milestones: ms };
    });

  const canAutoSplit = d.metric_direction !== "binary" && d.baseline_value != null && d.target_value != null && !!d.target_date;

  const autoSplit = () => {
    if (!canAutoSplit) return;
    const n = 4;
    const start = today < YEAR_START ? YEAR_START : today;
    const totalDays = Math.max(7, diffDays(d.target_date!, start));
    const unit = d.metric_unit === "₹" ? "" : d.metric_unit ? ` ${d.metric_unit}` : "";
    const fmt = (v: number) => (d.metric_unit === "₹" ? `₹${v.toLocaleString("en-IN")}` : v.toLocaleString("en-IN"));
    const ms = Array.from({ length: n }, (_, i) => {
      const frac = (i + 1) / n;
      const raw = d.baseline_value! + (d.target_value! - d.baseline_value!) * frac;
      const v = Math.abs(d.target_value! - d.baseline_value!) >= 20 ? Math.round(raw) : Math.round(raw * 10) / 10;
      const when = weekStart(addDays(start, Math.round(totalDays * frac)));
      return {
        key: newKey(),
        title: `${d.metric_name || "Reach"} ${fmt(v)}${unit}`,
        done_when: `${d.metric_name || "Value"} logged at ${fmt(v)}${unit} or better`,
        target_week: when > YEAR_END ? null : when,
      };
    });
    // keep any existing ids out — auto-split replaces the list
    setD((x) => ({ ...x, milestones: ms }));
  };

  return (
    <Question title="Break it into milestones" why={`${MIN_MILESTONES}–${MAX_MILESTONES} checkpoints from today to done. Each needs a “done when” so there's no debate about whether it's finished.`}>
      <div className="mb-3 flex items-center justify-between">
        <span className={cn("text-sm", filledCount < MIN_MILESTONES ? "text-[#CB912F]" : "text-faint")}>
          {filledCount} of {MAX_MILESTONES} · min {MIN_MILESTONES}
        </span>
        {canAutoSplit && (
          <Button size="sm" variant="ghost" onClick={autoSplit}>
            <Sparkles className="h-3.5 w-3.5" /> Auto-split {d.baseline_value} → {d.target_value}
          </Button>
        )}
      </div>
      <div className="space-y-1">
        {d.milestones.map((m, i) => (
          <div
            key={m.key}
            draggable
            onDragStart={() => setDragKey(m.key)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragKey && dragKey !== m.key) move(dragKey, m.key);
            }}
            onDragEnd={() => setDragKey(null)}
            className={cn("group -ml-8 flex items-start gap-1 rounded py-1 pl-1", dragKey === m.key && "opacity-50")}
          >
            <span className="mt-2 flex h-5 w-6 cursor-grab items-center justify-center text-faint opacity-0 group-hover:opacity-100" aria-hidden>
              <GripVertical className="h-4 w-4" />
            </span>
            <span className={cn("mt-2.5 h-4 w-4 shrink-0 rounded-[3px] shadow-[inset_0_0_0_1.5px_rgb(var(--fg)/0.45)]", m.status === "done" && "bg-accent shadow-none")} aria-hidden />
            <div className="min-w-0 flex-1">
              <input
                ref={(el) => {
                  refs.current[m.key] = el;
                }}
                value={m.title}
                onChange={(e) => update(m.key, { title: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    addAfter(m.key);
                  }
                  if (e.key === "Backspace" && !m.title && d.milestones.length > 1) {
                    e.preventDefault();
                    const prev = d.milestones[i - 1];
                    remove(m.key);
                    if (prev) setTimeout(() => refs.current[prev.key]?.focus(), 0);
                  }
                }}
                autoFocus={i === 0 && !m.title}
                placeholder={i === 0 ? "e.g. Run 5 km without stopping" : "Milestone"}
                className="input-plain py-1"
              />
              <div className="flex flex-wrap items-center gap-x-2">
                <input
                  value={m.done_when}
                  onChange={(e) => update(m.key, { done_when: e.target.value })}
                  placeholder="Done when…"
                  className="input-plain flex-1 py-0.5 text-sm text-muted"
                />
                <input
                  type="date"
                  value={m.target_week ?? ""}
                  min={YEAR_START}
                  max={YEAR_END}
                  onChange={(e) => update(m.key, { target_week: e.target.value || null })}
                  className="rounded bg-transparent px-1 text-xs text-faint hover:bg-hover"
                  aria-label="Target week"
                />
              </div>
            </div>
            <button onClick={() => remove(m.key)} className="mt-2 rounded p-1 text-faint opacity-0 hover:bg-hover group-hover:opacity-100" aria-label="Remove milestone">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      {d.milestones.length < MAX_MILESTONES && (
        <button onClick={() => addAfter(null)} className="mt-1 flex items-center gap-1.5 rounded px-1 py-1 text-sm text-faint hover:bg-hover">
          <Plus className="h-4 w-4" /> Add milestone
        </button>
      )}
      <p className="mt-4 text-xs text-faint">Tip: press Enter to add the next one, Backspace on an empty line to remove it. Drag ⋮⋮ to reorder.</p>
    </Question>
  );
}

export function GoalContract({ d, clarity }: { d: GoalDraft; clarity: ReturnType<typeof scoreClarity> }) {
  const ms = d.milestones.filter((m) => m.title.trim());
  const Row = ({ label, value }: { label: string; value?: React.ReactNode }) =>
    value ? (
      <div className="flex gap-3 py-1.5 text-sm">
        <div className="w-36 shrink-0 text-muted">{label}</div>
        <div className="min-w-0 flex-1 whitespace-pre-wrap">{value}</div>
      </div>
    ) : null;
  return (
    <div>
      <div className="text-5xl">{d.icon}</div>
      <h1 className="mt-3 text-[36px] font-bold leading-tight tracking-tight">{d.title || "Untitled goal"}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Tag color={d.color}>{d.category}</Tag>
        <span className="text-sm text-muted">Clarity {clarity.score}/100 · {clarity.label}</span>
      </div>
      <p className="mt-6 text-xl font-medium leading-relaxed">{cleanDraft(d).outcome}</p>
      <div className="my-6 h-px bg-[var(--line)]" />
      <Row label="Metric" value={d.metric_direction === "binary" ? "Yes / no" : d.metric_name ? `${d.metric_name}${d.metric_unit ? ` (${d.metric_unit})` : ""}` : undefined} />
      <Row label="Baseline → target" value={d.metric_direction !== "binary" && d.baseline_value != null && d.target_value != null ? `${d.baseline_value} → ${d.target_value} ${d.metric_unit}` : undefined} />
      <Row label="Done when" value={d.definition_of_done} />
      <Row label="In scope" value={d.scope_in} />
      <Row label="Out of scope" value={d.scope_out} />
      <Row label="Target date" value={d.target_date ? formatShort(d.target_date) : undefined} />
      <Row label="Why" value={d.why} />
      <Row label="The deeper why" value={d.why_deeper} />
      <Row label="If I don't" value={d.cost_of_not_doing} />
      <Row label="I become" value={cleanDraft(d).identity} />
      <Row label="Won't sacrifice" value={d.not_sacrificing} />
      <Row label="If-then plan" value={cleanDraft(d).if_then_plan} />
      <Row label="Time / week" value={d.weekly_time_commitment != null ? `${d.weekly_time_commitment} hours` : undefined} />
      <Row label="Confidence" value={d.confidence != null ? `${d.confidence}/10` : undefined} />
      <Row label="First step" value={d.first_action} />
      {ms.length > 0 && (
        <>
          <h3 className="mb-1 mt-6 text-lg font-semibold">Milestones</h3>
          <ol className="space-y-1.5">
            {ms.map((m, i) => (
              <li key={m.key} className="flex gap-2 text-sm">
                <span className="w-5 text-faint">{i + 1}.</span>
                <span>
                  {m.title}
                  {m.done_when && <span className="text-muted"> — done when {m.done_when}</span>}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      {clarity.rules.some((r) => !r.passed) && (
        <div className="mt-6 space-y-1 rounded-md bg-callout px-4 py-3 text-sm">
          <p className="font-medium">To sharpen further</p>
          {clarity.rules
            .filter((r) => !r.passed)
            .map((r) => (
              <p key={r.id} className="text-muted">
                · {r.hint} <span className="text-faint">(+{r.points})</span>
              </p>
            ))}
        </div>
      )}
    </div>
  );
}
