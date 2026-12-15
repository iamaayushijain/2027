import Link from "next/link";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/constants";

/* Plain, readable pages for the privacy policy and terms. Public: no sign-in needed. */

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[720px] px-6 pb-24 pt-10 md:pt-16">
      <Link href="/" className="text-sm font-bold text-accent hover:underline">
        ← {APP_NAME}
      </Link>
      <article className="legal mt-6">{children}</article>
      <footer className="mt-16 flex flex-wrap gap-4 border-t border-[var(--line)] pt-6 text-sm text-faint">
        <Link href="/privacy" className="hover:text-muted hover:underline">
          Privacy policy
        </Link>
        <Link href="/terms" className="hover:text-muted hover:underline">
          Terms of service
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-muted hover:underline">
          {CONTACT_EMAIL}
        </a>
      </footer>
    </main>
  );
}
