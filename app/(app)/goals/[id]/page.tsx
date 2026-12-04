"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { Page } from "@/components/shell";
import { GoalDetail } from "@/components/goal-detail";
import { Skeleton, useIsDark } from "@/components/ui/primitives";
import { TAG_COLORS } from "@/lib/constants";

export default function GoalPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const dark = useIsDark();
  const goal = store.goals.find((g) => g.id === id);
  const draft = store.drafts.find((g) => g.id === id);

  if (store.loading)
    return (
      <div className="mx-auto max-w-[900px] px-6 pt-20 md:px-24">
        <Skeleton className="h-16 w-16" />
        <Skeleton className="mt-4 h-10 w-80" />
        <Skeleton className="mt-6 h-4 w-full max-w-lg" />
      </div>
    );

  if (draft)
    return (
      <Page icon={draft.icon} title={draft.title || "Unfinished goal"}>
        <p className="text-muted">This goal isn&apos;t committed yet.</p>
        <Link href={`/goals/new?draft=${draft.id}`} className="mt-3 inline-block rounded bg-accent px-3 py-1.5 text-sm font-medium text-white">
          Continue sharpening
        </Link>
      </Page>
    );

  if (!goal)
    return (
      <Page icon="🤷" title="Goal not found">
        <Link href="/goals" className="text-sm text-muted underline">
          Back to goals
        </Link>
      </Page>
    );

  const c = TAG_COLORS[goal.color];
  return (
    <Page icon={goal.icon} title={goal.title} cover={dark ? c.darkBg : c.bg}>
      <GoalDetail goal={goal} />
    </Page>
  );
}
