"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BarChart3, CalendarDays, CheckCircle2, NotebookPen, Plus, Search, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn, Modal } from "@/components/ui/primitives";

interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const store = useStore();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      router.push(href);
      onClose();
    };
    const base: Item[] = [
      { id: "today", label: "Today", icon: <CalendarDays className="h-4 w-4" />, run: go("/today") },
      { id: "checkin", label: "Check in", hint: "Milestone check-in on Today", icon: <CheckCircle2 className="h-4 w-4" />, run: go("/today#checkin") },
      { id: "goals", label: "Goals", icon: <Target className="h-4 w-4" />, run: go("/goals") },
      { id: "progress", label: "Progress", icon: <BarChart3 className="h-4 w-4" />, run: go("/progress") },
      { id: "review", label: "Weekly review", icon: <NotebookPen className="h-4 w-4" />, run: go("/review") },
      { id: "new", label: "New goal", hint: "Sharpen a new goal", icon: <Plus className="h-4 w-4" />, run: go("/goals/new") },
      { id: "ritual", label: "Add daily ritual", icon: <Plus className="h-4 w-4" />, run: go("/today#rituals") },
    ];
    const goals: Item[] = store.goals
      .filter((g) => g.status !== "archived")
      .flatMap((g) => [
        { id: g.id, label: g.title || "Untitled", hint: "Goal", icon: <span>{g.icon}</span>, run: go(`/goals/${g.id}`) },
        ...(g.metric_direction !== "binary" ? [{ id: `${g.id}-log`, label: `Log metric: ${g.metric_name ?? g.title}`, hint: g.title, icon: <span>📈</span>, run: go(`/goals/${g.id}#metric`) }] : []),
      ]);
    const all = [...base, ...goals];
    const query = q.trim().toLowerCase();
    return query ? all.filter((i) => `${i.label} ${i.hint ?? ""}`.toLowerCase().includes(query)) : all;
  }, [q, store.goals, router, onClose]);

  return (
    <Modal open={open} onClose={onClose} label="Search" className="max-w-xl">
      <div className="flex items-center gap-2 border-b border-[var(--line)] px-4">
        <Search className="h-4 w-4 text-faint" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(items.length - 1, s + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(0, s - 1));
            } else if (e.key === "Enter") {
              items[sel]?.run();
            }
          }}
          placeholder="Search goals or run a command…"
          className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
        />
      </div>
      <div className="scrollbar-thin max-h-[50vh] overflow-y-auto p-1.5">
        {items.length === 0 && <p className="px-3 py-6 text-center text-sm text-faint">No results</p>}
        {items.map((i, idx) => (
          <button
            key={i.id}
            onMouseEnter={() => setSel(idx)}
            onClick={i.run}
            className={cn("flex w-full items-center gap-3 rounded px-3 py-2 text-left text-sm", idx === sel && "bg-hover")}
          >
            <span className="flex w-5 justify-center text-muted">{i.icon}</span>
            <span className="flex-1 truncate">{i.label}</span>
            {i.hint && <span className="truncate text-xs text-faint">{i.hint}</span>}
          </button>
        ))}
      </div>
    </Modal>
  );
}
