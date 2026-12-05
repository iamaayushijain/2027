"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { AREAS, GROUP_TONES, QUESTIONS, type LifeAnswer, type WheelGoal } from "@/lib/life";
import { loadAnswers, loadWheel, saveAnswer, saveWheelGoal } from "@/lib/life-data";
import { celebrateBig } from "@/lib/celebrate";
import { APP_NAME } from "@/lib/constants";
import { AutoText } from "@/components/auto-text";
import { RitualsEditor } from "@/components/rituals-editor";
import { Button, Callout, cn, ProgressBar, Skeleton } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

/** name → welcome → what do I want (starred, then the rest) → wheel of life → non-negotiables → done */
const STEPS = ["name", "welcome", "want-1", "want-2", "wheel", "rituals", "done"] as const;
type Step = (typeof STEPS)[number];

const RITUAL_SUGGESTIONS = ["Drink 8 glasses of water", "Move for 30 minutes", "Read 10 pages", "Journal for 5 minutes", "No phone for the first hour", "In bed by 11 pm"];

export default function Onboarding() {
  const store = useStore();
  const toast = useToast();
  const [step, setStep] = useState<Step | null>(null);
  const [answers, setAnswers] = useState<LifeAnswer[]>([]);
  const [goals, setGoals] = useState<WheelGoal[]>([]);
  const [finishing, setFinishing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Resume where the user left off, with whatever they've already written.
  useEffect(() => {
    if (store.loading || step) return;
    Promise.all([loadAnswers(), loadWheel()])
      .then(([a, w]) => {
        setAnswers(a);
        setGoals(w.goals);
        setNameDraft(store.profile?.display_name ?? "");
      })
      .catch(() => {})
      .finally(() => setStep(STEPS[Math.min(store.profile?.onboarding_step ?? 0, STEPS.length - 1)]));
  }, [store.loading, store.profile, step]);

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0 });
    const index = STEPS.indexOf(next);
    if ((store.profile?.onboarding_step ?? 0) < index) store.updateProfile({ onboarding_step: index });
    if (next === "done") setTimeout(celebrateBig, 200);
  };

  const finish = async () => {
    setFinishing(true);
    await store.updateProfile({ onboarding_completed: true });
    window.location.href = "/wheel";
  };

  if (store.loading || !step)
    return (
      <div className="mx-auto max-w-[720px] px-6 pt-24">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="mt-4 h-4 w-96 max-w-full" />
      </div>
    );

  const index = STEPS.indexOf(step);
  const name = store.profile?.display_name?.trim();
  const answerOf = (key: string) => answers.find((a) => a.question === key)?.answer ?? "";
  const saveAnswerText = (key: (typeof QUESTIONS)[number]["key"], text: string) =>
    saveAnswer(key, { answer: text })
      .then(() => setAnswers((list) => [...list.filter((a) => a.question !== key), { question: key, answer: text, image_paths: list.find((a) => a.question === key)?.image_paths ?? [] }]))
      .catch((e: Error) => toast.error(`Couldn't save: ${e.message}`));

  const nav = (back: Step | null, next: Step, nextLabel = "Continue") => (
    <div className="mt-10 flex flex-wrap items-center gap-2">
      {back && (
        <Button onClick={() => go(back)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      )}
      <Button variant="primary" onClick={() => go(next)}>
        {nextLabel} <ArrowRight className="h-4 w-4" />
      </Button>
      <button onClick={() => go(next)} className="ml-1 text-sm font-semibold text-faint hover:text-muted hover:underline">
        Skip for now
      </button>
    </div>
  );

  const questionList = (star: boolean) => (
    <div className="mt-8 space-y-3">
      {QUESTIONS.filter((q) => q.star === star).map((q, i) => (
        <section key={q.key} className="rounded-2xl bg-card p-5 shadow-soft">
          <h2 className="text-lg font-bold">
            {q.star && <span className="mr-1.5">⭐️</span>}
            {q.text}
          </h2>
          <div className="mt-2">
            <AutoText value={answerOf(q.key)} minRows={3} autoFocus={i === 0} placeholder={q.placeholder} label={q.text} className="text-[15px] leading-relaxed" onSave={(t) => saveAnswerText(q.key, t)} />
          </div>
        </section>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen">
      <ProgressBar value={(index + 1) / STEPS.length} className="h-1.5 rounded-none" />
      <div className="mx-auto max-w-[760px] px-6 pb-32 pt-14 md:px-12 md:pt-20">
        <div key={step} className="animate-slide-up">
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
              <div className="inline-flex h-24 w-24 animate-float items-center justify-center rounded-3xl bg-card text-6xl shadow-soft">👋</div>
              <h1 className="mt-6 text-[36px] font-extrabold leading-tight tracking-tight md:text-[44px]">Hello! What should we call you?</h1>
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
              <Button type="submit" variant="primary" className="mt-6 flex" disabled={!nameDraft.trim()}>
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
                  <li>
                    <span className="font-bold">1. What do I want?</span> <span className="text-muted">Ten questions about your year. Write as much or as little as you like.</span>
                  </li>
                  <li>
                    <span className="font-bold">2. What can I do?</span> <span className="text-muted">One goal for each of the nine parts of your life.</span>
                  </li>
                  <li>
                    <span className="font-bold">3. Non-negotiables.</span> <span className="text-muted">The small things you&apos;ll do every day.</span>
                  </li>
                </ol>
              </Callout>
              <p className="mt-6 text-muted">Skip anything you can&apos;t answer yet — you can come back to it any time. Everything saves as you type.</p>
              <div className="mt-8 flex gap-2">
                <Button onClick={() => go("name")}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button variant="primary" onClick={() => go("want-1")}>
                  Let&apos;s start <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}

          {step === "want-1" && (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 1 of 3 · What do I want?</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">Start with the big four</h1>
              <p className="mt-2 text-muted">Imagine it&apos;s the end of 2027 and it was a wonderful year. Write freely — a sentence or a whole paragraph.</p>
              {questionList(true)}
              {nav("welcome", "want-2")}
            </>
          )}

          {step === "want-2" && (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 1 of 3 · What do I want?</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">And everything else</h1>
              <p className="mt-2 text-muted">Answer the ones that spark something; skip the rest.</p>
              {questionList(false)}
              {nav("want-1", "wheel")}
            </>
          )}

          {step === "wheel" && (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 2 of 3 · What can I do?</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">Your wheel of life</h1>
              <p className="mt-2 text-muted">Set one goal for 2027 in each part of your life. These fill your wheel of life, where you&apos;ll check in every week.</p>
              <div className="mt-8 space-y-2.5">
                {AREAS.map((a, i) => (
                  <div key={a.key} className={cn("flex items-start gap-3 rounded-2xl p-4", GROUP_TONES[a.group])}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card text-xl shadow-soft">{a.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{a.label}</p>
                      <AutoText
                        value={goals.find((g) => g.area === a.key)?.goal ?? ""}
                        maxLength={600}
                        autoFocus={i === 0}
                        placeholder={a.placeholder}
                        label={`${a.label} goal`}
                        className="text-[15px]"
                        onSave={(t) =>
                          saveWheelGoal(a.key, t)
                            .then(() => setGoals((list) => [...list.filter((g) => g.area !== a.key), { area: a.key, goal: t }]))
                            .catch((e: Error) => toast.error(`Couldn't save: ${e.message}`))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
              {nav("want-2", "rituals")}
            </>
          )}

          {step === "rituals" && (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Part 3 of 3 · Non-negotiables</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight">Your daily rituals</h1>
              <p className="mt-2 text-muted">The small things you&apos;ll do no matter what. Keep it to 3–6; you can change them any time.</p>
              <RitualsEditor suggestions={RITUAL_SUGGESTIONS} />
              {nav("wheel", "done", "Finish")}
            </>
          )}

          {step === "done" && (
            <>
              <div className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-card text-6xl shadow-soft">🌸</div>
              <h1 className="mt-6 text-[36px] font-extrabold leading-tight tracking-tight">This is your {APP_NAME}.</h1>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <Summary tone="bg-lilac" value={answers.filter((a) => a.answer.trim()).length} of={QUESTIONS.length} label="dreams written" />
                <Summary tone="bg-mint" value={goals.filter((g) => g.goal.trim()).length} of={AREAS.length} label="life goals set" />
                <Summary tone="bg-butter" value={store.tasks.filter((t) => t.is_active).length} label="daily rituals" />
              </div>
              <p className="mt-6 text-muted">Anything you skipped can be filled in later: dreams under <span className="font-semibold text-fg">What I want</span>, goals in the <span className="font-semibold text-fg">Wheel of life</span>.</p>
              <div className="mt-10 flex gap-2">
                <Button onClick={() => go("rituals")}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button variant="primary" disabled={finishing} onClick={finish}>
                  {finishing ? "Opening…" : "Open my wheel of life"} <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Summary({ tone, value, of, label }: { tone: string; value: number; of?: number; label: string }) {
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
