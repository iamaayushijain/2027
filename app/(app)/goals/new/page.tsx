"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { useStore } from "@/lib/store";
import { emptyDraft, goalToDraft } from "@/lib/draft";
import { SharpenFlow } from "@/components/goal-wizard/sharpen-flow";
import { Page } from "@/components/shell";
import { Skeleton } from "@/components/ui/primitives";
import { MAX_GOALS } from "@/lib/constants";

function NewGoal() {
  const router = useRouter();
  const params = useSearchParams();
  const store = useStore();
  const draftId = params.get("draft");
  const draft = store.drafts.find((d) => d.id === draftId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => (draft ? goalToDraft(draft, store.milestones) : emptyDraft(store.goals.length + store.drafts.length)), [draft?.id, store.loading]);

  if (store.loading)
    return (
      <div className="mx-auto max-w-[760px] px-6 pt-20">
        <Skeleton className="h-10 w-80" />
      </div>
    );

  if (!draft && store.activeGoals.length >= MAX_GOALS)
    return (
      <Page icon="✋" title={`You have ${MAX_GOALS} active goals`}>
        <p className="text-muted">Fewer goals, done deeply, beat many goals done halfway. Archive or achieve one to make room.</p>
        <Link href="/goals" className="mt-3 inline-block text-sm underline">
          Back to goals
        </Link>
      </Page>
    );

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-bg">
      <SharpenFlow
        key={draft?.id ?? "new"}
        initial={initial}
        initialStep={draft?.draft_step ?? 0}
        mode="create"
        today={store.today}
        exitLabel="Save & exit"
        onExit={async () => {
          await store.refresh();
          router.push("/goals");
        }}
        onDone={async (id) => {
          await store.refresh();
          router.push(`/goals/${id}`);
        }}
      />
    </div>
  );
}

export default function NewGoalPage() {
  return (
    <Suspense>
      <NewGoal />
    </Suspense>
  );
}
