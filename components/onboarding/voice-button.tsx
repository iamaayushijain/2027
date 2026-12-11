"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { cn } from "@/components/ui/primitives";

/* Speak an answer instead of typing it, using the browser's own speech recognition
   (Chrome, Edge, Safari). Hidden where it isn't supported. Each finished phrase is passed to
   onText. Note: Chrome sends the audio to Google to turn it into text. */

interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceButton({ onText, onListening }: { onText: (text: string) => void; onListening?: (on: boolean) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const onListeningRef = useRef(onListening);
  onListeningRef.current = onListening;

  useEffect(() => {
    setSupported(!!getCtor());
    return () => rec.current?.stop();
  }, []);

  useEffect(() => {
    onListeningRef.current?.(listening);
  }, [listening]);

  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.continuous = true;
    r.interimResults = false;
    r.lang = navigator.language || "en-US";
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          const t = res[0].transcript.trim();
          if (t) onTextRef.current(t.charAt(0).toUpperCase() + t.slice(1));
        }
      }
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone access was blocked." : "Couldn't hear that — try again.");
    r.onend = () => setListening(false);
    rec.current = r;
    setError(null);
    try {
      r.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={listening}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors",
          listening ? "bg-blush text-fg" : "bg-hover text-muted hover:bg-pressed"
        )}
      >
        {listening ? (
          <>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e0577f] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#e0577f]" />
            </span>
            Listening… tap to stop <Square className="h-3 w-3" />
          </>
        ) : (
          <>
            <Mic className="h-4 w-4" /> Speak instead
          </>
        )}
      </button>
      {error && <span className="text-xs text-muted">{error}</span>}
    </span>
  );
}
