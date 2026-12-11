"use client";

import { useRef } from "react";
import { AREAS, type AreaKey } from "@/lib/life";

/* The wheel of life for onboarding. Each slice fills from the centre to its value out of 10.
   With onScore, people drag (or tap) on a slice to score it: further from the centre is higher.
   With onSelect, tapping a slice picks it. Keyboard users get the same through the controls
   the page puts next to the wheel. */

const R = 110;
const SLICE = 360 / AREAS.length;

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

export function InteractiveWheel({
  values,
  selected,
  onSelect,
  onScore,
  label,
  className,
}: {
  values: Partial<Record<AreaKey, number | null>>;
  selected?: AreaKey | null;
  onSelect?: (area: AreaKey) => void;
  onScore?: (area: AreaKey, score: number) => void;
  label: string;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef<AreaKey | null>(null);

  const locate = (e: React.PointerEvent) => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const r = Math.hypot(p.x, p.y);
    // Angle measured from straight up, clockwise, matching how the slices are laid out.
    const deg = ((Math.atan2(p.y, p.x) * 180) / Math.PI + 90 + SLICE / 2 + 360) % 360;
    const index = Math.floor(deg / SLICE) % AREAS.length;
    return { area: AREAS[index].key, score: Math.max(1, Math.min(10, Math.ceil((r / R) * 10))), r };
  };

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    const hit = locate(e);
    if (!hit || hit.r > R + 45) return;
    e.preventDefault();
    onSelect?.(hit.area);
    if (onScore) {
      dragging.current = hit.area;
      e.currentTarget.setPointerCapture(e.pointerId);
      onScore(hit.area, hit.score);
    }
  };

  const move = (e: React.PointerEvent) => {
    const area = dragging.current;
    if (!area || !onScore) return;
    const hit = locate(e);
    if (hit) onScore(area, hit.score);
  };

  const up = () => {
    dragging.current = null;
  };

  return (
    <svg
      ref={svg}
      viewBox="-190 -165 380 330"
      className={className}
      style={{ touchAction: onScore ? "none" : undefined }}
      role="img"
      aria-label={label}
      onPointerDown={onSelect || onScore ? down : undefined}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {[2, 4, 6, 8, 10].map((n) => (
        <circle key={n} r={(R * n) / 10} fill="none" stroke="var(--line)" strokeWidth={n === 10 ? 1.5 : 1} />
      ))}
      {AREAS.map((_, i) => {
        const [x, y] = point(-90 + i * SLICE - SLICE / 2, R);
        return <line key={i} x1={0} y1={0} x2={x} y2={y} stroke="var(--line)" />;
      })}

      {AREAS.map((a, i) => {
        const v = values[a.key] ?? 0;
        const isSelected = selected === a.key;
        return (
          <g key={a.key}>
            {isSelected && <path d={wedge(i, R)} fill="rgb(var(--accent) / 0.08)" stroke="rgb(var(--accent))" strokeWidth={2} strokeDasharray="4 4" />}
            <path
              d={wedge(i, R)}
              fill={`var(--wheel-${a.group})`}
              stroke="rgb(var(--card))"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              opacity={selected && !isSelected ? 0.55 : 1}
              style={{ transform: `scale(${v / 10})`, transition: "transform 450ms cubic-bezier(.3,1.5,.5,1), opacity 200ms" }}
            />
          </g>
        );
      })}

      {AREAS.map((a, i) => {
        const [x, y] = point(-90 + i * SLICE, R + 28);
        const v = values[a.key];
        return (
          <g key={a.key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="pointer-events-none select-none">
            <text textAnchor="middle" y={-3} fontSize={12} fontWeight={selected === a.key ? 800 : 700} fill={selected === a.key ? "rgb(var(--accent))" : "rgb(var(--fg))"}>
              {a.emoji} {a.label}
            </text>
            {onScore && (
              <text textAnchor="middle" y={12} fontSize={11} fontWeight={700} fill={v == null ? "rgb(var(--faint))" : "rgb(var(--muted))"}>
                {v == null ? "–" : `${v}/10`}
              </text>
            )}
          </g>
        );
      })}

      {(onSelect || onScore) && <circle r={R + 45} fill="transparent" className="cursor-pointer" />}
    </svg>
  );
}
