"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { DayType } from "@/lib/types";
import { cn } from "@/components/ui/primitives";

const DAY_LABEL: Record<DayType, string> = { weekday: "Weekdays", weekend: "Weekends", both: "Every day" };

export function RitualsEditor({ suggestions = [], onAdded }: { suggestions?: string[]; onAdded?: () => void }) {
  const store = useStore();
  const tasks = store.tasks.filter((t) => t.is_active);
  // Rituals that existed when the editor opened don't animate; new ones fly in.
  const initial = useRef<Set<string> | null>(null);
  if (!initial.current && !store.loading) initial.current = new Set(store.tasks.map((t) => t.id));
  const isNew = (id: string) => !!initial.current && !initial.current.has(id);
  const add = async (title: string, day_type: DayType) => {
    onAdded?.();
    await store.addTask({ title, day_type });
  };

  const Section = ({ type }: { type: "weekday" | "weekend" }) => {
    const list = tasks.filter((t) => t.day_type === type || t.day_type === "both");
    return (
      <div>
        <h3 className="mb-1 mt-6 text-lg font-semibold">{type === "weekday" ? "Weekdays" : "Weekends"}</h3>
        {list.length === 0 && <p className="py-1 text-sm italic text-faint">No rituals for {type === "weekday" ? "weekdays" : "weekends"} yet — add one</p>}
        <div className="space-y-0.5">
          {list.map((t) => (
            <div key={t.id + type} className={cn("group flex items-center gap-2 rounded py-0.5", isNew(t.id) && "animate-fly-in")}>
              <span className="h-4 w-4 shrink-0 rounded-full shadow-[inset_0_0_0_2px_rgb(var(--accent)/0.4)]" aria-hidden />
              <input
                defaultValue={t.title}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== t.title) store.updateTask(t.id, { title: v });
                }}
                className="input-plain flex-1 py-0.5"
                aria-label="Ritual name"
              />
              <select
                value={t.day_type}
                onChange={(e) => store.updateTask(t.id, { day_type: e.target.value as DayType })}
                className="rounded bg-transparent px-1 py-0.5 text-xs text-muted hover:bg-hover"
                aria-label="Which days"
              >
                {(Object.keys(DAY_LABEL) as DayType[]).map((d) => (
                  <option key={d} value={d}>
                    {DAY_LABEL[d]}
                  </option>
                ))}
              </select>
              <button onClick={() => store.archiveTask(t.id)} className="rounded p-1 text-faint opacity-0 hover:bg-hover group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${t.title}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <AddRow type={type} add={add} />
      </div>
    );
  };

  return (
    <div>
      {Section({ type: "weekday" })}
      {Section({ type: "weekend" })}
      {suggestions.length > 0 && (
        <div className="mt-6">
          <p className="mb-1.5 text-sm text-muted">Ideas from your goals</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions
              .filter((s) => !tasks.some((t) => t.title.toLowerCase() === s.toLowerCase()))
              .map((s) => (
                <button key={s} onClick={() => add(s, "weekday")} className={cn("rounded-full bg-hover px-3 py-1 text-left text-sm font-semibold text-muted hover:bg-pressed")}>
                  + {s}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AddRow({ type, add }: { type: "weekday" | "weekend"; add: (title: string, day_type: DayType) => Promise<void> }) {
    const [v, setV] = useState("");
    const submit = async () => {
      if (!v.trim()) return;
      await add(v.trim(), type);
      setV("");
    };
    return (
      <div className="mt-0.5 flex items-center gap-2">
        <Plus className="h-4 w-4 text-faint" />
        <input
          value={v}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Add a ritual and press Enter"
          className="input-plain flex-1 py-0.5 text-sm"
        />
      </div>
    );
  }
