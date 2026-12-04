"use client";

import confetti from "canvas-confetti";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function celebrateSmall() {
  if (reduced()) return;
  confetti({ particleCount: 40, spread: 55, startVelocity: 25, origin: { y: 0.7 }, scalar: 0.8, ticks: 120 });
}

export function celebrateBig() {
  if (reduced()) return;
  const end = Date.now() + 900;
  const frame = () => {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
  confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } });
}
