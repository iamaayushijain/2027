"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { goalToDraft } from "@/lib/draft";
import { SharpenFlow } from "@/components/goal-wizard/sharpen-flow";
import { Skeleton } from "@/components/ui/primitives";

export default function ResharpenPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const goal = store.goals.find((g) => g.id === id) ?? store.drafts.find((g) => g.id === id);
  // Snapshot once so live store updates don't reset the form mid-edit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => (goal ? goalToDraft(goal, store.milestones) : null), [goal?.id, store.loading]);

  if (store.loading || !initial)
    return (
      <div className="mx-auto max-w-[760px] px-6 pt-20">
        <Skeleton className="h-10 w-80" />
      </div>
    );

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-bg">
      <SharpenFlow
        initial={initial}
        initialStep={goal?.status === "draft" ? 0 : 18}
        mode={goal?.status === "draft" ? "create" : "resharpen"}
        today={store.today}
        exitLabel="Cancel"
        onExit={() => router.push(`/goals/${id}`)}
        onDone={async (gid) => {
          await store.refresh();
          router.push(`/goals/${gid}`);
        }}
      />
    </div>
  );
}
