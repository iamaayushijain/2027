"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

interface Toast {
  id: number;
  message: string;
  tone: "default" | "error";
  action?: { label: string; onClick: () => void };
}

interface ToastApi {
  show: (message: string, opts?: { tone?: Toast["tone"]; action?: Toast["action"]; duration?: number }) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show: ToastApi["show"] = useCallback(
    (message, opts) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { id, message, tone: opts?.tone ?? "default", action: opts?.action }]);
      setTimeout(() => dismiss(id), opts?.duration ?? 5000);
    },
    [dismiss]
  );

  const error = useCallback((message: string) => show(message, { tone: "error", duration: 6000 }), [show]);

  return (
    <ToastContext.Provider value={{ show, error }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex animate-slide-up items-center gap-3 rounded-md px-3 py-2 text-sm shadow-pop ${
              t.tone === "error" ? "bg-[#EB5757] text-white" : "bg-[#2F2F2F] text-white/90 dark:bg-[#3A3A3A]"
            }`}
          >
            <span>{t.message}</span>
            {t.action && (
              <button
                className="rounded px-1.5 py-0.5 font-medium text-[#7FC1FF] hover:bg-white/10"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
