"use client";

import { useEffect, useState } from "react";
import { YEAR } from "@/lib/constants";

/** "27 days until 2027" before the year starts, "Day 12 of 2027" during it. Rendered after mount
    so the server and the browser never disagree about today's date. */
export function Countdown() {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const start = new Date(YEAR, 0, 1);
    const day = 24 * 60 * 60 * 1000;
    if (now < start) {
      const days = Math.ceil((start.getTime() - now.getTime()) / day);
      setText(days === 1 ? `1 day until ${YEAR} ✨` : `${days} days until ${YEAR} ✨`);
    } else if (now.getFullYear() === YEAR) {
      const n = Math.floor((now.getTime() - start.getTime()) / day) + 1;
      setText(`Day ${n} of ${YEAR} · ${365 - n} fresh days left ✨`);
    } else {
      setText(`A new year is always a fresh start ✨`);
    }
  }, []);

  return (
    <span className="inline-flex min-h-8 items-center rounded-full bg-card/80 px-4 py-1.5 text-sm font-bold text-accent shadow-soft backdrop-blur">
      {text ?? " "}
    </span>
  );
}
