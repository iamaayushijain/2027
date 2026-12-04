"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, Database, ListChecks, Palette, Pencil, Plus, Settings2, Target, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { MAX_GOALS } from "@/lib/constants";
import { Button, cn, CloseButton, Modal, Tag } from "@/components/ui/primitives";
import { RitualsEditor } from "@/components/rituals-editor";
import { useToast } from "@/components/ui/toast";

type Section = "goals" | "rituals" | "appearance" | "general" | "data";

const SECTIONS: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: "goals", label: "Goals", icon: Target },
  { id: "rituals", label: "Daily rituals", icon: ListChecks },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "general", label: "General", icon: Settings2 },
  { id: "data", label: "Data & account", icon: Database },
];

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [section, setSection] = useState<Section>("goals");
  return (
    <Modal open={open} onClose={onClose} label="Settings" className="max-w-[900px]">
      <div className="flex h-[min(640px,85vh)] flex-col md:flex-row">
        <div className="flex shrink-0 gap-0.5 overflow-x-auto bg-sidebar p-2 text-sm md:w-52 md:flex-col md:p-3">
          <p className="hidden px-2 pb-1 text-xs font-medium text-faint md:block">Settings</p>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={cn("flex shrink-0 items-center gap-2 rounded px-2 py-1 text-muted hover:bg-hover", section === s.id && "bg-pressed text-fg")}
            >
              <s.icon className="h-4 w-4" strokeWidth={1.75} /> {s.label}
            </button>
          ))}
        </div>
        <div className="scrollbar-thin relative flex-1 overflow-y-auto px-6 py-5 md:px-10 md:py-8">
          <div className="absolute right-3 top-3">
            <CloseButton onClick={onClose} />
          </div>
          {section === "goals" && <GoalsSettings onClose={onClose} />}
          {section === "rituals" && (
            <>
              <Heading>Daily rituals</Heading>
              <p className="text-sm text-muted">Small things you do every weekday or weekend. Removing one keeps its history.</p>
              <RitualsEditor />
            </>
          )}
          {section === "appearance" && <AppearanceSettings />}
          {section === "general" && <GeneralSettings />}
          {section === "data" && <DataSettings />}
        </div>
      </div>
    </Modal>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-1 border-b border-[var(--line)] pb-3 text-base font-semibold">{children}</h2>;
}

function GoalsSettings({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const goals = [...store.goals, ...store.drafts];
  return (
    <div>
      <Heading>Goals</Heading>
      <p className="mb-4 text-sm text-muted">
        {store.activeGoals.length} of {MAX_GOALS} active. Archive a goal to make room — its history is kept.
      </p>
      <div className="divide-y divide-[var(--line)]">
        {goals.map((g) => (
          <div key={g.id} className="flex items-center gap-2 py-2">
            <span className="text-lg">{g.icon}</span>
            <span className={cn("min-w-0 flex-1 truncate text-sm", g.status === "archived" && "text-faint")}>{g.title || "Untitled"}</span>
            <Tag color={g.status === "active" ? "blue" : g.status === "achieved" ? "green" : g.status === "draft" ? "yellow" : "gray"}>{g.status}</Tag>
            <Link href={`/goals/${g.id}/sharpen`} onClick={onClose} className="rounded p-1.5 text-faint hover:bg-hover" aria-label="Edit goal" title="Edit / re-sharpen">
              <Pencil className="h-3.5 w-3.5" />
            </Link>
            {g.status === "archived" ? (
              <button
                className="rounded p-1.5 text-faint hover:bg-hover"
                title="Restore"
                aria-label="Restore goal"
                onClick={async () => {
                  if (store.activeGoals.length >= MAX_GOALS) return toast.error(`You already have ${MAX_GOALS} active goals.`);
                  await store.setGoalStatus(g.id, "active");
                }}
              >
                <ArchiveRestore className="h-3.5 w-3.5" />
              </button>
            ) : g.status !== "draft" ? (
              <button className="rounded p-1.5 text-faint hover:bg-hover" title="Archive" aria-label="Archive goal" onClick={() => store.setGoalStatus(g.id, "archived")}>
                <Archive className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {confirmDelete === g.id ? (
              <Button size="sm" variant="danger" onClick={() => { store.deleteGoal(g.id); setConfirmDelete(null); }}>
                Delete forever
              </Button>
            ) : (
              <button className="rounded p-1.5 text-faint hover:bg-hover" title="Delete" aria-label="Delete goal" onClick={() => setConfirmDelete(g.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
      {store.activeGoals.length < MAX_GOALS && (
        <Link href="/goals/new" onClick={onClose} className="mt-3 inline-flex items-center gap-1.5 rounded px-2 py-1 text-sm text-muted hover:bg-hover">
          <Plus className="h-4 w-4" /> New goal
        </Link>
      )}
    </div>
  );
}

function AppearanceSettings() {
  const store = useStore();
  const [theme, setTheme] = useState("system");
  useEffect(() => {
    try {
      setTheme(localStorage.getItem("theme") || "system");
    } catch {}
  }, []);
  const apply = (t: string) => {
    setTheme(t);
    try {
      localStorage.setItem("theme", t);
    } catch {}
    const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  };
  return (
    <div>
      <Heading>Appearance</Heading>
      <Row label="Theme" hint="Saved on this device">
        <select value={theme} onChange={(e) => apply(e.target.value)} className="input-box w-auto">
          <option value="system">Use system setting</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </Row>
      <Row label="Serif pages" hint="Use a book-like serif font for page content">
        <Switch checked={!!store.profile?.serif} onChange={(v) => store.updateProfile({ serif: v })} />
      </Row>
    </div>
  );
}

function GeneralSettings() {
  const store = useStore();
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [store.profile?.timezone ?? "UTC"];
  return (
    <div>
      <Heading>General</Heading>
      <Row label="Timezone" hint="Decides when your day and week roll over">
        <select value={store.profile?.timezone ?? "UTC"} onChange={(e) => store.updateProfile({ timezone: e.target.value })} className="input-box w-auto max-w-[220px]">
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Practice week" hint="Try daily logging and check-ins before 1 January 2027">
        <Switch checked={!!store.profile?.practice_mode} onChange={(v) => store.updateProfile({ practice_mode: v })} />
      </Row>
    </div>
  );
}

function DataSettings() {
  const store = useStore();
  const toast = useToast();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const exportAll = async () => {
    const supabase = createClient();
    const tables = ["profiles", "goals", "milestones", "milestone_checks", "goal_metric_logs", "daily_tasks", "daily_task_logs", "weekly_reflections"];
    const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
    for (const t of tables) {
      const rows: unknown[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from(t).select("*").range(from, from + 999);
        if (error) {
          toast.error(`Export failed: ${error.message}`);
          return;
        }
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      out[t] = rows;
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `2027-export-${store.today}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const deleteAccount = async () => {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      return toast.error(`Couldn't delete account: ${error.message}`);
    }
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div>
      <Heading>Data & account</Heading>
      <Row label="Export" hint="Download everything as JSON">
        <Button variant="outline" size="sm" onClick={exportAll}>
          Export all data
        </Button>
      </Row>
      <div className="mt-8 rounded-md p-4 shadow-[inset_0_0_0_1px_rgba(235,87,87,0.35)]">
        <p className="text-sm font-medium text-[#EB5757]">Delete account</p>
        <p className="mt-1 text-sm text-muted">Permanently deletes your account, goals, check-ins and history. This can&apos;t be undone.</p>
        <p className="mt-3 text-sm text-muted">
          Type <span className="font-mono text-fg">delete</span> to confirm.
        </p>
        <div className="mt-2 flex gap-2">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input-box w-40" aria-label="Type delete to confirm" />
          <Button variant="danger" size="sm" disabled={confirm !== "delete" || busy} onClick={deleteAccount}>
            {busy ? "Deleting…" : "Delete my account"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn("relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-pressed")}
    >
      <span className={cn("absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform", checked ? "translate-x-[14px]" : "translate-x-[2px]")} />
    </button>
  );
}
