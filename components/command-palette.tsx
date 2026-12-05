"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { NAV } from "@/components/nav";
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
    const all: Item[] = [
      ...NAV.map((n) => ({ id: n.href, label: n.label, icon: <n.icon className="h-4 w-4" />, run: go(n.href) })),
      { id: "export", label: "Download my 2027", hint: "PDF of everything", icon: <Download className="h-4 w-4" />, run: () => { window.open("/export", "_blank"); onClose(); } },
    ];
    const query = q.trim().toLowerCase();
    return query ? all.filter((i) => `${i.label} ${i.hint ?? ""}`.toLowerCase().includes(query)) : all;
  }, [q, router, onClose]);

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
