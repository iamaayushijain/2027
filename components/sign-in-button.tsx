"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignInButton() {
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function sendLink(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
    setSending(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setSending(false);
    if (error) setError(error.message);
    else setSentTo(address);
  }

  return (
    <div className="max-w-sm">
      {sentTo ? (
        <p className="text-[15px] text-muted">
          Check <span className="font-medium">{sentTo}</span> for a sign-in link. Open it in this browser.{" "}
          <button onClick={() => setSentTo(null)} className="underline hover:no-underline">
            Use a different email
          </button>
        </p>
      ) : (
        <form onSubmit={sendLink} className="flex gap-2">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-md bg-bg px-3 text-[15px] shadow-[inset_0_0_0_1px_rgba(55,53,47,0.16)] outline-none focus:shadow-[inset_0_0_0_2px_rgba(35,131,226,0.6)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
          />
          <button
            type="submit"
            disabled={sending}
            className="h-11 shrink-0 rounded-md bg-bg px-4 text-[15px] font-medium shadow-[inset_0_0_0_1px_rgba(55,53,47,0.16)] transition-colors hover:bg-hover disabled:opacity-60 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
          >
            {sending ? "Sending…" : "Email me a link"}
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-[#EB5757]">{error}</p>}
    </div>
  );
}
