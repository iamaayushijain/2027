"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Share2, Volume2, VolumeX } from "lucide-react";
import { useStore } from "@/lib/store";
import { AREAS, type AreaKey } from "@/lib/life";
import { loadLetter, saveLetter } from "@/lib/life-data";
import { CHEERS, INTRO_LINES, LETTER_STARTERS, scoreWord } from "@/lib/onboarding";
import { buzz, sound } from "@/lib/sound";
import { saveShareCard } from "@/lib/share-card";
import { celebrateBig } from "@/lib/celebrate";
import { APP_NAME } from "@/lib/constants";
import { AutoText } from "@/components/auto-text";
import { RitualsEditor } from "@/components/rituals-editor";
import { WheelChart } from "@/components/wheel-chart";
import { GrowthPath } from "@/components/onboarding/growth-path";
import { InteractiveWheel } from "@/components/onboarding/interactive-wheel";
import { VoiceButton } from "@/components/onboarding/voice-button";
import { Button, Callout, cn, Skeleton } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

/** name → welcome → score the wheel → letter to future self → daily steps → done.
    The index of each step is saved as profiles.onboarding_step: if you reorder or insert steps,
    add a migration that moves people midway through back to a safe step (see 0010). */
const STEPS = ["name", "welcome", "wheel", "letter", "rituals", "done"] as const;
type Step = (typeof STEPS)[number];
const LAST = STEPS.length - 1;
const MARKS = [
  { at: 2 / LAST, label: "Wheel" },
  { at: 3 / LAST, label: "Letter" },
  { at: 4 / LAST, label: "Daily steps" },
];

const RITUAL_SUGGESTIONS = ["Drink 8 glasses of water", "Move for 30 minutes", "Read 10 pages", "Journal for 5 minutes", "No phone for the first hour", "In bed by 11 pm"];
const SPARKLES = [
  { left: "-18%", top: "10%", delay: "0s" },
  { left: "95%", top: "0%", delay: "0.4s" },
  { left: "90%", top: "70%", delay: "0.8s" },
  { left: "-10%", top: "75%", delay: "1.1s" },
];

type Scores = Partial<Record<AreaKey, number>>;
type Appender = { append: (text: string) => void } | null;

/** The first few meaningful lines of the letter, for the finish screen. */
function letterLines(letter: string, max: number) {
  return letter
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 3 && !/^dear\b/i.test(l))
    .slice(0, max)
    .map((l) => (l.length > 120 ? `${l.slice(0, 117)}…` : l));
}

export default function Onboarding() {
  const store = useStore();
  const toast = useToast();
  const [step, setStep] = useState<Step | null>(null);
  const [letter, setLetter] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Sound, the opening screen and the intro lines.
  const [gate, setGate] = useState(true);
  const [introLine, setIntroLine] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(false);

  // Motion and encouragement.
  const [dir, setDir] = useState<"forward" | "back">("forward");
  const [cheer, setCheer] = useState<{ id: number; text: string } | null>(null);
  const [alive, setAlive] = useState(false);
  const aliveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The wheel: how each area feels today.
  const [scores, setScores] = useState<Scores>({});
  const scoresRef = useRef(scores);
  scoresRef.current = scores;
  const [rateArea, setRateArea] = useState<AreaKey>(AREAS[0].key);

  // The finish screen.
  const [filled, setFilled] = useState(false);
  const [savingCard, setSavingCard] = useState(false);

  const letterApi = useRef<Appender>(null);
  // What's in the letter right now, which may not be saved yet.
  const draft = useRef<string | null>(null);

  // Resume where the user left off, with whatever they've already written.
  useEffect(() => {
    if (store.loading || step) return;
    loadLetter()
      .then((l) => setLetter(l))
      .catch(() => {})
      .finally(() => {
        setNameDraft(store.profile?.display_name ?? "");
        setScores((store.profile?.wheel_baseline ?? {}) as Scores);
        setStep(STEPS[Math.min(store.profile?.onboarding_step ?? 0, LAST)]);
      });
  }, [store.loading, store.profile, step]);

  useEffect(() => {
    setMuted(sound().isMuted());
    return () => {
      sound().stop();
      clearTimeout(aliveTimer.current);
    };
  }, []);

  // The intro: one line at a time, then on to the name screen.
  useEffect(() => {
    if (introLine == null) return;
    const t = setTimeout(() => setIntroLine(introLine < INTRO_LINES.length ? introLine + 1 : null), introLine < INTRO_LINES.length ? 2100 : 900);
    return () => clearTimeout(t);
  }, [introLine]);

  // Music sits lower while people write, and almost silent while the microphone listens.
  useEffect(() => {
    if (gate) return;
    sound().setLevel(listening ? 0.05 : step === "letter" ? 0.45 : 1);
  }, [gate, listening, step]);

  // Fill the wheel a moment after the finish screen appears, so it grows in.
  useEffect(() => {
    if (step !== "done") return setFilled(false);
    const t = setTimeout(() => setFilled(true), 250);
    return () => clearTimeout(t);
  }, [step]);

  const index = step ? STEPS.indexOf(step) : 0;
  const name = store.profile?.display_name?.trim();
  const scored = AREAS.filter((a) => scores[a.key] != null).length;
  const activeRituals = store.tasks.filter((t) => t.is_active).length;

  const showCheer = (text: string) => {
    setCheer({ id: Date.now(), text });
    sound().play("chime");
    buzz(15);
  };

  const saveBaseline = () => {
    const clean = Object.fromEntries(Object.entries(scoresRef.current).filter(([, v]) => typeof v === "number")) as Record<string, number>;
    if (Object.keys(clean).length) store.updateProfile({ wheel_baseline: clean });
  };

  const go = (next: Step) => {
    if (!step) return;
    const from = STEPS.indexOf(step);
    const to = STEPS.indexOf(next);
    setDir(to < from ? "back" : "forward");
    if (step === "wheel") saveBaseline();
    // A little encouragement after finishing the wheel or the letter.
    const forward = to > from;
    if (forward && step === "wheel" && scored) showCheer(scored === AREAS.length ? "Your wheel, today 🎡" : "Saved your starting point 🌱");
    else if (forward && step === "letter" && (draft.current ?? letter).trim()) showCheer(CHEERS[2]);
    else sound().play("page");
    buzz(8);
    draft.current = null;
    setStep(next);
    setListening(false);
    window.scrollTo({ top: 0 });
    if ((store.profile?.onboarding_step ?? 0) < to) store.updateProfile({ onboarding_step: to });
    if (next === "done") {
      setTimeout(() => {
        sound().play("swell");
        celebrateBig();
      }, 200);
    }
  };

  const begin = (withSound: boolean) => {
    const s = sound();
    s.setMuted(!withSound);
    setMuted(!withSound);
    s.start(); // must run inside the tap, or the browser keeps it silent
    setGate(false);
    if (index === 0) setIntroLine(0);
  };

  const toggleMute = () => {
    const next = !muted;
    sound().setMuted(next);
    setMuted(next);
    if (!next) sound().start();
  };

  const poke = (text?: string) => {
    if (text != null) draft.current = text;
    setAlive(true);
    clearTimeout(aliveTimer.current);
    aliveTimer.current = setTimeout(() => setAlive(false), 1200);
  };

  const finish = async () => {
    setFinishing(true);
    await Promise.all([store.updateProfile({ onboarding_completed: true }), sound().fadeOut(900)]);
    window.location.href = "/wheel";
  };

  const setScore = (area: AreaKey, score: number) => {
    if (scoresRef.current[area] === score) return;
    const next = { ...scoresRef.current, [area]: score };
    scoresRef.current = next;
    setScores(next);
    sound().play("tick", (score - 1) / 9);
    buzz(5);
  };

  const saveCard = async () => {
    setSavingCard(true);
    sound().play("pop");
    try {
      await saveShareCard({
        name: name ?? "",
        scores,
        stats: [
          [scored, "areas scored"],
          [letter.trim() ? 1 : 0, "letter to me"],
          [activeRituals, "daily steps"],
        ],
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSavingCard(false);
    }
  };

  if (store.loading || !step)
    return (
      <div className="mx-auto max-w-[720px] px-6 pt-24">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="mt-4 h-4 w-96 max-w-full" />
      </div>
    );

  /* ── The opening screen: one tap starts the music (browsers need a tap first) ── */
  if (gate) {
    const fresh = index === 0;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="flex animate-reveal flex-col items-center">
          <div className="inline-flex h-28 w-28 animate-float items-center justify-center rounded-[32px] bg-card text-7xl shadow-soft">{fresh ? "🌷" : "🌸"}</div>
          <h1 className="mt-8 text-[38px] font-extrabold leading-tight tracking-tight md:text-[48px]">{fresh ? `Your ${APP_NAME} starts here.` : `Welcome back${name ? `, ${name}` : ""}.`}</h1>
          <p className="mt-3 max-w-md text-muted">{fresh ? "Find a quiet moment. It takes about 10 minutes, and soft music will keep you company." : "Let's pick up right where you left off."}</p>
          <Button variant="primary" className="mt-10 px-6 py-3 text-base" onClick={() => begin(true)} autoFocus>
            {fresh ? `Begin my ${APP_NAME}` : `Continue my ${APP_NAME}`} ✨
          </Button>
          <button onClick={() => begin(false)} className="mt-4 text-sm font-semibold text-faint hover:text-muted hover:underline">
            Continue without sound
          </button>
        </div>
      </div>
    );
  }

  const muteButton = (
    <button
      onClick={toggleMute}
      className="fixed right-4 top-14 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-card text-muted shadow-soft hover:text-fg md:right-6"
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
      title={muted ? "Turn sound on" : "Turn sound off"}
    >
      {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );

  /* ── The intro: a few lines that fade in over the music ── */
  if (introLine != null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        {muteButton}
        <div className="space-y-3">
          {INTRO_LINES.slice(0, Math.min(introLine + 1, INTRO_LINES.length)).map((line, i) => (
            <p key={line} className={cn("animate-reveal font-hand leading-tight", i === INTRO_LINES.length - 1 ? "text-5xl text-accent md:text-6xl" : "text-4xl text-fg md:text-5xl")}>
              {line}
            </p>
          ))}
        </div>
        <button onClick={() => setIntroLine(null)} className="fixed bottom-10 text-sm font-semibold text-faint hover:text-muted hover:underline">
          Skip intro
        </button>
      </div>
    );
  }

  const nav = (back: Step | null, next: Step, nextLabel = "Continue", skip = true) => (
    <div className="mt-10 flex flex-wrap items-center gap-2">
      {back && (
        <Button onClick={() => go(back)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      )}
      <Button variant="primary" onClick={() => go(next)}>
        {nextLabel} <ArrowRight className="h-4 w-4" />
      </Button>
      {skip && (
        <button onClick={() => go(next)} className="ml-1 text-sm font-semibold text-faint hover:text-muted hover:underline">
          Skip for now
        </button>
      )}
    </div>
  );

  /* ── Part 1: how does each area of life feel today? ── */
  const rateScreen = () => {
    const area = AREAS.find((a) => a.key === rateArea)!;
    const score = scores[rateArea];
    return (
      <>
        <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 1 of 3 · Your wheel of life</p>
        <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">How does your life feel today?</h1>
        <p className="mt-2 text-muted">Drag outwards on each slice: the further from the centre, the happier you are with that part of life. This is your &ldquo;before&rdquo; picture, to look back on in December.</p>

        <div className="mt-8 grid items-center gap-6 md:grid-cols-[1fr_250px]">
          <InteractiveWheel
            values={scores}
            selected={rateArea}
            onSelect={setRateArea}
            onScore={setScore}
            label={`Your wheel of life today: ${AREAS.map((a) => `${a.label} ${scores[a.key] ?? "not scored"}`).join(", ")}`}
            className="mx-auto block h-auto w-full max-w-[440px] select-none"
          />
          <div className="rounded-2xl bg-card p-5 shadow-soft">
            <p className="text-lg font-bold">
              {area.emoji} {area.label}
            </p>
            <p className="mt-1 text-[40px] font-extrabold leading-none tabular-nums">
              {score ?? "–"}
              <span className="text-base font-semibold text-muted">/10</span>
            </p>
            <p className="mt-1 text-sm font-semibold text-muted">{scoreWord(score)}</p>
            <input
              type="range"
              min={1}
              max={10}
              value={score ?? 5}
              onChange={(e) => setScore(rateArea, Number(e.target.value))}
              aria-label={`${area.label} today, out of 10`}
              className={cn("mt-4 w-full accent-[rgb(var(--accent))]", score == null && "opacity-50")}
            />
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {AREAS.map((a) => (
                <button
                  key={a.key}
                  onClick={() => setRateArea(a.key)}
                  aria-pressed={rateArea === a.key}
                  className={cn("rounded-xl px-1 py-1.5 text-xs font-bold transition-colors", rateArea === a.key ? "bg-accent text-white" : scores[a.key] != null ? "bg-callout text-fg" : "bg-hover text-muted")}
                >
                  {a.emoji} {scores[a.key] ?? "–"}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs font-semibold text-faint">
              {scored} of {AREAS.length} scored
            </p>
          </div>
        </div>
        {nav("welcome", "letter", "Next: my letter")}
      </>
    );
  };

  /* ── Part 2: a letter to the person you'll be on 31 December 2027 ── */
  const letterScreen = () => (
    <>
      <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 2 of 3 · A letter to future me</p>
      <div className="mt-4 flex items-start gap-5">
        <div className="relative shrink-0">
          <div className={cn("flex h-20 w-20 items-center justify-center rounded-3xl bg-blush text-5xl shadow-soft", alive ? "animate-alive" : "animate-float")}>💌</div>
          {alive &&
            SPARKLES.map((s) => (
              <span key={s.left} className="pointer-events-none absolute animate-sparkle text-xl" style={{ left: s.left, top: s.top, animationDelay: s.delay }} aria-hidden>
                ✨
              </span>
            ))}
        </div>
        <div>
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight md:text-[34px]">Dear me, it&apos;s 31 December {APP_NAME}…</h1>
        </div>
      </div>
      <p className="mt-4 text-muted">
        Write to the person you&apos;ll be at the end of next year. What do you <span className="font-semibold text-fg">desperately want to have achieved</span>? What kind of <span className="font-semibold text-fg">person do you want to have become</span>? And <span className="font-semibold text-fg">why</span> does it matter so much?
      </p>

      <div className="mt-6 rounded-3xl bg-card p-6 shadow-soft" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 35px, var(--line) 35px 36px)", backgroundPosition: "0 22px" }}>
        <AutoText
          value={letter}
          minRows={9}
          autoFocus
          placeholder={"Dear me,\n\nBy the end of 2027, I…"}
          label="A letter to future me"
          className="font-hand text-[24px] leading-[36px]"
          onSave={(t) =>
            saveLetter(t)
              .then(() => setLetter(t))
              .catch((e: Error) => toast.error(`Couldn't save: ${e.message}`))
          }
          onType={(t) => poke(t)}
          api={letterApi}
        />
        <p className="mt-2 text-right font-hand text-2xl text-muted">— {name || "me"}, December 2026</p>
      </div>

      <div className="mt-3">
        <VoiceButton
          onText={(t) => {
            letterApi.current?.append(t);
            poke();
          }}
          onListening={setListening}
        />
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-faint">Not sure how to start? Tap a line</p>
        <div className="flex flex-wrap gap-1.5">
          {LETTER_STARTERS.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => {
                letterApi.current?.append(line.replace(/…$/, " "));
                poke();
                sound().play("pop");
                buzz(8);
              }}
              className="rounded-full bg-hover px-3 py-1.5 text-left text-sm font-semibold text-muted transition-transform hover:bg-pressed active:scale-95"
            >
              + {line}
            </button>
          ))}
        </div>
      </div>
      {nav("wheel", "rituals", "Seal my letter 💌")}
    </>
  );

  const excerpt = letterLines(letter, 2).join(" ");
  const quotes = letterLines(letter, 3);
  const summaryDelay = 1.2 + quotes.length * 0.6 + 0.2;
  const progress = index / LAST;

  return (
    <div className="min-h-screen overflow-x-hidden">
      <GrowthPath value={progress} marks={MARKS} />
      {muteButton}
      {cheer && (
        <div
          key={cheer.id}
          onAnimationEnd={() => setCheer(null)}
          className="pointer-events-none fixed left-1/2 top-24 z-40 animate-cheer rounded-full bg-card px-5 py-2.5 text-lg font-extrabold shadow-pop"
          role="status"
        >
          {cheer.text}
        </div>
      )}
      <div className="mx-auto max-w-[760px] px-6 pb-32 pt-10 md:px-12 md:pt-14">
        <div key={step} className={dir === "back" ? "animate-page-back" : "animate-page-in"} style={{ transformOrigin: dir === "back" ? "right center" : "left center" }}>
          {step === "name" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const n = nameDraft.trim();
                if (!n) return;
                if (n !== store.profile?.display_name) await store.updateProfile({ display_name: n });
                go("welcome");
              }}
            >
              <h1 className="text-[36px] font-extrabold leading-tight tracking-tight md:text-[44px]">Hello! What should we call you?</h1>
              <p className="mt-2 text-muted">Your first name or a nickname — it&apos;s how {APP_NAME} will greet you.</p>
              <input
                autoFocus
                value={nameDraft}
                maxLength={60}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
                className="input-box mt-8 h-14 max-w-sm rounded-2xl px-5 text-2xl font-bold"
              />
              <div className="mt-5 h-16" aria-live="polite">
                {nameDraft.trim() && (
                  <p key={nameDraft.trim()} className="animate-pop font-hand text-5xl leading-tight text-accent">
                    Hi, {nameDraft.trim()}!
                  </p>
                )}
              </div>
              <Button type="submit" variant="primary" className="mt-4 flex" disabled={!nameDraft.trim()}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          {step === "welcome" && (
            <>
              <div className="inline-flex h-24 w-24 animate-float items-center justify-center rounded-3xl bg-card text-6xl shadow-soft">🌷</div>
              <h1 className="mt-6 text-[36px] font-extrabold leading-tight tracking-tight md:text-[44px]">
                Let&apos;s dream up your {APP_NAME}
                {name ? `, ${name}` : ""}.
              </h1>
              <Callout icon="🧭" className="mt-8 bg-lilac">
                <ol className="space-y-1.5 text-[15px]">
                  <li className="animate-reveal" style={{ animationDelay: "0.2s" }}>
                    <span className="font-bold">1. Your wheel of life.</span> <span className="text-muted">Score how each part of your life feels today.</span>
                  </li>
                  <li className="animate-reveal" style={{ animationDelay: "0.5s" }}>
                    <span className="font-bold">2. A letter to future me.</span> <span className="text-muted">What you want most by the end of {APP_NAME}, who you want to become, and why.</span>
                  </li>
                  <li className="animate-reveal" style={{ animationDelay: "0.8s" }}>
                    <span className="font-bold">3. Daily steps.</span> <span className="text-muted">The small things you&apos;ll do every day to get there.</span>
                  </li>
                </ol>
              </Callout>
              <p className="mt-6 text-muted">Skip anything you can&apos;t answer yet — you can come back to it any time. Everything saves as you go.</p>
              {nav("name", "wheel", "Let's start", false)}
            </>
          )}

          {step === "wheel" && rateScreen()}

          {step === "letter" && letterScreen()}

          {step === "rituals" && (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 3 of 3 · One small step at a time</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">Your daily steps</h1>
              <p className="mt-2 text-muted">Which small things, done every day, will turn your letter into real life? Keep it to 3–6; you can change them any time.</p>
              {excerpt && (
                <Callout icon="💌" className="mt-6 bg-blush/60">
                  <p className="font-hand text-[22px] leading-snug">&ldquo;{excerpt}&rdquo;</p>
                </Callout>
              )}
              <RitualsEditor
                suggestions={RITUAL_SUGGESTIONS}
                onAdded={() => {
                  sound().play("pop", Math.random());
                  buzz(10);
                }}
              />
              {activeRituals > 6 && (
                <Callout icon="🌱" className="mt-6 animate-reveal bg-butter">
                  <p className="text-[15px]">
                    <span className="font-bold">Small and steady wins.</span> <span className="text-muted">You have {activeRituals} daily steps. Most people stick with 3–6; maybe start with fewer and add more once they feel easy?</span>
                  </p>
                </Callout>
              )}
              {nav("letter", "done", "Finish")}
            </>
          )}

          {step === "done" && (
            <>
              <div className="inline-flex h-24 w-24 animate-float items-center justify-center rounded-3xl bg-card text-6xl shadow-soft">🌸</div>
              <h1 className="mt-6 animate-reveal text-[36px] font-extrabold leading-tight tracking-tight">This is your {APP_NAME}{name ? `, ${name}` : ""}.</h1>

              <div className="mt-6 animate-reveal rounded-3xl bg-card p-4 shadow-soft" style={{ animationDelay: "0.3s" }}>
                <WheelChart scores={filled ? scores : {}} labelSize={11} />
              </div>

              {quotes.length > 0 && (
                <div className="mt-6 space-y-3">
                  {quotes.map((q, i) => (
                    <p key={i} className={cn("animate-reveal font-hand text-[28px] leading-snug text-fg", i % 2 ? "pl-8 text-right md:pl-24" : "pr-8 md:pr-24")} style={{ animationDelay: `${1.2 + i * 0.6}s` }}>
                      &ldquo;{q}&rdquo;
                    </p>
                  ))}
                </div>
              )}

              <div className="animate-reveal" style={{ animationDelay: `${summaryDelay}s` }}>
                <div className="mt-8 grid gap-3 sm:grid-cols-3">
                  <Summary tone="bg-mint" value={scored} of={AREAS.length} label="areas scored" />
                  <Summary tone="bg-blush" value={letter.trim() ? "💌" : "–"} label={letter.trim() ? "letter sealed" : "letter not written yet"} />
                  <Summary tone="bg-butter" value={activeRituals} label="daily steps" />
                </div>
                <p className="mt-6 text-muted">
                  Next, set a goal for each part of your <span className="font-semibold text-fg">Wheel of life</span>. Your letter lives under <span className="font-semibold text-fg">What I want</span>, whenever you want to reread it.
                </p>
                <div className="mt-10 flex flex-wrap gap-2">
                  <Button onClick={() => go("rituals")}>
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <Button onClick={saveCard} disabled={savingCard}>
                    <Share2 className="h-4 w-4" /> {savingCard ? "Making your card…" : `Save my ${APP_NAME} card`}
                  </Button>
                  <Button variant="primary" disabled={finishing} onClick={finish}>
                    {finishing ? "Opening…" : "Open my wheel of life"} <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Summary({ tone, value, of, label }: { tone: string; value: React.ReactNode; of?: number; label: string }) {
  return (
    <div className={cn("rounded-2xl px-4 py-3.5", tone)}>
      <p className="text-[28px] font-extrabold leading-tight tabular-nums">
        {value}
        {of != null && <span className="text-base font-semibold text-muted">/{of}</span>}
      </p>
      <p className="text-xs font-semibold text-muted">{label}</p>
    </div>
  );
}
