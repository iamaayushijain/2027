"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { QUESTIONS, type LifeAnswer, type QuestionKey } from "@/lib/life";
import { loadAnswers, loadLetter, saveAnswer, saveLetter } from "@/lib/life-data";
import { removePictures, savePicture, usePictureUrls } from "@/lib/pictures";
import { DevicePicturesNote, MissingPicture } from "@/components/device-pictures";
import { Page } from "@/components/shell";
import { PageGuide } from "@/components/ui/help";
import { AutoText } from "@/components/auto-text";
import { cn, Skeleton } from "@/components/ui/primitives";
import { QuestionArt } from "@/components/question-art";
import { useToast } from "@/components/ui/toast";

const MAX_PICTURES = 6;

export default function DreamsPage() {
  const toast = useToast();
  const [answers, setAnswers] = useState<LifeAnswer[] | null>(null);
  const [letter, setLetter] = useState<string | null>(null);

  useEffect(() => {
    loadAnswers()
      .then(setAnswers)
      .catch((e: Error) => toast.error(`Couldn't load your answers: ${e.message}`));
    loadLetter()
      .then(setLetter)
      .catch(() => setLetter(""));
  }, [toast]);

  const { urls, missing } = usePictureUrls((answers ?? []).flatMap((a) => a.image_paths));
  const answered = (answers ?? []).filter((a) => a.answer.trim()).length;

  const patch = (question: QuestionKey, fields: Partial<LifeAnswer>) =>
    setAnswers((list) => {
      const rest = (list ?? []).filter((a) => a.question !== question);
      const current = (list ?? []).find((a) => a.question === question) ?? { question, answer: "", image_paths: [] };
      return [...rest, { ...current, ...fields }];
    });

  const save = async (question: QuestionKey, fields: Partial<Pick<LifeAnswer, "answer" | "image_paths">>) => {
    patch(question, fields);
    try {
      await saveAnswer(question, fields);
    } catch (e) {
      toast.error(`Couldn't save: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  };

  return (
    <Page icon="🌟" title="What I want" properties={answers && <p className="text-muted">{answered} of {QUESTIONS.length} answered</p>}>
      <p className="-mt-1 text-muted">What you really want from 2027, in your own words — and pictures.</p>

      <PageGuide>
        <p>Your letter to future you, written during onboarding, plus a few questions to dig deeper. Reread the letter whenever you need your why, rewrite anything whenever it changes, and add pictures. Everything saves as you type.</p>
      </PageGuide>

      {letter == null ? (
        <Skeleton className="mt-6 h-48 w-full rounded-3xl" />
      ) : (
        <section className="mt-6 rounded-3xl bg-card p-6 shadow-soft" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 35px, var(--line) 35px 36px)", backgroundPosition: "0 70px" }}>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <span className="text-2xl">💌</span> A letter to future me
          </h2>
          <p className="mt-1 text-sm text-muted">What you desperately want by the end of 2027, who you want to become, and why.</p>
          <div className="mt-3">
            <AutoText
              value={letter}
              minRows={6}
              placeholder={"Dear me,\n\nBy the end of 2027, I…"}
              label="A letter to future me"
              className="font-hand text-[24px] leading-[36px]"
              onSave={(t) =>
                saveLetter(t)
                  .then(() => setLetter(t))
                  .catch((e: Error) => toast.error(`Couldn't save: ${e.message}`))
              }
            />
          </div>
        </section>
      )}

      <h2 className="mt-10 text-sm font-extrabold uppercase tracking-wider text-faint">Dig deeper</h2>
      <DevicePicturesNote missing={missing.size} what="this page" />

      {answers == null ? (
        <Skeleton className="mt-6 h-96 w-full rounded-3xl" />
      ) : (
        <div className="mt-3 space-y-3">
          {QUESTIONS.map((q) => {
            const a = answers.find((x) => x.question === q.key) ?? { question: q.key, answer: "", image_paths: [] };
            return (
              <section key={q.key} className="rounded-3xl bg-card p-5 shadow-soft">
                <div className="flex items-start gap-4">
                  <div className={cn("hidden w-28 shrink-0 overflow-hidden rounded-xl p-1 sm:block", q.tone)}>
                    <QuestionArt question={q.key} className="block h-auto w-full rounded-lg" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold leading-snug">{q.text}</h2>
                    <p className="mt-1 text-sm text-muted">{q.hint}</p>
                  </div>
                </div>
                <div className="mt-2">
                  <AutoText value={a.answer} minRows={3} placeholder={q.placeholder} label={q.text} className="text-[15px] leading-relaxed" onSave={(t) => save(q.key, { answer: t })} />
                </div>
                <AnswerPictures
                  paths={a.image_paths}
                  urls={urls}
                  missing={missing}
                  onChange={(paths, removed) => {
                    save(q.key, { image_paths: paths });
                    if (removed) removePictures([removed]);
                  }}
                />
              </section>
            );
          })}
        </div>
      )}
    </Page>
  );
}

function AnswerPictures({ paths, urls, missing, onChange }: { paths: string[]; urls: Record<string, string>; missing: Set<string>; onChange: (paths: string[], removed?: string) => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, MAX_PICTURES - paths.length);
    if (!list.length) return;
    setBusy(true);
    const added: string[] = [];
    for (const file of list) {
      try {
        added.push(await savePicture(file));
      } catch (e) {
        toast.error(`${file.name}: ${e instanceof Error ? e.message : "couldn't add it"}`);
      }
    }
    if (added.length) onChange([...paths, ...added]);
    setBusy(false);
  };

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      {paths.map((p) => (
        <div key={p} className="group relative h-24 w-24 overflow-hidden rounded-xl bg-hover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {urls[p] ? <img src={urls[p]} alt="" className="h-full w-full object-cover" /> : missing.has(p) ? <MissingPicture /> : <div className="h-full w-full animate-pulse" />}
          <button
            onClick={() => onChange(paths.filter((x) => x !== p), p)}
            aria-label="Remove picture"
            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-card/90 shadow-soft transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {paths.length < MAX_PICTURES && (
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[var(--line)] text-faint transition-colors hover:bg-hover"
        >
          <ImagePlus className="h-5 w-5" />
          <span className="text-[11px] font-semibold">{busy ? "Adding…" : "Add picture"}</span>
        </button>
      )}
    </div>
  );
}
