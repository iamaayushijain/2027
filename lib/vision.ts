/** The vision board: life-area categories, the messy collage layout, and drawing it to a canvas. */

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

/* The collage is drawn on a canvas at the chosen size: a poster, or a wallpaper for a laptop,
   tablet or phone. The preview on screen is the same canvas, so the download matches exactly.
   It stays light in dark mode, like paper. */
export const FORMATS = {
  poster: { label: "Poster", w: 1600, h: 2000, hint: "To print or share" },
  laptop: { label: "Laptop", w: 2560, h: 1600, hint: "Desktop wallpaper" },
  tablet: { label: "Tablet", w: 2048, h: 2732, hint: "iPad wallpaper" },
  phone: { label: "Phone", w: 1290, h: 2796, hint: "Lock screen wallpaper" },
} as const;
export type FormatId = keyof typeof FORMATS;

export const PAPER = "#FFFBF6";
export const INK = "#3D3048";
export const ACCENT = "#7C5CE6";
const SHADOW = "rgba(60, 30, 90, 0.25)";
const BORDER = 8;
const NOTE_COLORS = ["#FFDECD", "#D2F2DE", "#D6E8FF", "#FFF1C2", "#FFDBEA", "#E9E0FF"];
const TAPE = "rgba(255, 236, 170, 0.9)";
const STICKERS = ["✨", "🌸", "💫", "🌷", "⭐", "🦋", "🌈", "💖"];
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
  scale: number;
  color: string;
}

export interface Sticker {
  emoji: string;
  x: number;
  y: number;
  size: number;
  rot: number;
}

export interface Layout {
  w: number;
  h: number;
  /** Size unit: 1 on the poster, larger on bigger canvases. */
  u: number;
  tiles: Tile[];
  stickers: Sticker[];
  title: { x: number; y: number; w: number; h: number; rot: number };
}

export const categoryOf = (item: VisionItem): CategoryId => item.category ?? "random";
const quoteSize = (t: Tile, u: number) => Math.max(34 * u, Math.min(72 * u, Math.min(t.w, t.h) / 4.5));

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
 * Fill the whole canvas: keep splitting the biggest rectangle along its longer side until
 * there's one per item. Then make it messy: each item gets a nudge, a tilt and a slightly
 * different size, and a few stickers go on top.
 */
export function arrange(items: VisionItem[], seed: number, format: FormatId = "poster"): Layout {
  const { w: W, h: H } = FORMATS[format];
  const u = Math.sqrt((W * H) / (1600 * 2000));
  const rand = seeded(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];

  const rects: { x: number; y: number; w: number; h: number }[] = [{ x: 0, y: 0, w: W, h: H }];
  while (rects.length < items.length) {
    rects.sort((a, b) => b.w * b.h - a.w * a.h);
    const r = rects.shift()!;
    const f = 0.36 + rand() * 0.28;
    if (r.w >= r.h) rects.push({ ...r, w: r.w * f }, { ...r, x: r.x + r.w * f, w: r.w * (1 - f) });
    else rects.push({ ...r, h: r.h * f }, { ...r, y: r.y + r.h * f, h: r.h * (1 - f) });
  }
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const tiles: Tile[] = order.map((item, i) => {
    const r = rects[i];
    return {
      item,
      x: r.x + (rand() - 0.5) * r.w * 0.08,
      y: r.y + (rand() - 0.5) * r.h * 0.08,
      w: r.w,
      h: r.h,
      rot: (rand() - 0.5) * 14,
      scale: 1.06 + rand() * 0.1,
      color: pick(NOTE_COLORS),
    };
  });

  // The title sits in the middle; on a phone a little lower, clear of the lock-screen clock.
  const title = { w: 840 * u, h: 320 * u, x: W / 2, y: format === "phone" ? H * 0.6 : H / 2, rot: -2 };

  // Stickers stay off the title and the quotes, so the words stay readable.
  const quotes = tiles.filter((t) => t.item.kind === "slogan");
  const blocked = (x: number, y: number) =>
    (Math.abs(x - title.x) < title.w / 2 + 60 * u && Math.abs(y - title.y) < title.h / 2 + 60 * u) ||
    quotes.some((t) => x > t.x - 50 * u && x < t.x + t.w + 50 * u && y > t.y - 50 * u && y < t.y + t.h + 50 * u);
  const stickers: Sticker[] = [];
  for (let i = 0; i < 7; i++) {
    for (let tries = 0; tries < 12; tries++) {
      const x = 60 * u + rand() * (W - 120 * u);
      const y = 60 * u + rand() * (H - 120 * u);
      if (blocked(x, y)) continue;
      stickers.push({ emoji: pick(STICKERS), x, y, size: (56 + rand() * 36) * u, rot: (rand() - 0.5) * 40 });
      break;
    }
  }

  return { w: W, h: H, u, tiles, stickers, title };
}

/* ── Drawing ─────────────────────────────────────────────────────────────── */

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

const rad = (deg: number) => (deg * Math.PI) / 180;

function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, deg: number) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rad(deg));
  ctx.fillStyle = TAPE;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

/** Draw the collage onto a canvas at full size. */
export async function drawBoard(layout: Layout, urls: Record<string, string>): Promise<HTMLCanvasElement> {
  const { w: W, h: H, u, tiles, stickers, title } = layout;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  const hand = getComputedStyle(document.documentElement).getPropertyValue("--font-hand").trim() || "cursive";
  await Promise.all([document.fonts.load(`700 120px ${hand}`), document.fonts.load(`700 48px ${hand}`)]).catch(() => {});
  const images = await Promise.all(
    tiles.map((t) => (t.item.kind === "image" && t.item.image_path && urls[t.item.image_path] ? loadImage(urls[t.item.image_path]).catch(() => null) : Promise.resolve(null)))
  );

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Photos first, then quotes on top so nothing hides the words.
  const order = tiles.map((t, i) => ({ t, i })).sort((a, b) => Number(a.t.item.kind === "slogan") - Number(b.t.item.kind === "slogan"));
  order.forEach(({ t, i }) => {
    ctx.save();
    ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
    ctx.rotate(rad(t.rot));
    ctx.scale(t.scale, t.scale);
    const left = -t.w / 2;
    const top = -t.h / 2;
    ctx.shadowColor = SHADOW;
    ctx.shadowBlur = 24 * u;
    ctx.shadowOffsetY = 8 * u;
    if (t.item.kind === "slogan") {
      ctx.fillStyle = t.color;
      ctx.fillRect(left, top, t.w, t.h);
      ctx.shadowColor = "transparent";
      const size = quoteSize(t, u);
      ctx.fillStyle = INK;
      ctx.font = `700 ${size}px ${hand}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = wrapLines(ctx, t.item.text, t.w - 64 * u);
      lines.forEach((line, n) => ctx.fillText(line, 0, (n - (lines.length - 1) / 2) * size * 1.05));
    } else {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(left, top, t.w, t.h);
      ctx.shadowColor = "transparent";
      const b = BORDER * u;
      const img = images[i];
      if (img) drawCover(ctx, img, left + b, top + b, t.w - b * 2, t.h - b * 2);
      else {
        ctx.fillStyle = "#EFE9F5";
        ctx.fillRect(left + b, top + b, t.w - b * 2, t.h - b * 2);
      }
    }
    ctx.restore();
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const s of stickers) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(rad(s.rot));
    ctx.shadowColor = SHADOW;
    ctx.shadowBlur = 8 * u;
    ctx.shadowOffsetY = 4 * u;
    ctx.font = `${s.size}px ${EMOJI_FONT}`;
    ctx.fillText(s.emoji, 0, 0);
    ctx.restore();
  }

  // Title card
  ctx.save();
  ctx.translate(title.x, title.y);
  ctx.rotate(rad(title.rot));
  ctx.shadowColor = SHADOW;
  ctx.shadowBlur = 40 * u;
  ctx.shadowOffsetY = 16 * u;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-title.w / 2, -title.h / 2, title.w, title.h);
  ctx.shadowColor = "transparent";
  tape(ctx, -title.w / 2 + 40 * u, -title.h / 2 - 16 * u, 128 * u, 36 * u, -6);
  tape(ctx, title.w / 2 - 168 * u, -title.h / 2 - 16 * u, 128 * u, 36 * u, 6);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = `700 ${104 * u}px ${hand}`;
  ctx.fillText("Vision Board", 0, -58 * u);
  ctx.fillStyle = ACCENT;
  ctx.font = `700 ${120 * u}px ${hand}`;
  ctx.fillText("2027", 0, 66 * u);
  ctx.restore();

  return canvas;
}
