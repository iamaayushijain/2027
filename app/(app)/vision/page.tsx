"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, ImagePlus, Plus, Shuffle, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { removePictures, uploadPicture, useSignedUrls } from "@/lib/pictures";
import { Page } from "@/components/shell";
import { PageGuide } from "@/components/ui/help";
import { Button, cn, ProgressBar, Skeleton, ToggleBlock } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ACCENT, arrange, BOARD_H, BOARD_W, BORDER, CATEGORIES, categoryOf, drawBoard, INK, PAPER, PER_CATEGORY, quoteSize, SHADOW, TAPE, TILE_SCALE, TITLE, TOTAL_NEEDED, type CategoryId, type Sticker, type Tile, type VisionItem } from "@/lib/vision";

function readSeed() {
  try {
    return Number(localStorage.getItem("vision-seed")) || 2027;
  } catch {
    return 2027;
  }
}

export default function VisionPage() {
  const toast = useToast();
  const [items, setItems] = useState<VisionItem[] | null>(null);
  const [seed, setSeed] = useState(2027);
  const [uploading, setUploading] = useState<{ category: CategoryId; done: number; total: number } | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setSeed(readSeed());
    createClient()
      .from("vision_items")
      .select("*")
      .order("created_at")
      .then(({ data, error }: { data: VisionItem[] | null; error: { message: string } | null }) => {
        if (error) toast.error(`Couldn't load your board: ${error.message}`);
        setItems(data ?? []);
      });
  }, [toast]);

  const all = items ?? [];
  const urls = useSignedUrls(all.map((i) => i.image_path));
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, all.filter((i) => categoryOf(i) === c.id).length])) as Record<CategoryId, number>;
  const filled = CATEGORIES.reduce((sum, c) => sum + Math.min(PER_CATEGORY, counts[c.id]), 0);
  const ready = filled >= TOTAL_NEEDED;
  const { tiles, stickers } = useMemo(() => arrange(items ?? [], seed), [items, seed]);

  const addPictures = async (category: CategoryId, files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    const supabase = createClient();
    setUploading({ category, done: 0, total: list.length });
    for (const [i, file] of list.entries()) {
      try {
        const path = await uploadPicture(file, "board");
        const { data, error } = await supabase.from("vision_items").insert({ kind: "image", category, image_path: path }).select("*").single();
        if (error) throw new Error(error.message);
        setItems((prev) => [...(prev ?? []), data as VisionItem]);
      } catch (e) {
        toast.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
      setUploading({ category, done: i + 1, total: list.length });
    }
    setUploading(null);
  };

  const addQuote = async (text: string) => {
    const { data, error } = await createClient().from("vision_items").insert({ kind: "slogan", category: "random", text }).select("*").single();
    if (error) {
      toast.error(`Couldn't add the quote: ${error.message}`);
      return false;
    }
    setItems((prev) => [...(prev ?? []), data as VisionItem]);
    return true;
  };

  const remove = async (item: VisionItem) => {
    const { error } = await createClient().from("vision_items").delete().eq("id", item.id);
    if (error) return toast.error(`Couldn't remove it: ${error.message}`);
    setItems((prev) => (prev ?? []).filter((i) => i.id !== item.id));
    if (item.image_path) removePictures([item.image_path]);
  };

  const shuffle = () => {
    const next = Math.floor(Math.random() * 1_000_000) + 1;
    setSeed(next);
    try {
      localStorage.setItem("vision-seed", String(next));
    } catch {}
  };

  const download = async () => {
    setDownloading(true);
    try {
      const canvas = await drawBoard(tiles, stickers, urls);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("no image");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "vision-board-2027.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      toast.error("Couldn't create the download. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const categories = (
    <div className="grid gap-3 md:grid-cols-2">
      {CATEGORIES.map((c) => (
        <CategoryCard
          key={c.id}
          category={c}
          items={all.filter((i) => categoryOf(i) === c.id)}
          urls={urls}
          uploading={uploading?.category === c.id ? uploading : null}
          busy={!!uploading}
          onAdd={(files) => addPictures(c.id, files)}
          onAddQuote={c.id === "random" ? addQuote : undefined}
          onRemove={remove}
        />
      ))}
    </div>
  );

  return (
    <Page icon="🌈" title="Vision board 2027" wide>
      <p className="-mt-1 text-muted">Pictures of the life you&apos;re building this year, all in one place.</p>

      <PageGuide>
        <p>Add {PER_CATEGORY} pictures for each part of your life: physical health, emotional health, social life, career, how you look, and an &ldquo;anything goes&rdquo; set where quotes count too. You can add more than {PER_CATEGORY} anywhere.</p>
        <p>Once every part has {PER_CATEGORY}, they&apos;re turned into a full collage. Tap <span className="text-fg">Shuffle</span> for a new arrangement and <span className="text-fg">Download</span> to save it as a picture — it makes a lovely phone wallpaper.</p>
      </PageGuide>

      {items == null ? (
        <Skeleton className="mt-6 h-96 w-full rounded-3xl" />
      ) : ready ? (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" onClick={shuffle}>
              <Shuffle className="h-4 w-4" /> Shuffle
            </Button>
            <Button variant="primary" onClick={download} disabled={downloading}>
              <Download className="h-4 w-4" /> {downloading ? "Preparing…" : "Download"}
            </Button>
          </div>
          <Board tiles={tiles} stickers={stickers} urls={urls} />
          <div className="mt-8">
            <ToggleBlock title={`Edit your pictures (${all.length})`}>{categories}</ToggleBlock>
          </div>
        </>
      ) : (
        <>
          <div className="mt-6 rounded-3xl bg-card p-5 shadow-soft">
            <p className="font-bold">
              {filled} of {TOTAL_NEEDED} pictures
            </p>
            <p className="mt-0.5 text-sm text-muted">Fill every part below with {PER_CATEGORY} to make your board. You can pick several pictures at once.</p>
            <ProgressBar value={filled / TOTAL_NEEDED} className="mt-3 max-w-md" />
          </div>
          <div className="mt-4">{categories}</div>
        </>
      )}
    </Page>
  );
}

/** One area of life: four slots, an add button, and (for "anything goes") a quote box. */
function CategoryCard({
  category,
  items,
  urls,
  uploading,
  busy,
  onAdd,
  onAddQuote,
  onRemove,
}: {
  category: (typeof CATEGORIES)[number];
  items: VisionItem[];
  urls: Record<string, string>;
  uploading: { done: number; total: number } | null;
  busy: boolean;
  onAdd: (files: FileList | null) => void;
  onAddQuote?: (text: string) => Promise<boolean>;
  onRemove: (item: VisionItem) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [quote, setQuote] = useState("");
  const done = items.length >= PER_CATEGORY;
  const slots = Math.max(PER_CATEGORY, items.length);
  const open = () => input.current?.click();

  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="flex items-start gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl", category.tone)}>{category.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{category.title}</p>
          <p className="text-xs text-muted">{category.hint}</p>
        </div>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums", done ? "bg-mint" : "bg-hover text-muted")}>
          {done ? "✓ " : ""}
          {Math.min(items.length, PER_CATEGORY)}/{PER_CATEGORY}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {Array.from({ length: slots }, (_, i) => {
          const item = items[i];
          if (!item) {
            return (
              <button
                key={`empty-${i}`}
                onClick={open}
                disabled={busy}
                aria-label={`Add a picture to ${category.title}`}
                className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-[var(--line)] text-faint transition-colors hover:bg-hover"
              >
                <Plus className="h-5 w-5" />
              </button>
            );
          }
          return (
            <div key={item.id} className="group relative aspect-square overflow-hidden rounded-xl bg-hover">
              {item.kind === "image" ? (
                item.image_path && urls[item.image_path] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls[item.image_path]} crossOrigin="anonymous" alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full animate-pulse" />
                )
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-butter p-1.5 text-center font-hand text-base font-bold leading-tight">{item.text}</div>
              )}
              <button
                onClick={() => onRemove(item)}
                aria-label="Remove"
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-card/90 shadow-soft transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={open} disabled={busy}>
          <ImagePlus className="h-3.5 w-3.5" /> {uploading ? `Uploading ${uploading.done}/${uploading.total}…` : done ? "Add more" : "Add pictures"}
        </Button>
        {onAddQuote && (
          <form
            className="flex min-w-[200px] flex-1 gap-1.5"
            onSubmit={async (e) => {
              e.preventDefault();
              const text = quote.trim();
              if (text && (await onAddQuote(text))) setQuote("");
            }}
          >
            <input value={quote} onChange={(e) => setQuote(e.target.value)} maxLength={80} placeholder="…or add a quote" className="input-box h-8 rounded-full px-3 text-[13px]" />
            <Button size="sm" type="submit" variant="outline" disabled={!quote.trim()} aria-label="Add quote">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

/** The collage, drawn on the poster and scaled to the available width. */
function Board({ tiles, stickers, urls }: { tiles: Tile[]; stickers: Sticker[]; urls: Record<string, string> }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / BOARD_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className="mx-auto mt-4 w-full max-w-3xl overflow-hidden rounded-3xl shadow-pop" style={{ height: BOARD_H * scale, background: PAPER }}>
      <div className="relative origin-top-left" style={{ width: BOARD_W, height: BOARD_H, transform: `scale(${scale})` }}>
        {tiles.map((t) => {
          const style = { left: t.x, top: t.y, width: t.w, height: t.h, transform: `rotate(${t.rot}deg) scale(${TILE_SCALE})`, boxShadow: `0 8px 24px ${SHADOW}` };
          if (t.item.kind === "slogan") {
            return (
              <div key={t.item.id} className="absolute flex items-center justify-center p-8 text-center font-hand font-bold leading-[1.05]" style={{ ...style, background: t.color, color: INK, fontSize: quoteSize(t) }}>
                {t.item.text}
              </div>
            );
          }
          const url = t.item.image_path ? urls[t.item.image_path] : undefined;
          return (
            <div key={t.item.id} className="absolute bg-white" style={{ ...style, padding: BORDER }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {url ? <img src={url} crossOrigin="anonymous" alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full animate-pulse bg-[#EFE9F5]" />}
            </div>
          );
        })}

        {stickers.map((s, i) => (
          <span key={i} className="absolute leading-none" style={{ left: s.x, top: s.y, fontSize: s.size, transform: `translate(-50%, -50%) rotate(${s.rot}deg)`, filter: "drop-shadow(0 4px 6px rgba(60,30,90,0.25))" }}>
            {s.emoji}
          </span>
        ))}

        {/* Title card */}
        <div
          className="absolute flex flex-col items-center justify-center"
          style={{
            left: (BOARD_W - TITLE.w) / 2,
            top: (BOARD_H - TITLE.h) / 2,
            width: TITLE.w,
            height: TITLE.h,
            background: PAPER,
            transform: `rotate(${TITLE.rot}deg)`,
            boxShadow: `0 16px 40px ${SHADOW}`,
          }}
        >
          <span className="absolute -top-4 left-10 h-9 w-32 -rotate-6" style={{ background: TAPE }} />
          <span className="absolute -top-4 right-10 h-9 w-32 rotate-6" style={{ background: TAPE }} />
          <span className="font-hand text-[104px] font-bold leading-none" style={{ color: INK }}>
            Vision Board
          </span>
          <span className="mt-2 font-hand text-[120px] font-bold leading-none" style={{ color: ACCENT }}>
            2027
          </span>
        </div>
      </div>
    </div>
  );
}
