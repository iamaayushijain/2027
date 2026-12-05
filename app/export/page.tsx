"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AREAS, carriedForward, GROUP_HEX, MONTHS, QUESTIONS, WEEKS, type LifeAnswer, type WheelEntry, type WheelGoal } from "@/lib/life";
import { loadAnswers, loadWheel } from "@/lib/life-data";
import { PICTURE_BUCKET } from "@/lib/pictures";
import { arrange, drawBoard, PER_CATEGORY, CATEGORIES, categoryOf, type VisionItem } from "@/lib/vision";
import { APP_NAME, YEAR } from "@/lib/constants";
import type { DailyTask } from "@/lib/types";

/* A print-ready page of everything, in order: life goals, wheel of life, vision board,
   daily rituals. It opens the browser's print dialog, where "Save as PDF" makes the file.
   Colours are fixed (not theme tokens) so the PDF looks the same in light and dark mode. */

const INK = "#3D3048";
const MUTED = "#7A6D84";
const LINE = "rgba(92, 64, 120, 0.15)";

interface Profile {
  name: string;
  answers: LifeAnswer[];
  goals: WheelGoal[];
  entries: WheelEntry[];
  vision: VisionItem[];
  rituals: DailyTask[];
  urls: Record<string, string>;
  board: string | null;
}

function preload(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

async function loadEverything(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You are signed out. Please sign in again.");

  const [profile, answers, wheel, vision, rituals] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).single(),
    loadAnswers(),
    loadWheel(),
    supabase.from("vision_items").select("*").order("created_at"),
    supabase.from("daily_tasks").select("*").eq("is_active", true).order("position"),
  ]);
  const visionItems = (vision.data ?? []) as VisionItem[];

  const paths = [...answers.flatMap((a) => a.image_paths), ...visionItems.flatMap((v) => (v.image_path ? [v.image_path] : []))];
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data } = await supabase.storage.from(PICTURE_BUCKET).createSignedUrls(paths, 60 * 60);
    for (const d of (data ?? []) as { path: string | null; signedUrl: string }[]) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl;
  }

  // The collage, exactly as on the Vision board page (same shuffle), once it's complete.
  let board: string | null = null;
  const complete = CATEGORIES.every((c) => visionItems.filter((v) => categoryOf(v) === c.id).length >= PER_CATEGORY);
  if (complete) {
    let seed = 2027;
    try {
      seed = Number(localStorage.getItem("vision-seed")) || 2027;
    } catch {}
    const { tiles, stickers } = arrange(visionItems, seed);
    board = await drawBoard(tiles, stickers, urls)
      .then((c) => c.toDataURL("image/jpeg", 0.9))
      .catch(() => null);
  }

  await Promise.all(Object.values(urls).map(preload));
  return {
    name: (profile.data as { display_name: string | null } | null)?.display_name ?? "",
    answers,
    goals: wheel.goals,
    entries: wheel.entries,
    vision: visionItems,
    rituals: (rituals.data ?? []) as DailyTask[],
    urls,
    board,
  };
}

export default function ExportPage() {
  const [data, setData] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEverything()
      .then((d) => {
        setData(d);
        setTimeout(() => window.print(), 400);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="p-10 text-center">Couldn&apos;t prepare your download: {error}</p>;
  if (!data)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-10 text-center" style={{ color: INK }}>
        <div className="text-5xl">🌷</div>
        <p className="font-bold">Preparing your {APP_NAME}…</p>
        <p className="text-sm" style={{ color: MUTED }}>Gathering your goals, wheel, pictures and rituals.</p>
      </div>
    );

  const months = Array.from(new Set(data.entries.map((e) => e.month))).sort((a, b) => a - b);
  const answered = QUESTIONS.filter((q) => data.answers.some((a) => a.question === q.key && (a.answer.trim() || a.image_paths.length)));

  return (
    <div className="export min-h-screen bg-white" style={{ color: INK }}>
      <style>{`
        @page { size: A4; margin: 14mm; }
        @media print { .no-print { display: none !important; } body::before { display: none; } }
        .export { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .export section.page { break-before: page; }
        .export .keep { break-inside: avoid; }
      `}</style>

      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b bg-white/95 px-6 py-3 text-sm backdrop-blur" style={{ borderColor: LINE }}>
        <span>
          In the print window, choose <b>Save as PDF</b> as the destination.
        </span>
        <button onClick={() => window.print()} className="rounded-full px-4 py-1.5 font-bold text-white" style={{ background: "#7C5CE6" }}>
          Save as PDF
        </button>
      </div>

      <main className="mx-auto max-w-[780px] px-6 py-10 print:max-w-none print:p-0">
        {/* Cover + life goals */}
        <header className="keep">
          <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "#7C5CE6" }}>
            {APP_NAME}
          </p>
          <h1 className="mt-1 font-hand text-[64px] font-bold leading-none">{data.name ? `${data.name}'s ${YEAR}` : `My ${YEAR}`}</h1>
        </header>

        <h2 className="mt-8 text-2xl font-extrabold">Life goals</h2>
        <p className="text-sm" style={{ color: MUTED }}>
          What I want from {YEAR}.
        </p>
        {answered.length === 0 ? (
          <p className="mt-4 text-sm italic" style={{ color: MUTED }}>
            Not written yet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {answered.map((q) => {
              const a = data.answers.find((x) => x.question === q.key)!;
              return (
                <div key={q.key} className="keep rounded-2xl border p-4" style={{ borderColor: LINE }}>
                  <h3 className="font-bold">
                    {q.star && "⭐️ "}
                    {q.text}
                  </h3>
                  {a.answer.trim() && <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed">{a.answer}</p>}
                  {a.image_paths.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {a.image_paths.map((p) =>
                        data.urls[p] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={p} src={data.urls[p]} crossOrigin="anonymous" alt="" className="h-24 w-24 rounded-lg object-cover" />
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Wheel of life */}
        <section className="page mt-12">
          <h2 className="text-2xl font-extrabold">Wheel of life</h2>
          <div className="keep mt-4 grid grid-cols-1 gap-1.5 text-[13px] sm:grid-cols-3 print:grid-cols-3">
            {AREAS.map((a) => (
              <div key={a.key} className="rounded-xl px-3 py-2" style={{ background: GROUP_HEX[a.group] }}>
                <p className="font-bold">
                  {a.emoji} {a.label}
                </p>
                <p className="mt-0.5">{data.goals.find((g) => g.area === a.key)?.goal || <span style={{ color: MUTED }}>No goal set</span>}</p>
              </div>
            ))}
          </div>
          {months.map((m) => (
            <div key={m} className="keep mt-6">
              <h3 className="mb-1.5 font-bold">{MONTHS[m - 1]}</h3>
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="text-left font-bold uppercase" style={{ color: MUTED }}>
                    <th className="px-2 py-1">Aspect</th>
                    {WEEKS.map((w, i) => (
                      <th key={w} className="px-1 py-1 text-center">
                        W{i + 1}
                      </th>
                    ))}
                    <th className="px-2 py-1">Feedback</th>
                    <th className="px-2 py-1">Goal set</th>
                    <th className="px-2 py-1">Why the goal</th>
                  </tr>
                </thead>
                <tbody>
                  {AREAS.map((a) => {
                    const e = data.entries.find((x) => x.month === m && x.area === a.key);
                    const { goal, why } = carriedForward(data.entries, data.goals, m, a.key);
                    return (
                      <tr key={a.key} className="align-top" style={{ background: GROUP_HEX[a.group], borderTop: `1px solid ${LINE}` }}>
                        <td className="px-2 py-1.5 font-bold">{a.label}</td>
                        {WEEKS.map((w) => (
                          <td key={w} className="px-1 py-1.5 text-center font-bold">
                            {e?.[w] ?? "–"}
                          </td>
                        ))}
                        <td className="px-2 py-1.5">{e?.feedback}</td>
                        <td className="px-2 py-1.5">{goal}</td>
                        <td className="px-2 py-1.5">{why}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
          {months.length === 0 && (
            <p className="mt-4 text-sm italic" style={{ color: MUTED }}>
              No weekly scores yet.
            </p>
          )}
        </section>

        {/* Vision board */}
        <section className="page mt-12">
          <h2 className="text-2xl font-extrabold">Vision board</h2>
          {data.board ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.board} alt="Vision board 2027" className="keep mx-auto mt-4 w-full max-w-[560px] rounded-2xl" />
          ) : data.vision.length > 0 ? (
            <>
              <p className="text-sm" style={{ color: MUTED }}>
                Still being collected — the collage appears once every part has {PER_CATEGORY} pictures.
              </p>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {data.vision.map((v) =>
                  v.kind === "image" && v.image_path && data.urls[v.image_path] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={v.id} src={data.urls[v.image_path]} crossOrigin="anonymous" alt="" className="aspect-square w-full rounded-lg object-cover" />
                  ) : v.kind === "slogan" ? (
                    <div key={v.id} className="flex aspect-square items-center justify-center rounded-lg p-2 text-center font-hand text-lg font-bold" style={{ background: "#FFF1C2" }}>
                      {v.text}
                    </div>
                  ) : null
                )}
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm italic" style={{ color: MUTED }}>
              Not made yet.
            </p>
          )}
        </section>

        {/* Daily rituals */}
        <section className="page mt-12">
          <h2 className="text-2xl font-extrabold">Daily rituals</h2>
          <p className="text-sm" style={{ color: MUTED }}>
            My non-negotiables.
          </p>
          {data.rituals.length === 0 ? (
            <p className="mt-4 text-sm italic" style={{ color: MUTED }}>
              None yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {data.rituals.map((t) => (
                <li key={t.id} className="keep flex items-center gap-3 rounded-xl border px-4 py-2.5" style={{ borderColor: LINE }}>
                  <span className="text-lg">{t.icon || "✨"}</span>
                  <span className="flex-1 font-semibold">{t.title}</span>
                  <span className="text-xs" style={{ color: MUTED }}>
                    {t.day_type === "both" ? "Every day" : t.day_type === "weekday" ? "Weekdays" : "Weekends"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
