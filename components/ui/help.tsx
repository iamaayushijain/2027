"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Callout, cn } from "@/components/ui/primitives";

/** Learning mode is on unless the user has switched it off (missing column → on). */
export function useLearningMode() {
  const store = useStore();
  return store.profile?.learning_mode ?? true;
}

/** "How this page works" box at the top of a page. Only shown in learning mode. */
export function PageGuide({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const toast = useToast();
  const learning = useLearningMode();
  if (!learning) return null;

  const turnOff = async () => {
    await store.updateProfile({ learning_mode: false });
    toast.show("Learning mode off. Tap ⓘ next to any heading for help.", {
      action: { label: "Undo", onClick: () => store.updateProfile({ learning_mode: true }) },
    });
  };

  return (
    <Callout icon="🧭" className="mt-4">
      <p className="font-medium">How this page works</p>
      <div className="mt-1 space-y-1.5 text-sm text-muted">{children}</div>
      <button onClick={turnOff} className="mt-2.5 text-xs text-faint underline-offset-2 hover:text-muted hover:underline">
        I know my way around — turn off learning mode
      </button>
    </Callout>
  );
}

/**
 * Section heading with an ⓘ button. In learning mode the explanation is open
 * by default; otherwise it opens when the ⓘ is tapped.
 */
export function SectionHeading({
  title,
  help,
  aside,
  className,
}: {
  title: React.ReactNode;
  help: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  const learning = useLearningMode();
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? learning;

  return (
    <>
      <div className={cn("mb-2 mt-8 flex items-center justify-between gap-3", className)}>
        <div className="flex min-w-0 items-center gap-1">
          <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
          <button
            onClick={() => setOpen(!shown)}
            aria-label="What is this?"
            aria-expanded={shown}
            title="What is this?"
            className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-hover", shown ? "text-accent" : "text-faint hover:text-muted")}
          >
            <Info className="h-4 w-4" />
          </button>
        </div>
        {aside}
      </div>
      {shown && <div className="mb-3 animate-fade-in space-y-1.5 rounded-2xl bg-callout px-4 py-3 text-sm text-muted">{help}</div>}
    </>
  );
}
