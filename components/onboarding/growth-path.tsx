"use client";

import { cn } from "@/components/ui/primitives";

/* Onboarding progress as a little plant growing along a path: 🌱 → 🌿 → 🌷 → 🌸.
   The dots mark the three parts (dreams, wheel, rituals). */

const STAGES = ["🌱", "🌿", "🌷", "🌸"];

export function GrowthPath({ value, marks }: { value: number; marks: { at: number; label: string }[] }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const plant = STAGES[Math.min(STAGES.length - 1, Math.floor(value * (STAGES.length - 1) + 0.0001))];

  return (
    <div className="sticky top-0 z-20 bg-bg/80 px-6 pb-2 pt-3 backdrop-blur md:px-12">
      <div className="relative mx-auto h-8 max-w-[760px]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Onboarding progress">
        {/* the path */}
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-pressed" />
        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--wheel-0), rgb(var(--accent)), var(--wheel-2))" }}
        />
        {marks.map((m) => (
          <div key={m.label} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${m.at * 100}%` }}>
            <span className={cn("block h-3 w-3 rounded-full border-2 border-card transition-colors duration-500", value >= m.at ? "bg-accent" : "bg-pressed")} />
            <span className={cn("absolute left-1/2 top-4 hidden -translate-x-1/2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wider sm:block", value >= m.at ? "text-accent" : "text-faint")}>
              {m.label}
            </span>
          </div>
        ))}
        {/* the plant, riding the tip of the path */}
        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-[70%] text-2xl transition-[left] duration-700 ease-out" style={{ left: `${pct}%` }} aria-hidden>
          <span key={plant} className="block animate-pop">
            {plant}
          </span>
        </span>
      </div>
    </div>
  );
}
