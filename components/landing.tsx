"use client";

import { useEffect, useRef, useState } from "react";
import { AREAS, MOODS, QUESTIONS, type AreaKey, type QuestionKey } from "@/lib/life";
import { celebrateSmall } from "@/lib/celebrate";
import { YEAR } from "@/lib/constants";
import { WheelChart } from "@/components/wheel-chart";
import { QuestionArt } from "@/components/question-art";
import { Checkbox, cn } from "@/components/ui/primitives";

/* Interactive pieces of the landing page: a playable demo of every part of the app. */

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ─── Rotating headline ─────────────────────────────────────────────────────── */

const DREAMS = [
  "finally run that 5k",
  "fall in love with mornings",
  "save a whole lot more",
  "learn the guitar",
  "call home every Sunday",
  "book the trip",
  "become a little braver",
  "start the thing",
];

export function RotatingDream() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(DREAMS[0]);

  useEffect(() => {
    if (reducedMotion()) {
      setShown(DREAMS[i]);
      const t = setTimeout(() => setI((n) => (n + 1) % DREAMS.length), 2600);
      return () => clearTimeout(t);
    }
    // Type the phrase, hold it, delete it, move on.
    const target = DREAMS[i];
    let len = shown === target ? target.length : 0;
    let phase: "type" | "hold" | "delete" = shown === target ? "hold" : "type";
    let hold = 0;
    const t = setInterval(() => {
      if (phase === "type") {
        len++;
        setShown(target.slice(0, len));
        if (len >= target.length) phase = "hold";
      } else if (phase === "hold") {
        if (++hold > 28) phase = "delete";
      } else {
        len--;
        setShown(target.slice(0, len));
        if (len <= 0) {
          clearInterval(t);
          setI((n) => (n + 1) % DREAMS.length);
        }
      }
    }, 55);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  return (
    <span className="relative whitespace-nowrap font-hand text-[1.2em] font-bold text-accent">
      {shown}
      <span className="ml-0.5 inline-block h-[0.8em] w-[3px] translate-y-[2px] animate-pulse rounded bg-accent motion-reduce:hidden" />
    </span>
  );
}

/* ─── Countdown ─────────────────────────────────────────────────────────────── */

/** Whole days until 1 January of YEAR, or null once it's here (or before mount). */
export function useDaysUntil() {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    const d = Math.ceil((new Date(YEAR, 0, 1).getTime() - Date.now()) / 86_400_000);
    setDays(d > 0 ? d : null);
  }, []);
  return days;
}

export function BigCountdown() {
  const days = useDaysUntil();
  return (
    <p className="text-[88px] font-black leading-none tracking-tight text-accent md:text-[140px]">
      {days ?? YEAR}
      {days != null && <span className="ml-3 align-middle text-2xl font-extrabold text-muted md:text-4xl">{days === 1 ? "day to go" : "days to go"}</span>}
    </p>
  );
}

/* ─── Cards ─────────────────────────────────────────────────────────────────── */

function Card({ label, hint, tone, className, children }: { label: string; hint: string; tone: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col rounded-3xl bg-card p-4 shadow-soft transition-shadow hover:shadow-pop", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-extrabold", tone)}>{label}</span>
        <span className="text-[11px] font-semibold text-faint">{hint}</span>
      </div>
      <div className="mt-2 flex-1">{children}</div>
    </div>
  );
}

const START: Record<AreaKey, number> = { body: 7, mind: 6, soul: 8, mission: 5, money: 4, growth: 7, family: 9, friends: 6, romance: 5 };

export function WheelDemo({ className }: { className?: string }) {
  const [scores, setScores] = useState<Record<AreaKey, number>>(START);
  const bump = (k: AreaKey) => setScores((s) => ({ ...s, [k]: s[k] >= 10 ? 1 : s[k] + 1 }));
  const shuffle = () => setScores(Object.fromEntries(AREAS.map((a) => [a.key, 3 + Math.floor(Math.random() * 8)])) as Record<AreaKey, number>);

  return (
    <Card label="🎡 Wheel of life" hint="Tap a slice to score it" tone="bg-peach" className={className}>
      <WheelChart scores={scores} onSliceClick={bump} labelSize={15} className="mt-2" />
      <div className="mt-2 flex justify-center">
        <button onClick={shuffle} className="rounded-full bg-hover px-3 py-1 text-xs font-bold text-muted transition-colors hover:bg-pressed">
          🎲 Another week
        </button>
      </div>
    </Card>
  );
}

type Tile = { id: string; art?: QuestionKey; text?: string; bg?: string; span?: string };

const TILES: Tile[] = [
  { id: "wins", art: "wins", span: "col-span-2" },
  { id: "s1", text: "say yes more", bg: "bg-blush" },
  { id: "movie", art: "movie" },
  { id: "s2", text: "strong & soft", bg: "bg-mint" },
  { id: "lookback", art: "lookback", span: "col-span-2" },
  { id: "leverage", art: "leverage" },
  { id: "s3", text: "Tokyo, finally ✈️", bg: "bg-sky" },
  { id: "why", art: "why" },
  { id: "s4", text: "home is people", bg: "bg-butter" },
];

function shuffled<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function VisionDemo({ className }: { className?: string }) {
  const [tiles, setTiles] = useState(TILES);
  const [spin, setSpin] = useState(0);

  return (
    <Card label="🌈 Vision board" hint="Your year, in pictures" tone="bg-lilac" className={className}>
      <div className="relative rounded-2xl bg-[#FFF6E5] p-3 dark:bg-[#2A2236]">
        <p className="mb-2 text-center font-hand text-3xl font-bold text-[#3D3048] dark:text-[#EEE8F4]">Vision board {YEAR}</p>
        <div className="grid grid-cols-4 gap-2">
          {tiles.map((t, i) => {
            const tilt = (((i * 7 + spin * 3) % 9) - 4) * 0.9;
            return (
              <div
                key={t.id}
                className={cn("transition-transform duration-500 hover:z-10 hover:!rotate-0 hover:scale-110", t.span)}
                style={{ transform: `rotate(${tilt}deg)` }}
              >
                {t.art ? (
                  <div className="overflow-hidden rounded-lg bg-white p-1 shadow-soft">
                    <QuestionArt question={t.art} className="block h-auto w-full rounded" />
                  </div>
                ) : (
                  <div className={cn("flex aspect-[4/3] h-full w-full items-center justify-center rounded-lg p-1.5 text-center font-hand text-lg font-bold leading-tight shadow-soft", t.bg)}>{t.text}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-center">
        <button
          onClick={() => {
            setTiles((t) => shuffled(t));
            setSpin((s) => s + 1);
          }}
          className="rounded-full bg-hover px-3 py-1 text-xs font-bold text-muted transition-colors hover:bg-pressed"
        >
          🔀 Shuffle the collage
        </button>
      </div>
    </Card>
  );
}

const RITUALS = [
  { icon: "💧", title: "Drink 8 glasses of water", tone: "bg-sky" },
  { icon: "🏃", title: "Move for 30 minutes", tone: "bg-mint" },
  { icon: "📖", title: "Read 10 pages", tone: "bg-butter" },
  { icon: "📵", title: "No phone for the first hour", tone: "bg-peach" },
  { icon: "✍️", title: "Journal for 5 minutes", tone: "bg-blush" },
  { icon: "🌙", title: "In bed by 11 pm", tone: "bg-lilac" },
];

export function RitualsDemo({ className }: { className?: string }) {
  const [done, setDone] = useState<Set<number>>(new Set([0]));
  const toggle = (i: number) => {
    const next = new Set(done);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    if (next.size === RITUALS.length) celebrateSmall();
    setDone(next);
  };

  return (
    <Card label="☀️ Daily rituals" hint={`${done.size}/${RITUALS.length} today`} tone="bg-butter" className={className}>
      <div className="space-y-1.5">
        {RITUALS.map((r, i) => (
          <button
            key={r.title}
            onClick={() => toggle(i)}
            aria-pressed={done.has(i)}
            className={cn("flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left text-sm transition-all", done.has(i) ? "bg-mint/70" : "hover:bg-hover")}
          >
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base", r.tone)}>{r.icon}</span>
            <span className={cn("flex-1 font-semibold", done.has(i) && "text-muted line-through decoration-2")}>{r.title}</span>
            <Checkbox checked={done.has(i)} className="h-6 w-6" />
          </button>
        ))}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-hover">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(done.size / RITUALS.length) * 100}%` }} />
      </div>
      <p className="mt-2 text-center text-xs font-bold text-muted">{done.size === RITUALS.length ? "All done for today ✨" : "Tick them off as you go"}</p>
    </Card>
  );
}

const PAST = [
  { day: "Tue", mood: "😄", text: "Ran 4k without stopping!" },
  { day: "Mon", mood: "😐", text: "Slow start, but I read my 10 pages." },
];

const ENTRY = "Said yes to the pottery class. Nervous, excited, a bit proud of myself. Small day, good day.";

export function JournalDemo({ className }: { className?: string }) {
  const [mood, setMood] = useState(4);
  const [text, setText] = useState("");
  const touched = useRef(false);

  // Write the sample entry letter by letter, until the visitor starts typing their own.
  useEffect(() => {
    if (reducedMotion()) return setText(ENTRY);
    let n = 0;
    const t = setInterval(() => {
      if (touched.current || n >= ENTRY.length) return clearInterval(t);
      setText(ENTRY.slice(0, ++n));
    }, 45);
    return () => clearInterval(t);
  }, []);

  return (
    <Card label="🌙 Journal" hint="A minute each night" tone="bg-blush" className={className}>
      <p className="text-xs font-bold text-muted">How are you feeling today?</p>
      <div className="mt-1.5 flex gap-1">
        {MOODS.map((m) => (
          <button
            key={m.value}
            onClick={() => setMood(m.value)}
            aria-label={m.label}
            aria-pressed={mood === m.value}
            className={cn("flex h-9 w-9 items-center justify-center rounded-full text-lg transition-all", mood === m.value ? "scale-110 bg-accent/15 shadow-[inset_0_0_0_1.5px_rgb(var(--accent)/0.5)]" : "hover:bg-hover")}
          >
            {m.emoji}
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          touched.current = true;
          setText(e.target.value);
        }}
        onFocus={() => (touched.current = true)}
        rows={5}
        aria-label="Try writing a journal entry"
        className="mt-2 w-full resize-none rounded-xl bg-[#FFF6E5] p-3 font-hand text-xl leading-snug text-[#3D3048] outline-none focus:shadow-[inset_0_0_0_1.5px_rgb(var(--accent)/0.5)] dark:bg-[#2A2236] dark:text-[#EEE8F4]"
      />
      <p className="mt-3 text-xs font-bold text-muted">Earlier this week</p>
      <div className="mt-1.5 space-y-1.5">
        {PAST.map((p) => (
          <div key={p.day} className="rounded-xl bg-hover px-3 py-2 text-xs">
            <span className="font-bold">
              {p.day} {p.mood}
            </span>{" "}
            <span className="text-muted">{p.text}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ─── Five questions strip ──────────────────────────────────────────────────── */

export function QuestionStrip() {
  const [open, setOpen] = useState<QuestionKey | null>(null);
  return (
    <div className="scrollbar-thin -mx-6 flex snap-x gap-4 overflow-x-auto px-6 pb-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
      {QUESTIONS.map((q, i) => (
        <button
          key={q.key}
          onClick={() => setOpen(open === q.key ? null : q.key)}
          className={cn("group w-[260px] shrink-0 snap-start rounded-3xl p-2 text-left shadow-soft transition-all hover:-translate-y-1 hover:rotate-[-1deg] hover:shadow-pop lg:w-auto", q.tone)}
        >
          <QuestionArt question={q.key} className="block h-auto w-full rounded-2xl" />
          <div className="px-2 pb-2 pt-3">
            <p className="text-xs font-extrabold text-muted">Question {i + 1}</p>
            <p className="mt-1 text-[15px] font-bold leading-snug">{q.text}</p>
            <p className={cn("mt-1.5 text-sm text-muted transition-all", open === q.key ? "block" : "hidden group-hover:block")}>{q.hint}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
