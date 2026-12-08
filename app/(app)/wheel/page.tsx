"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { AREAS, carriedForward, emptyEntry, GROUP_TONES, MONTHS, WEEKS, weekOfMonth, type AreaKey, type WeekKey, type WheelEntry, type WheelGoal } from "@/lib/life";
import { loadWheel, saveWheelEntry } from "@/lib/life-data";
import { YEAR } from "@/lib/constants";
import { Page } from "@/components/shell";
import { PageGuide } from "@/components/ui/help";
import { AutoText } from "@/components/auto-text";
import { WheelChart } from "@/components/wheel-chart";
import { cn, IconButton, Skeleton } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

export default function WheelPage() {
  const store = useStore();
  const toast = useToast();
  const inYear = store.today.startsWith(`${YEAR}-`);
  const thisMonth = inYear ? Number(store.today.slice(5, 7)) : 1;
  const thisWeek = inYear ? weekOfMonth(Number(store.today.slice(8, 10))) : null;
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState<{ goals: WheelGoal[]; entries: WheelEntry[] } | null>(null);
  const [view, setView] = useState<"average" | WeekKey>("average");

  useEffect(() => {
    loadWheel()
      .then(setData)
      .catch((e: Error) => toast.error(`Couldn't load your wheel: ${e.message}`));
  }, [toast]);

  const entryFor = (area: AreaKey) => data?.entries.find((e) => e.month === month && e.area === area) ?? emptyEntry(month, area);

  const update = async (area: AreaKey, fields: Partial<WheelEntry>) => {
    setData((d) => {
      if (!d) return d;
      const others = d.entries.filter((e) => !(e.month === month && e.area === area));
      return { ...d, entries: [...others, { ...entryFor(area), ...fields }] };
    });
    try {
      await saveWheelEntry(month, area, fields);
    } catch (e) {
      toast.error(`Couldn't save: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  };

  return (
    <Page icon="🎡" title="Wheel of life" wide>
      <p className="-mt-1 text-muted">Nine parts of your life, checked in on every week of {YEAR}.</p>

      <PageGuide>
        <p>Each week, score how satisfied you are with each part of your life, out of 10. At the end of the month, add a word of feedback.</p>
        <p>Your goals from onboarding are already filled in. Change a goal or its &ldquo;why&rdquo; in any month, and the new version carries on into the months after it.</p>
      </PageGuide>

      {/* Month switcher */}
      <div className="mt-6 flex items-center gap-2">
        <IconButton label="Previous month" onClick={() => setMonth((m) => Math.max(1, m - 1))} disabled={month === 1}>
          <ChevronLeft className="h-4 w-4" />
        </IconButton>
        <h2 className="min-w-[9ch] text-2xl font-extrabold tracking-tight">{MONTHS[month - 1]}</h2>
        <IconButton label="Next month" onClick={() => setMonth((m) => Math.min(12, m + 1))} disabled={month === 12}>
          <ChevronRight className="h-4 w-4" />
        </IconButton>
      </div>
      <div className="scrollbar-thin mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {MONTHS.map((m, i) => (
          <button
            key={m}
            onClick={() => setMonth(i + 1)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-sm font-semibold transition-colors",
              month === i + 1 ? "bg-accent text-white dark:text-[#1C1724]" : "bg-hover text-muted hover:bg-pressed",
              inYear && i + 1 === thisMonth && month !== i + 1 && "text-accent"
            )}
          >
            {m.slice(0, 3)}
          </button>
        ))}
      </div>

      {data == null ? (
        <Skeleton className="mt-5 h-[480px] w-full rounded-3xl" />
      ) : (
        <div className="scrollbar-thin mt-5 overflow-x-auto rounded-3xl bg-card shadow-soft">
          <table className="w-full min-w-[1040px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs font-bold uppercase tracking-wide text-muted">
                <th className="w-32 px-4 py-3">Aspect</th>
                {WEEKS.map((w, i) => (
                  <th key={w} className={cn("w-16 px-1 py-3 text-center", month === thisMonth && w === thisWeek && "text-accent")}>
                    Week {i + 1}
                  </th>
                ))}
                <th className="w-[18%] px-3 py-3">Feedback</th>
                <th className="w-[26%] px-3 py-3">Goal set</th>
                <th className="w-[22%] px-3 py-3">Why the goal</th>
              </tr>
            </thead>
            <tbody>
              {AREAS.map((a) => {
                const e = entryFor(a.key);
                const { goal, why } = carriedForward(data.entries, data.goals, month, a.key);
                const tone = GROUP_TONES[a.group];
                return (
                  <tr key={`${month}-${a.key}`} className={cn("border-t border-[var(--line)] align-top", tone)}>
                    <td className="px-4 py-3 font-bold">
                      <span className="mr-1.5">{a.emoji}</span>
                      {a.label}
                    </td>
                    {WEEKS.map((w) => (
                      <td key={w} className="px-1 py-2 text-center">
                        <ScoreInput value={e[w]} onChange={(v) => update(a.key, { [w]: v } as Partial<Record<WeekKey, number | null>>)} label={`${a.label}, ${w.replace("week", "week ")}`} />
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      <AutoText value={e.feedback} maxLength={600} placeholder="—" label={`${a.label} feedback`} onSave={(t) => update(a.key, { feedback: t })} />
                    </td>
                    <td className="px-3 py-2">
                      <AutoText value={goal} maxLength={600} placeholder="Set a goal" label={`${a.label} goal`} onSave={(t) => update(a.key, { goal: t })} />
                    </td>
                    <td className="px-3 py-2">
                      <AutoText value={why} maxLength={600} placeholder="Why it matters" label={`${a.label}: why the goal`} onSave={(t) => update(a.key, { why: t })} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-faint">Scores are out of 10: how satisfied you are with that part of life that week. Days 29–31 count towards week 4.</p>

      {data != null && (
        <section className="mt-8 rounded-3xl bg-card p-5 shadow-soft md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Your wheel in {MONTHS[month - 1]}</h2>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which scores to show">
              {(["average", ...WEEKS] as const).map((v, i) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={cn("rounded-full px-3 py-1 text-sm font-semibold transition-colors", view === v ? "bg-accent text-white dark:text-[#1C1724]" : "bg-hover text-muted hover:bg-pressed")}
                >
                  {v === "average" ? "Month average" : `Week ${i}`}
                </button>
              ))}
            </div>
          </div>
          {(() => {
            const scores = Object.fromEntries(
              AREAS.map((a) => {
                const e = entryFor(a.key);
                if (view !== "average") return [a.key, e[view]];
                const n = WEEKS.map((w) => e[w]).filter((x): x is number => x != null);
                return [a.key, n.length ? Math.round((n.reduce((s, x) => s + x, 0) / n.length) * 10) / 10 : null];
              })
            ) as Record<AreaKey, number | null>;
            const notes = Object.fromEntries(AREAS.map((a) => [a.key, carriedForward(data.entries, data.goals, month, a.key).goal])) as Record<AreaKey, string>;
            const empty = AREAS.every((a) => scores[a.key] == null);
            return (
              <>
                <WheelChart scores={scores} notes={notes} className="mx-auto mt-4 max-w-[520px]" />
                {empty && <p className="mt-2 text-center text-sm text-muted">Fill in some scores above and your wheel takes shape here.</p>}
              </>
            );
          })()}
        </section>
      )}
    </Page>
  );
}

/** A 1–10 score; anything else clears it. Saves when you leave the box. */
function ScoreInput({ value, onChange, label }: { value: number | null; onChange: (v: number | null) => void; label: string }) {
  const [text, setText] = useState(value == null ? "" : String(value));
  useEffect(() => setText(value == null ? "" : String(value)), [value]);

  const commit = () => {
    const n = Number(text);
    const next = text.trim() === "" || !Number.isInteger(n) || n < 1 || n > 10 ? null : n;
    setText(next == null ? "" : String(next));
    if (next !== value) onChange(next);
  };

  return (
    <input
      value={text}
      onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      inputMode="numeric"
      aria-label={label}
      placeholder="–"
      className="h-9 w-11 rounded-lg bg-card/70 text-center text-base font-bold tabular-nums outline-none placeholder:text-faint focus:bg-card focus:shadow-[inset_0_0_0_1.5px_rgb(var(--accent)/0.55)]"
    />
  );
}
