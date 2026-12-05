"use client";

import { Check, ChevronRight, X } from "lucide-react";
import { useEffect, useState } from "react";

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
        "inline-flex select-none items-center justify-center gap-1.5 rounded-full font-semibold transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-sm",
        variant === "ghost" && "text-muted hover:bg-hover active:bg-pressed",
        variant === "outline" && "bg-card text-fg shadow-[inset_0_0_0_1.5px_var(--line)] hover:bg-hover active:bg-pressed",
        variant === "primary" && "bg-accent text-white shadow-[0_4px_14px_rgb(var(--accent)/0.35)] hover:brightness-105 active:brightness-95 dark:text-[#1C1724]",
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
      className={cn("inline-flex h-8 w-8 items-center justify-center rounded-full text-faint hover:bg-hover hover:text-muted", className)}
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
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors",
        checked ? "animate-pop bg-accent" : "bg-card shadow-[inset_0_0_0_2px_rgb(var(--accent)/0.4)]",
        className
      )}
    >
      {checked && <Check className="h-3.5 w-3.5 text-white dark:text-[#1C1724]" strokeWidth={3.5} />}
    </span>
  );
}

/* ── Progress bar (Notion "progress" property) ───────────────────────────── */
export function ProgressBar({ value, color, className }: { value: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-pressed", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%`, background: color ?? "rgb(var(--accent))" }} />
    </div>
  );
}

/* ── Callout ─────────────────────────────────────────────────────────────── */
export function Callout({ icon, children, className }: { icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-2xl px-5 py-4", !/(^|\s)bg-/.test(className ?? "") && "bg-callout", className)}>
      <div className="mt-0.5 shrink-0 text-xl leading-6">{icon}</div>
      <div className="min-w-0 flex-1">{children}</div>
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
      <div role="dialog" aria-modal aria-label={label} onMouseDown={(e) => e.stopPropagation()} className={cn("w-full max-w-lg overflow-hidden rounded-2xl bg-bg shadow-pop animate-slide-up", className)}>
        {children}
      </div>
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

/* ── Card ────────────────────────────────────────────────────────────────── */
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl bg-card p-5 shadow-soft", className)}>{children}</div>;
}

/* ── Misc ────────────────────────────────────────────────────────────────── */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-hover", className)} />;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border-2 border-dashed border-[var(--line)] px-4 py-3 text-sm text-muted">{children}</p>;
}
