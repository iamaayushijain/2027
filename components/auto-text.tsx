"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/primitives";

/**
 * A textarea that grows with its content and saves by itself: shortly after typing
 * stops, and on blur. Only calls onSave when the text actually changed.
 */
export function AutoText({
  value,
  onSave,
  placeholder,
  className,
  maxLength = 4000,
  minRows = 1,
  autoFocus,
  label,
  api,
  onType,
}: {
  value: string;
  onSave: (text: string) => Promise<unknown> | void;
  placeholder?: string;
  className?: string;
  maxLength?: number;
  minRows?: number;
  autoFocus?: boolean;
  label?: string;
  /** Lets the parent add text (a tapped example, a spoken phrase) on a new line. */
  api?: React.MutableRefObject<{ append: (text: string) => void } | null>;
  /** Called on every keystroke, e.g. to animate something while the person writes. */
  onType?: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const saved = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ref = useRef<HTMLTextAreaElement>(null);

  // pick up outside changes (e.g. another month's carried-forward value) when not mid-edit
  useEffect(() => {
    if (document.activeElement !== ref.current) {
      setText(value);
      saved.current = value;
    }
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const save = async (next: string) => {
    clearTimeout(timer.current);
    if (next === saved.current) return;
    saved.current = next;
    setStatus("saving");
    await onSave(next);
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 1500);
  };

  const textRef = useRef(text);
  textRef.current = text;
  if (api) {
    api.current = {
      append: (add: string) => {
        const cur = textRef.current.replace(/\s+$/, "");
        const next = (cur ? `${cur}\n${add}` : add).slice(0, maxLength);
        setText(next);
        textRef.current = next;
        onType?.(next);
        save(next);
      },
    };
  }

  return (
    <div className="relative">
      <textarea
        ref={ref}
        value={text}
        rows={minRows}
        maxLength={maxLength}
        autoFocus={autoFocus}
        aria-label={label}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          onType?.(e.target.value);
          clearTimeout(timer.current);
          const v = e.target.value;
          timer.current = setTimeout(() => save(v), 900);
        }}
        onBlur={() => save(text)}
        className={cn("input-plain resize-none overflow-hidden", className)}
      />
      {status !== "idle" && <span className="pointer-events-none absolute -bottom-4 right-0 text-[10px] font-semibold text-faint">{status === "saving" ? "Saving…" : "Saved ✓"}</span>}
    </div>
  );
}
