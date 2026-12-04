"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { emptyDraft, goalToDraft } from "@/lib/draft";
import { SharpenFlow } from "@/components/goal-wizard/sharpen-flow";
import { RitualsEditor } from "@/components/rituals-editor";
import { Button, Callout, ProgressBar, Skeleton, useIsDark } from "@/components/ui/primitives";
import { celebrateBig } from "@/lib/celebrate";
import { APP_NAME, MAX_GOALS, TAG_COLORS } from "@/lib/constants";
import { formatShort } from "@/lib/dates";
import type { Category } from "@/lib/types";

type Phase = "welcome" | "sharpen" | "between" | "rituals" | "finish";

const CATEGORY_RITUALS: Record<Category, string> = {
  Health: "Move for 30 minutes",
  Career: "1 hour of deep work",
  Money: "Track today's spending",
  Relationships: "Message someone I love",
  Learning: "Read 20 pages",
  Creative: "Create for 30 minutes",
  Mind: "Meditate for 10 minutes",
  Other: "Plan tomorrow in 5 minutes",
};

export default function Onboarding() {
  const store = useStore();
  const dark = useIsDark();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);

  // Resume where the user left off.
  useEffect(() => {
    if (store.loading || phase) return;
    const step = store.profile?.onboarding_step ?? 0;
    if (step >= 3) setPhase("finish");
    else if (step === 2) setPhase("rituals");
    else if (step === 1) {
      if (store.drafts[0]) {
        setDraftId(store.drafts[0].id);
        setPhase("sharpen");
      } else setPhase(store.activeGoals.length ? "between" : "sharpen");
    } else setPhase("welcome");
  }, [store.loading, store.profile, store.drafts, store.activeGoals.length, phase]);

  const toStep = (p: Phase, step: number) => {
    setPhase(p);
    if ((store.profile?.onboarding_step ?? 0) < step) store.updateProfile({ onboarding_step: step });
  };

  const draft = store.drafts.find((d) => d.id === draftId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => (draft ? goalToDraft(draft, store.milestones) : emptyDraft(store.goals.length + store.drafts.length)), [draftId, phase === "sharpen"]);

  const suggestions = useMemo(() => {
    const out = new Set<string>();
    for (const g of store.activeGoals) {
      const m = g.if_then_plan.match(/then\s+i\s+(?:will\s+)?(.+)/i);
      if (m && m[1].length < 60) out.add(m[1].replace(/[.]$/, "").replace(/^\w/, (c) => c.toUpperCase()));
      out.add(CATEGORY_RITUALS[g.category]);
    }
    return Array.from(out).slice(0, 6);
  }, [store.activeGoals]);

  if (store.loading || !phase)
    return (
      <div className="mx-auto max-w-[720px] px-6 pt-24">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="mt-4 h-4 w-96 max-w-full" />
      </div>
    );

  if (phase === "sharpen")
    return (
      <SharpenFlow
        key={draftId ?? "new"}
        initial={initial}
        initialStep={draft?.draft_step ?? 0}
        mode="create"
        today={store.today}
        exitLabel={store.activeGoals.length ? "Skip this goal" : "Save & exit"}
        onExit={async () => {
          await store.refresh();
          setDraftId(null);
          setPhase(store.activeGoals.length ? "between" : "welcome");
        }}
        onDone={async () => {
          await store.refresh();
          setDraftId(null);
          setPhase("between");
        }}
      />
    );

  const progress = { welcome: 0.05, between: 0.45, rituals: 0.75, finish: 1, sharpen: 0.3 }[phase];
  const name = store.profile?.display_name?.split(" ")[0];

  return (
    <div className="min-h-screen">
      <ProgressBar value={progress} className="h-[3px] rounded-none" />
      <div className="mx-auto max-w-[720px] px-6 pb-32 pt-16 md:px-12 md:pt-24">
        {phase === "welcome" && (
          <div className="animate-slide-up">
            <div className="text-6xl">🗓️</div>
            <h1 className="mt-4 text-[36px] font-bold leading-tight tracking-tight md:text-[44px]">Let&apos;s design your {APP_NAME}{name ? `, ${name}` : ""}.</h1>
            <Callout icon="🧭" className="mt-8">
              <ol className="space-y-1.5 text-[15px]">
                <li>
                  <span className="font-medium">1. Sharpen your goals.</span> <span className="text-muted">Turn fuzzy wishes into goals you can measure. Up to {MAX_GOALS}.</span>
                </li>
                <li>
                  <span className="font-medium">2. Break them into milestones.</span> <span className="text-muted">3–10 checkpoints each.</span>
                </li>
                <li>
                  <span className="font-medium">3. Check in 3× a week + daily rituals.</span> <span className="text-muted">Under 10 seconds a day.</span>
                </li>
              </ol>
            </Callout>
            <p className="mt-6 text-muted">Most people take about 10 minutes per goal. Everything saves as you go.</p>
            <Button variant="primary" className="mt-8" onClick={() => toStep("sharpen", 1)}>
              Start with my first goal <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {phase === "between" && (
          <div className="animate-slide-up">
            <h1 className="text-[32px] font-bold leading-tight tracking-tight">
              {store.activeGoals.length === 1 ? "Your first goal is sharp. ✨" : `${store.activeGoals.length} goals, sharpened.`}
            </h1>
            <div className="mt-6 space-y-1">
              {store.activeGoals.map((g) => (
                <div key={g.id} className="flex items-center gap-2 py-1">
                  <span className="text-xl">{g.icon}</span>
                  <span className="font-medium">{g.title}</span>
                  <span className="text-sm text-faint">· {formatShort(g.target_date)}</span>
                </div>
              ))}
            </div>
            {store.activeGoals.length >= 6 && (
              <Callout icon="🌱" className="mt-6">
                <p className="text-sm">Fewer goals, done deeply, beat many goals done halfway. Most people do best with 3–5.</p>
              </Callout>
            )}
            <div className="mt-8 flex flex-wrap gap-2">
              {store.activeGoals.length < MAX_GOALS && (
                <Button variant="outline" onClick={() => { setDraftId(null); setPhase("sharpen"); }}>
                  <Plus className="h-4 w-4" /> Add another goal
                </Button>
              )}
              <Button variant="primary" onClick={() => toStep("rituals", 2)}>
                That&apos;s enough for now <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {phase === "rituals" && (
          <div className="animate-slide-up">
            <div className="text-5xl">☀️</div>
            <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight">Daily rituals</h1>
            <p className="mt-2 text-muted">Small things you&apos;ll tick off every day. Keep it to 3–6 — you can always change them later.</p>
            <RitualsEditor suggestions={suggestions} />
            <div className="mt-10 flex gap-2">
              <Button onClick={() => setPhase("between")}>Back</Button>
              <Button
                variant="primary"
                onClick={() => {
                  toStep("finish", 3);
                  setTimeout(celebrateBig, 200);
                }}
              >
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {phase === "finish" && (
          <div className="animate-slide-up">
            <h1 className="text-[36px] font-bold leading-tight tracking-tight">This is your {APP_NAME}.</h1>
            <p className="mt-2 text-muted">Read it once more. Then go make it happen, one week at a time.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {store.activeGoals.map((g) => {
                const c = TAG_COLORS[g.color];
                return (
                  <div key={g.id} className="overflow-hidden rounded-md shadow-[0_0_0_1px_var(--line),0_2px_4px_var(--line)]">
                    <div className="h-10" style={{ background: dark ? c.darkBg : c.bg }} />
                    <div className="px-3.5 pb-3.5">
                      <div className="-mt-4 text-3xl">{g.icon}</div>
                      <p className="mt-1 font-semibold">{g.title}</p>
                      <p className="mt-1 line-clamp-3 text-[13px] text-muted">{g.outcome}</p>
                      <p className="mt-2 text-xs text-faint">By {formatShort(g.target_date)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button
              variant="primary"
              className="mt-10"
              disabled={finishing}
              onClick={async () => {
                setFinishing(true);
                await store.updateProfile({ onboarding_completed: true });
                window.location.href = "/today";
              }}
            >
              {finishing ? "Opening…" : "Go to Today"} <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
