"use client";

import { Check, ChevronRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { TAG_COLORS } from "@/lib/constants";
import type { TagColor } from "@/lib/types";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ── Buttons ─────────────────────────────────────────────────────────────── */
export function Button({
  variant = "ghost",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "ghost" | "primary" | "outline" | "danger"; size?: "sm" | "md" }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex select-none items-center justify-center gap-1.5 rounded font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
        size === "sm" ? "h-7 px-2 text-[13px]" : "h-8 px-3 text-sm",
        variant === "ghost" && "text-muted hover:bg-hover active:bg-pressed",
        variant === "outline" && "text-fg shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover active:bg-pressed",
        variant === "primary" && "bg-accent text-white hover:brightness-95 active:brightness-90",
        variant === "danger" && "text-[#EB5757] shadow-[inset_0_0_0_1px_rgba(235,87,87,0.5)] hover:bg-[rgba(235,87,87,0.08)]",
        className
      )}
    />
  );
}

export function IconButton({ label, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      {...props}
      className={cn("inline-flex h-7 w-7 items-center justify-center rounded text-faint hover:bg-hover hover:text-muted", className)}
    />
  );
}

/* ── Switch ──────────────────────────────────────────────────────────────── */
export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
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

/* ── Checkbox ────────────────────────────────────────────────────────────── */
export function Checkbox({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] transition-colors",
        checked ? "animate-pop bg-accent" : "shadow-[inset_0_0_0_1.5px_rgb(var(--fg)/0.55)]",
        className
      )}
    >
      {checked && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
    </span>
  );
}

/* ── Tags ────────────────────────────────────────────────────────────────── */
export function useIsDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const update = () => setDark(el.classList.contains("dark"));
    update();
    const obs = new MutationObserver(update);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

export function tagStyle(color: TagColor, dark: boolean): React.CSSProperties {
  const c = TAG_COLORS[color] ?? TAG_COLORS.default;
  return dark ? { color: c.darkText, background: c.darkBg } : { color: c.text, background: c.bg };
}

export function Tag({ color, children, className }: { color: TagColor; children: React.ReactNode; className?: string }) {
  const dark = useIsDark();
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1 truncate rounded-[3px] px-1.5 py-[1px] text-[13px] leading-5", className)} style={tagStyle(color, dark)}>
      {children}
    </span>
  );
}

/* ── Progress bar (Notion "progress" property) ───────────────────────────── */
export function ProgressBar({ value, color, className }: { value: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-pressed", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%`, background: color ?? "rgb(var(--accent))" }} />
    </div>
  );
}

/* ── Callout ─────────────────────────────────────────────────────────────── */
export function Callout({ icon, children, className }: { icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-md bg-callout px-4 py-3.5", className)}>
      <div className="mt-0.5 shrink-0 text-xl leading-6">{icon}</div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/* ── Property row ────────────────────────────────────────────────────────── */
export function PropertyRow({ icon, label, children }: { icon?: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[34px] items-start gap-2 text-sm">
      <div className="flex w-40 shrink-0 items-center gap-1.5 py-1.5 text-muted">
        <span className="flex h-4 w-4 items-center justify-center text-faint">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <div className="min-w-0 flex-1 py-1.5">{children}</div>
    </div>
  );
}

/* ── Toggle block ────────────────────────────────────────────────────────── */
export function ToggleBlock({ title, defaultOpen = false, children }: { title: React.ReactNode; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="-ml-1 flex w-full items-center gap-1 rounded px-1 py-1 text-left hover:bg-hover">
        <ChevronRight className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-90")} />
        <span className="font-medium">{title}</span>
      </button>
      {open && <div className="animate-fade-in pl-6 pt-1">{children}</div>}
    </div>
  );
}

/* ── Modal & side peek ───────────────────────────────────────────────────── */
export function Modal({ open, onClose, children, className, label }: { open: boolean; onClose: () => void; children: React.ReactNode; className?: string; label: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[8vh] animate-fade-in" onMouseDown={onClose}>
      <div role="dialog" aria-modal aria-label={label} onMouseDown={(e) => e.stopPropagation()} className={cn("w-full max-w-lg overflow-hidden rounded-lg bg-bg shadow-pop animate-slide-up", className)}>
        {children}
      </div>
    </div>
  );
}

export function SidePeek({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: React.ReactNode; label: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-label={label}
        onMouseDown={(e) => e.stopPropagation()}
        className="scrollbar-thin absolute bottom-0 right-0 top-0 w-full max-w-[600px] overflow-y-auto bg-bg shadow-pop animate-slide-in-right"
      >
        {children}
      </aside>
    </div>
  );
}

export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <IconButton label={label} onClick={onClick}>
      <X className="h-4 w-4" />
    </IconButton>
  );
}

/* ── Misc ────────────────────────────────────────────────────────────────── */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded bg-hover", className)} />;
}

export function Divider() {
  return <div className="my-6 h-px bg-[var(--line)]" />;
}

export function H2({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("mb-2 mt-8 text-2xl font-semibold tracking-tight", className)}>{children}</h2>;
}

export function H3({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h3 className={cn("mb-1.5 mt-6 text-xl font-semibold tracking-tight", className)}>{children}</h3>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-1 text-sm italic text-faint">{children}</p>;
}
