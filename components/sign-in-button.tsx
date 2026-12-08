"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Google sign-in. Pass children and a className to render a plain styled button instead of the Google one. */
export function SignInButton({ children, className }: { children?: React.ReactNode; className?: string } = {}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <div>
      {children ? (
        <button onClick={signIn} disabled={loading} className={className}>
          {loading ? "Opening Google…" : children}
        </button>
      ) : (
        <button
          onClick={signIn}
          disabled={loading}
          className="inline-flex h-12 items-center gap-3 rounded-full bg-card px-6 text-[15px] font-bold shadow-pop transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {loading ? "Opening Google…" : "Continue with Google"}
        </button>
      )}
      {error && <p className="mt-3 text-sm text-[#EB5757]">{error}</p>}
    </div>
  );
}
