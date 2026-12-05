"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { MOODS, type Reflection } from "@/lib/life";
import { loadReflections, saveReflection } from "@/lib/life-data";
import { formatLong, formatShort } from "@/lib/dates";
import { celebrateSmall } from "@/lib/celebrate";
import { Page } from "@/components/shell";
import { PageGuide, SectionHeading } from "@/components/ui/help";
import { RitualsEditor } from "@/components/rituals-editor";
import { Button, Checkbox, cn, Empty, Skeleton, ToggleBlock } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

/** Pastel backgrounds for ritual icons — decoration only, cycled by position. */
const RITUAL_TONES = ["bg-peach", "bg-mint", "bg-sky", "bg-butter", "bg-blush", "bg-lilac"];

export default function RitualsPage() {
  const store = useStore();
  const { today } = store;
  const tasks = store.todaysTasks;
  const doneIds = new Set(store.weekLogs.filter((l) => l.date === today && l.done).map((l) => l.task_id));
  const doneCount = tasks.filter((t) => doneIds.has(t.id)).length;
  const allDone = tasks.length > 0 && doneCount === tasks.length;

  // Celebrate when the last ritual of the day gets ticked.
  const prevAll = useRef<boolean | null>(null);
  useEffect(() => {
    if (store.loading) return;
    if (prevAll.current === false && allDone) celebrateSmall();
    prevAll.current = allDone;
  }, [allDone, store.loading]);

  // 1–9 toggles rituals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 9 && tasks[n - 1]) store.toggleTask(tasks[n - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tasks, store]);

  if (store.loading) return <Skeleton className="mx-auto mt-20 h-96 max-w-[800px] rounded-3xl" />;

  return (
    <Page icon="☀️" title="Daily rituals" properties={<p className="text-muted">{formatLong(today)}</p>}>
      <PageGuide>
        <p>Your non-negotiables: the small things you do every day. Tick them off as you go — you can also press 1–9. Then take a minute to write how today felt.</p>
      </PageGuide>

      <SectionHeading
        title="Today"
        aside={tasks.length > 0 && <span className="text-sm tabular-nums text-faint">{doneCount}/{tasks.length}</span>}
        help={<p>Tap a ritual to tick it, tap again to undo. Rituals can be set for weekdays, weekends or every day — change them under &ldquo;Edit rituals&rdquo;.</p>}
      />
      {tasks.length === 0 ? (
        <Empty>{store.tasks.some((t) => t.is_active) ? "Nothing scheduled for today. Enjoy it." : "No rituals yet — add your first one below."}</Empty>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {tasks.map((t, i) => {
            const done = doneIds.has(t.id);
            return (
              <button
                key={t.id}
                onClick={() => store.toggleTask(t.id)}
                aria-pressed={done}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-2xl p-3 text-left shadow-soft transition-all",
                  done ? "bg-mint/70" : "bg-card hover:-translate-y-0.5 hover:shadow-pop"
                )}
              >
                <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl", RITUAL_TONES[i % RITUAL_TONES.length])}>{t.icon || "✨"}</span>
                <span className={cn("min-w-0 flex-1 font-semibold transition-colors", done && "text-muted line-through decoration-2")}>{t.title}</span>
                {i < 9 && !done && <kbd className="hidden text-[11px] text-faint opacity-0 group-hover:opacity-100 md:inline">{i + 1}</kbd>}
                <Checkbox checked={done} className="h-7 w-7" />
              </button>
            );
          })}
        </div>
      )}
      {allDone && <p className="mt-3 text-sm font-semibold text-muted">All done for today ✨</p>}

      <div className="mt-5 rounded-2xl border-2 border-dashed border-[var(--line)] px-4 py-2">
        <ToggleBlock title={<span className="text-sm font-semibold text-muted">Edit rituals</span>} defaultOpen={!store.tasks.some((t) => t.is_active)}>
          <RitualsEditor />
        </ToggleBlock>
      </div>

      <Reflections today={today} />
    </Page>
  );
}

/** Today's reflection (mood + thoughts) and the ones before it. */
function Reflections({ today }: { today: string }) {
  const toast = useToast();
  const [list, setList] = useState<Reflection[] | null>(null);
  const [mood, setMood] = useState<number | null>(null);
  const [thoughts, setThoughts] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadReflections()
      .then((rows) => {
        setList(rows);
        const mine = rows.find((r) => r.date === today);
        setMood(mine?.mood ?? null);
        setThoughts(mine?.thoughts ?? "");
      })
      .catch((e: Error) => toast.error(`Couldn't load reflections: ${e.message}`));
  }, [today, toast]);

  const todays = list?.find((r) => r.date === today);
  const changed = (mood ?? null) !== (todays?.mood ?? null) || thoughts.trim() !== (todays?.thoughts ?? "");

  const save = async () => {
    setSaving(true);
    try {
      const row = await saveReflection(today, { mood, thoughts: thoughts.trim() });
      setList((l) => [row, ...(l ?? []).filter((r) => r.date !== today)]);
      toast.show("Reflection saved 🌙");
    } catch (e) {
      toast.error(`Couldn't save: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setSaving(false);
    }
  };

  const past = (list ?? []).filter((r) => r.date !== today);

  return (
    <section>
      <SectionHeading title="Reflection" help={<p>A minute at the end of the day: how you feel, and anything on your mind. One per day — you can come back and edit today&apos;s. Past reflections are listed below.</p>} />
      <div className="rounded-2xl bg-card p-4 shadow-soft">
        <p className="text-sm font-semibold">How are you feeling today?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m.value}
              onClick={() => setMood(mood === m.value ? null : m.value)}
              aria-pressed={mood === m.value}
              className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors", mood === m.value ? "bg-accent/15 text-accent shadow-[inset_0_0_0_1.5px_rgb(var(--accent)/0.5)]" : "bg-hover text-muted hover:bg-pressed")}
            >
              <span className="text-lg">{m.emoji}</span> {m.label}
            </button>
          ))}
        </div>
        <textarea
          value={thoughts}
          onChange={(e) => setThoughts(e.target.value)}
          maxLength={4000}
          rows={4}
          placeholder="What's on your mind? What happened today, what you're grateful for, what you learned…"
          className="input-box mt-3 resize-y text-[15px] leading-relaxed"
        />
        <div className="mt-2 flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={save} disabled={saving || !changed || (!mood && !thoughts.trim())}>
            {saving ? "Saving…" : todays ? "Update reflection" : "Save reflection"}
          </Button>
          {todays && !changed && <span className="text-xs text-faint">Saved ✓</span>}
        </div>
      </div>

      <h3 className="mb-2 mt-8 text-lg font-bold">Past reflections</h3>
      {list == null ? (
        <Skeleton className="h-24 w-full rounded-2xl" />
      ) : past.length === 0 ? (
        <Empty>Your reflections will collect here, day by day.</Empty>
      ) : (
        <div className="space-y-2">
          {past.map((r) => {
            const m = MOODS.find((x) => x.value === r.mood);
            return (
              <div key={r.id} className="rounded-2xl bg-card/70 px-4 py-3 shadow-soft">
                <p className="text-xs font-bold text-muted">
                  {formatShort(r.date)}
                  {m && (
                    <span className="ml-2">
                      {m.emoji} {m.label}
                    </span>
                  )}
                </p>
                {r.thoughts && <p className="mt-1 whitespace-pre-wrap text-[15px]">{r.thoughts}</p>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
