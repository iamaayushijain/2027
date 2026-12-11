"use client";

import { AREAS, type AreaKey } from "@/lib/life";
import { APP_NAME } from "@/lib/constants";

/* A "My 2027" card, sized for phone screens and stories (1080×1350). It shows the person's
   name, their wheel and a few counts — never what they wrote, since that's private. */

const W = 1080;
const H = 1350;
const INK = "#3D3048";
const MUTED = "#7A6D84";
const GROUP = ["#3faf78", "#4f7fe6", "#e0577f"];
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export interface CardData {
  name: string;
  /** Satisfaction today, 1–10, per area. */
  scores: Partial<Record<AreaKey, number | null>>;
  /** Up to three counts shown under the wheel, e.g. [9, "areas scored"]. */
  stats: [number | string, string][];
}

export async function drawShareCard(data: CardData): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const hand = getComputedStyle(document.documentElement).getPropertyValue("--font-hand").trim() || "cursive";
  const sans = getComputedStyle(document.documentElement).getPropertyValue("--font-nunito").trim() || "sans-serif";
  await Promise.all([document.fonts.load(`700 150px ${hand}`), document.fonts.load(`800 40px ${sans}`)]).catch(() => {});

  // Background: cream paper with soft pastel glows.
  ctx.fillStyle = "#FFFBF6";
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(W, 0, 700, "rgba(255,222,205,0.9)");
  glow(0, H * 0.45, 650, "rgba(233,224,255,0.9)");
  glow(W * 0.7, H, 700, "rgba(210,242,222,0.9)");

  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `700 150px ${hand}`;
  ctx.fillText(`My ${APP_NAME}`, W / 2, 210);
  if (data.name) {
    ctx.fillStyle = MUTED;
    ctx.font = `700 44px ${sans}`;
    ctx.fillText(data.name, W / 2, 285);
  }

  // The wheel.
  const cx = W / 2;
  const cy = 700;
  const R = 300;
  const slice = (Math.PI * 2) / AREAS.length;
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(92,64,120,0.12)";
  for (const n of [2, 4, 6, 8, 10]) {
    ctx.beginPath();
    ctx.arc(cx, cy, (R * n) / 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  AREAS.forEach((a, i) => {
    const score = data.scores[a.key] ?? 0;
    const mid = -Math.PI / 2 + i * slice;
    const r = (R * score) / 10;
    if (r > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, mid - slice / 2, mid + slice / 2);
      ctx.closePath();
      ctx.fillStyle = GROUP[a.group];
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    const lx = cx + Math.cos(mid) * (R + 70);
    const ly = cy + Math.sin(mid) * (R + 70);
    ctx.font = `44px ${EMOJI_FONT}`;
    ctx.fillText(a.emoji, lx, ly);
    ctx.fillStyle = INK;
    ctx.font = `800 28px ${sans}`;
    ctx.fillText(a.label, lx, ly + 38);
  });

  // Counts.
  const stats = data.stats.slice(0, 3);
  stats.forEach(([n, label], i) => {
    const x = W / 2 + (i - (stats.length - 1) / 2) * 300;
    ctx.fillStyle = INK;
    ctx.font = `800 72px ${sans}`;
    ctx.fillText(String(n), x, 1180);
    ctx.fillStyle = MUTED;
    ctx.font = `700 30px ${sans}`;
    ctx.fillText(label, x, 1225);
  });

  ctx.fillStyle = MUTED;
  ctx.font = `700 44px ${hand}`;
  ctx.fillText("This is my year.", W / 2, 1300);
  return canvas;
}

/** Share the card where the device supports it (phones), otherwise download it. */
export async function saveShareCard(data: CardData) {
  const canvas = await drawShareCard(data);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("Couldn't create the image.");
  const file = new File([blob], `my-${APP_NAME}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `My ${APP_NAME}` });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
