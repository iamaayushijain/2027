"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Image as ImageIcon, ImagePlus, Laptop, Plus, Shuffle, Smartphone, Tablet, X } from "lucide-react";
import { DevicePicturesNote, MissingPicture } from "@/components/device-pictures";
import { createClient } from "@/lib/supabase/client";
import { removePictures, savePicture, usePictureUrls } from "@/lib/pictures";
import { Page } from "@/components/shell";
import { PageGuide } from "@/components/ui/help";
import { Button, cn, ProgressBar, Skeleton, ToggleBlock } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { arrange, CATEGORIES, categoryOf, drawBoard, FORMATS, PAPER, PER_CATEGORY, TOTAL_NEEDED, type CategoryId, type FormatId, type Layout, type VisionItem } from "@/lib/vision";

const FORMAT_ICONS: Record<FormatId, typeof Laptop> = { poster: ImageIcon, laptop: Laptop, tablet: Tablet, phone: Smartphone };
/** How wide each preview may get, so tall phone boards don't fill the whole screen. */
const PREVIEW_WIDTH: Record<FormatId, string> = { poster: "max-w-3xl", laptop: "max-w-4xl", tablet: "max-w-xl", phone: "max-w-sm" };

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
  const [format, setFormat] = useState<FormatId>("poster");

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
  const { urls, missing } = usePictureUrls(all.map((i) => i.image_path));
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, all.filter((i) => categoryOf(i) === c.id).length])) as Record<CategoryId, number>;
  const filled = CATEGORIES.reduce((sum, c) => sum + Math.min(PER_CATEGORY, counts[c.id]), 0);
  const ready = filled >= TOTAL_NEEDED;
  const layout = useMemo(() => arrange(items ?? [], seed, format), [items, seed, format]);

  const addPictures = async (category: CategoryId, files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    const supabase = createClient();
    setUploading({ category, done: 0, total: list.length });
    for (const [i, file] of list.entries()) {
      try {
        const path = await savePicture(file);
        const { data, error } = await supabase.from("vision_items").insert({ kind: "image", category, image_path: path }).select("*").single();
        if (error) throw new Error(error.message);
        setItems((prev) => [...(prev ?? []), data as VisionItem]);
      } catch (e) {
        toast.error(`${file.name}: ${e instanceof Error ? e.message : "couldn't add it"}`);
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
      const canvas = await drawBoard(layout, urls);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("no image");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `vision-board-2027-${format}.png`;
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
          missing={missing}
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
        <p>Once every part has {PER_CATEGORY}, they&apos;re turned into a full collage. Tap <span className="text-fg">Shuffle</span> for a new arrangement, pick a size (poster, laptop, tablet or phone) and <span className="text-fg">Download</span> it as a picture or wallpaper.</p>
      </PageGuide>

      <DevicePicturesNote missing={missing.size} what="your board" />

      {items == null ? (
        <Skeleton className="mt-6 h-96 w-full rounded-3xl" />
      ) : ready ? (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-2xl bg-hover p-1" role="group" aria-label="Board size">
              {(Object.keys(FORMATS) as FormatId[]).map((f) => {
                const Icon = FORMAT_ICONS[f];
                return (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    aria-pressed={format === f}
                    title={FORMATS[f].hint}
                    className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors", format === f ? "bg-card text-fg shadow-soft" : "text-muted hover:text-fg")}
                  >
                    <Icon className="h-4 w-4" /> {FORMATS[f].label}
                  </button>
                );
              })}
            </div>
            <Button variant="outline" onClick={shuffle}>
              <Shuffle className="h-4 w-4" /> Shuffle
            </Button>
            <Button variant="primary" onClick={download} disabled={downloading}>
              <Download className="h-4 w-4" /> {downloading ? "Preparing…" : `Download ${FORMATS[format].label.toLowerCase()}${format === "poster" ? "" : " wallpaper"}`}
            </Button>
          </div>
          <p className="mt-2 text-xs text-faint">
            {FORMATS[format].hint} · {FORMATS[format].w} × {FORMATS[format].h}
          </p>
          <Board layout={layout} urls={urls} className={PREVIEW_WIDTH[format]} />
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
  missing,
  uploading,
  busy,
  onAdd,
  onAddQuote,
  onRemove,
}: {
  category: (typeof CATEGORIES)[number];
  items: VisionItem[];
  urls: Record<string, string>;
  missing: Set<string>;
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
                ) : item.image_path && missing.has(item.image_path) ? (
                  <MissingPicture />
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
          <ImagePlus className="h-3.5 w-3.5" /> {uploading ? `Adding ${uploading.done}/${uploading.total}…` : done ? "Add more" : "Add pictures"}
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

/** The collage, drawn on a canvas at full size and scaled down to fit: exactly what downloads. */
function Board({ layout, urls, className }: { layout: Layout; urls: Record<string, string>; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setDrawing(true);
    drawBoard(layout, urls)
      .then((canvas) => {
        if (cancelled || !wrap.current) return;
        canvas.className = "block h-auto w-full";
        canvas.setAttribute("aria-label", "Your vision board");
        canvas.setAttribute("role", "img");
        wrap.current.replaceChildren(canvas);
      })
      .catch(() => {})
      .finally(() => !cancelled && setDrawing(false));
    return () => {
      cancelled = true;
    };
  }, [layout, urls]);

  return (
    <div className={cn("relative mx-auto mt-4 w-full overflow-hidden rounded-3xl shadow-pop", className)} style={{ background: PAPER, aspectRatio: `${layout.w} / ${layout.h}` }}>
      <div ref={wrap} />
      {drawing && <div className="absolute inset-0 animate-pulse bg-white/40" />}
    </div>
  );
}
