import Link from "next/link";

export default function AuthError() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="text-4xl">🔒</div>
      <h1 className="mt-4 text-2xl font-bold">Sign-in didn&apos;t complete</h1>
      <p className="mt-2 text-muted">
        Something went wrong while signing in. If you used an email link, open it in the same browser you requested it from, and use the newest link — each one works once.
      </p>
      <Link href="/" className="mt-6 w-fit rounded px-3 py-1.5 text-sm shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover">
        Back to sign in
      </Link>
    </main>
  );
}
