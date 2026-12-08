"use client";

import { useState } from "react";
import { AREAS, GROUP_LABELS, type AreaKey } from "@/lib/life";
import { cn } from "@/components/ui/primitives";

/* The wheel of life as a polar area chart: nine equal slices, each filled out from the centre
   to its score out of 10. Slices are coloured by group (self, work, love) and always labelled,
   so colour is never the only way to tell them apart. */

const R = 110; // radius of a 10/10 slice
const SLICE = 360 / AREAS.length;
const fill = (group: number) => `var(--wheel-${group})`;

function point(deg: number, r: number) {
  const rad = (deg * Math.PI) / 180;
  return [Math.cos(rad) * r, Math.sin(rad) * r] as const;
}

function wedge(i: number, r: number) {
  const mid = -90 + i * SLICE;
  const [x1, y1] = point(mid - SLICE / 2, r);
  const [x2, y2] = point(mid + SLICE / 2, r);
  return `M0 0L${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z`;
}

export function WheelChart({
  scores,
  notes,
  onSliceClick,
  className,
  legend = true,
  labelSize = 12,
}: {
  scores: Partial<Record<AreaKey, number | null>>;
  /** Extra line for each slice's tooltip, e.g. the goal. */
  notes?: Partial<Record<AreaKey, string>>;
  onSliceClick?: (area: AreaKey) => void;
  className?: string;
  legend?: boolean;
  /** Label font size in chart units; bigger for small charts. */
  labelSize?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const filled = AREAS.map((a) => scores[a.key]).filter((n): n is number => n != null);
  const average = filled.length ? filled.reduce((s, n) => s + n, 0) / filled.length : null;
  const h = hover == null ? null : AREAS[hover];

  return (
    <div className={cn("relative", className)}>
      <svg viewBox="-190 -160 380 320" className="block h-auto w-full overflow-visible" role="img" aria-label={`Wheel of life: ${AREAS.map((a) => `${a.label} ${scores[a.key] ?? "not scored"}`).join(", ")}`}>
        {/* grid: rings at 2, 4, 6, 8, 10 and spokes */}
        {[2, 4, 6, 8, 10].map((n) => (
          <circle key={n} r={(R * n) / 10} fill="none" stroke="var(--line)" strokeWidth={n === 10 ? 1.5 : 1} />
        ))}
        {AREAS.map((_, i) => {
          const [x, y] = point(-90 + i * SLICE - SLICE / 2, R);
          return <line key={i} x1={0} y1={0} x2={x} y2={y} stroke="var(--line)" />;
        })}

        {AREAS.map((a, i) => {
          const score = scores[a.key];
          return (
            <path
              key={a.key}
              d={wedge(i, R)}
              fill={fill(a.group)}
              stroke="rgb(var(--card))"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              opacity={hover == null || hover === i ? 1 : 0.45}
              style={{ transform: `scale(${(score ?? 0) / 10})`, transition: "transform 600ms cubic-bezier(.3,1.35,.5,1), opacity 150ms" }}
            />
          );
        })}

        {/* labels */}
        {AREAS.map((a, i) => {
          const [x, y] = point(-90 + i * SLICE, R + 26);
          const score = scores[a.key];
          return (
            <g key={a.key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="pointer-events-none">
              <text textAnchor="middle" y={-labelSize / 4} fontSize={labelSize} fontWeight={700} fill="rgb(var(--fg))">
                {a.emoji} {a.label}
              </text>
              <text textAnchor="middle" y={labelSize} fontSize={labelSize - 1} fontWeight={700} fill={score == null ? "rgb(var(--faint))" : "rgb(var(--muted))"}>
                {score == null ? "–" : `${score}/10`}
              </text>
            </g>
          );
        })}

        {/* hit targets, bigger than the marks */}
        {AREAS.map((a, i) => (
          <path
            key={a.key}
            d={wedge(i, R + 40)}
            fill="transparent"
            className={onSliceClick ? "cursor-pointer" : undefined}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onSliceClick?.(a.key)}
          />
        ))}
      </svg>

      {h && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 max-w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-card px-3 py-2 text-center text-sm shadow-pop">
          <p className="font-bold">
            {h.emoji} {h.label} · {scores[h.key] ?? "–"}/10
          </p>
          {notes?.[h.key] && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{notes[h.key]}</p>}
          {onSliceClick && <p className="mt-0.5 text-[11px] text-faint">Click to change</p>}
        </div>
      )}

      {legend && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-muted">
          {GROUP_LABELS.map((g, i) => (
            <span key={g} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: fill(i) }} />
              {g}
            </span>
          ))}
          {average != null && <span className="text-fg">Balance {average.toFixed(1)}/10</span>}
        </div>
      )}
    </div>
  );
}
