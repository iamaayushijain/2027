/** The vision board: life-area categories, the collage layout, and drawing it to a canvas for download. */

/** Four of each. "Anything goes" also takes quotes. */
export const PER_CATEGORY = 4;
export const CATEGORIES = [
  { id: "physical", emoji: "💪", title: "Physical health", hint: "Movement, food, sleep, energy", tone: "bg-mint" },
  { id: "emotional", emoji: "🧘", title: "Emotional health", hint: "Calm, joy, rest, journaling", tone: "bg-lilac" },
  { id: "social", emoji: "🤝", title: "Social life", hint: "Friends, family, love, community", tone: "bg-peach" },
  { id: "career", emoji: "💼", title: "Career", hint: "Work, money, skills, big wins", tone: "bg-sky" },
  { id: "looks", emoji: "✨", title: "How you look", hint: "Style, glow, hair, confidence", tone: "bg-blush" },
  { id: "random", emoji: "🎲", title: "Anything goes", hint: "Quotes, places, dreams — anything", tone: "bg-butter" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const TOTAL_NEEDED = CATEGORIES.length * PER_CATEGORY;

/* The collage is laid out on a fixed 1600×2000 poster, scaled to fit the screen, so the
   downloaded PNG matches what you see. It stays light in dark mode, like paper. */
export const BOARD_W = 1600;
export const BOARD_H = 2000;
export const BORDER = 8;
export const TILE_SCALE = 1.07; // tiles overlap a little, so no background peeks through
export const PAPER = "#FFFBF6";
export const INK = "#3D3048";
export const ACCENT = "#7C5CE6";
const NOTE_COLORS = ["#FFDECD", "#D2F2DE", "#D6E8FF", "#FFF1C2", "#FFDBEA", "#E9E0FF"];
const STICKERS = ["✨", "🌸", "💫", "🌷", "⭐", "🦋", "🌈", "💖"];
export const TAPE = "rgba(255, 236, 170, 0.9)";
export const SHADOW = "rgba(60, 30, 90, 0.25)";
export const TITLE = { w: 840, h: 320, rot: -2 };
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export interface VisionItem {
  id: string;
  kind: "image" | "slogan";
  category: CategoryId | null;
  image_path: string | null;
  text: string;
  created_at: string;
}

export interface Tile {
  item: VisionItem;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  color: string;
}

export interface Sticker {
  emoji: string;
  x: number;
  y: number;
  size: number;
  rot: number;
}

export const categoryOf = (item: VisionItem): CategoryId => item.category ?? "random";
export const quoteSize = (t: Tile) => Math.max(34, Math.min(72, Math.min(t.w, t.h) / 4.5));

/** Small seeded random generator, so a layout can be repeated exactly. */
function seeded(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fill the whole poster: keep splitting the biggest rectangle along its longer side until
 * there's one per item, then give each item a rectangle, a slight tilt and a few stickers.
 */
export function arrange(items: VisionItem[], seed: number): { tiles: Tile[]; stickers: Sticker[] } {
  const rand = seeded(seed);
  const rects = [{ x: 0, y: 0, w: BOARD_W, h: BOARD_H }];
  while (rects.length < items.length) {
    rects.sort((a, b) => b.w * b.h - a.w * a.h);
    const r = rects.shift()!;
    const f = 0.38 + rand() * 0.24;
    if (r.w >= r.h) rects.push({ ...r, w: r.w * f }, { ...r, x: r.x + r.w * f, w: r.w * (1 - f) });
    else rects.push({ ...r, h: r.h * f }, { ...r, y: r.y + r.h * f, h: r.h * (1 - f) });
  }
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const tiles = order.map((item, i) => ({
    item,
    ...rects[i],
    rot: (rand() - 0.5) * 6,
    color: NOTE_COLORS[Math.floor(rand() * NOTE_COLORS.length)],
  }));
  const stickers = Array.from({ length: 7 }, () => ({
    emoji: STICKERS[Math.floor(rand() * STICKERS.length)],
    x: 60 + rand() * (BOARD_W - 120),
    y: 60 + rand() * (BOARD_H - 120),
    size: 56 + rand() * 36,
    rot: (rand() - 0.5) * 40,
  }));
  return { tiles, stickers };
}


/* ── Download: redraw the same layout onto a canvas ───────────────────────── */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, deg: number) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.fillStyle = TAPE;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

/** Draw the collage onto a canvas at full poster size. */
export async function drawBoard(tiles: Tile[], stickers: Sticker[], urls: Record<string, string>): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = BOARD_W;
  canvas.height = BOARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  const hand = getComputedStyle(document.documentElement).getPropertyValue("--font-hand").trim() || "cursive";
  await Promise.all([document.fonts.load(`700 120px ${hand}`), document.fonts.load(`700 48px ${hand}`)]).catch(() => {});
  const images = await Promise.all(
    tiles.map((t) => (t.item.kind === "image" && t.item.image_path && urls[t.item.image_path] ? loadImage(urls[t.item.image_path]).catch(() => null) : Promise.resolve(null)))
  );

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, BOARD_W, BOARD_H);

  tiles.forEach((t, i) => {
    ctx.save();
    ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
    ctx.rotate((t.rot * Math.PI) / 180);
    ctx.scale(TILE_SCALE, TILE_SCALE);
    const left = -t.w / 2;
    const top = -t.h / 2;
    ctx.shadowColor = SHADOW;
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    if (t.item.kind === "slogan") {
      ctx.fillStyle = t.color;
      ctx.fillRect(left, top, t.w, t.h);
      ctx.shadowColor = "transparent";
      const size = quoteSize(t);
      ctx.fillStyle = INK;
      ctx.font = `700 ${size}px ${hand}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = wrapLines(ctx, t.item.text, t.w - 64);
      lines.forEach((line, n) => ctx.fillText(line, 0, (n - (lines.length - 1) / 2) * size * 1.05));
    } else {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(left, top, t.w, t.h);
      ctx.shadowColor = "transparent";
      const img = images[i];
      if (img) drawCover(ctx, img, left + BORDER, top + BORDER, t.w - BORDER * 2, t.h - BORDER * 2);
    }
    ctx.restore();
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const s of stickers) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate((s.rot * Math.PI) / 180);
    ctx.shadowColor = SHADOW;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.font = `${s.size}px ${EMOJI_FONT}`;
    ctx.fillText(s.emoji, 0, 0);
    ctx.restore();
  }

  // title card
  ctx.save();
  ctx.translate(BOARD_W / 2, BOARD_H / 2);
  ctx.rotate((TITLE.rot * Math.PI) / 180);
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-TITLE.w / 2, -TITLE.h / 2, TITLE.w, TITLE.h);
  ctx.shadowColor = "transparent";
  tape(ctx, -TITLE.w / 2 + 40, -TITLE.h / 2 - 16, 128, 36, -6);
  tape(ctx, TITLE.w / 2 - 168, -TITLE.h / 2 - 16, 128, 36, 6);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = `700 104px ${hand}`;
  ctx.fillText("Vision Board", 0, -58);
  ctx.fillStyle = ACCENT;
  ctx.font = `700 120px ${hand}`;
  ctx.fillText("2027", 0, 66);
  ctx.restore();

  return canvas;
}
