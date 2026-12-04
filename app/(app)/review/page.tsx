"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/lib/store";
import { Page } from "@/components/shell";
import { PageGuide } from "@/components/ui/help";
import { Button, Callout, cn, Empty, H2 } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { formatDayMonth, isoDow } from "@/lib/dates";
import { reflectionSchema } from "@/lib/schemas";
import type { WeeklyReflection } from "@/lib/types";

const ENERGY = ["😴", "😕", "😐", "🙂", "⚡"];

export default function ReviewPage() {
  const store = useStore();
  const toast = useToast();
  const [rows, setRows] = useState<WeeklyReflection[] | null>(null);
  const [win, setWin] = useState("");
  const [lesson, setLesson] = useState("");
  const [energy, setEnergy] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    createClient()
      .from("weekly_reflections")
      .select("*")
      .order("week_start", { ascending: false })
      .then(({ data }: { data: WeeklyReflection[] | null }) => {
        setRows(data ?? []);
        const current = (data ?? []).find((r) => r.week_start === store.week);
        if (current) {
          setWin(current.win);
          setLesson(current.lesson);
          setEnergy(current.energy);
        }
      });
  }, [store.week]);

  const save = async () => {
    const parsed = reflectionSchema.safeParse({ week_start: store.week, win, lesson, energy });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setSaving(true);
    const { data, error } = await createClient()
      .from("weekly_reflections")
      .upsert({ ...parsed.data, user_id: store.profile!.id }, { onConflict: "user_id,week_start" })
      .select("*")
      .single();
    setSaving(false);
    if (error) return toast.error(`Couldn't save: ${error.message}`);
    setRows((r) => [data as WeeklyReflection, ...(r ?? []).filter((x) => x.week_start !== store.week)]);
    toast.show("Reflection saved ✨");
  };

  const firstOfMonth = Number(store.today.slice(8, 10)) <= 7 && isoDow(store.today) >= 6;

  return (
    <Page icon="📝" title="Weekly review">
      <p className="-mt-1 text-muted">Three small questions at the end of each week. Skip whenever you like.</p>

      <PageGuide>
        <p>Once a week, ideally at the weekend, write down your biggest win, one lesson and your energy level (1–5). It takes a minute. Looking back over past weeks helps you notice what works for you.</p>
        <p>Everything is optional. You can come back and edit this week&apos;s answers until the week ends.</p>
      </PageGuide>

      {firstOfMonth && store.activeGoals.length > 0 && (
        <Callout icon="🔁" className="mt-6">
          <p className="font-medium">Monthly re-sharpen check</p>
          <p className="mt-0.5 text-sm text-muted">Is each goal still the right goal — and still sharp? Open a goal and use Re-sharpen if anything has changed.</p>
        </Callout>
      )}

      <H2>Week of {formatDayMonth(store.week)}</H2>
      <div className="space-y-5">
        <label className="block">
          <span className="text-sm font-medium">Biggest win?</span>
          <textarea value={win} onChange={(e) => setWin(e.target.value)} rows={2} className="input-plain mt-1 resize-none" placeholder="Something you're proud of, however small" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">One lesson?</span>
          <textarea value={lesson} onChange={(e) => setLesson(e.target.value)} rows={2} className="input-plain mt-1 resize-none" placeholder="What would you do differently?" />
        </label>
        <div>
          <span className="text-sm font-medium">Energy</span>
          <div className="mt-1.5 flex gap-1">
            {ENERGY.map((e, i) => (
              <button
                key={i}
                onClick={() => setEnergy(energy === i + 1 ? null : i + 1)}
                className={cn("flex h-9 w-12 items-center justify-center gap-1 rounded text-sm", energy === i + 1 ? "bg-accent/15 shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.5)]" : "bg-hover hover:bg-pressed")}
                aria-label={`Energy ${i + 1} of 5`}
                aria-pressed={energy === i + 1}
              >
                {e}
                <span className="text-xs text-muted">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <Button variant="primary" onClick={save} disabled={saving || (!win.trim() && !lesson.trim() && energy == null)}>
          {saving ? "Saving…" : "Save reflection"}
        </Button>
      </div>

      <H2 className="mt-12">Past weeks</H2>
      {rows == null ? null : rows.length === 0 ? (
        <Empty>Your reflections will collect here, week by week.</Empty>
      ) : (
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-muted">
                <th className="py-1.5 pr-3 font-normal">Week</th>
                <th className="px-3 py-1.5 font-normal">Win</th>
                <th className="px-3 py-1.5 font-normal">Lesson</th>
                <th className="py-1.5 pl-3 font-normal">Energy</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--line)] align-top">
                  <td className="whitespace-nowrap py-2 pr-3">{formatDayMonth(r.week_start)}</td>
                  <td className="px-3 py-2">{r.win || <span className="text-faint">—</span>}</td>
                  <td className="px-3 py-2 text-muted">{r.lesson || <span className="text-faint">—</span>}</td>
                  <td className="py-2 pl-3">{r.energy ? `${ENERGY[r.energy - 1]} ${r.energy}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
