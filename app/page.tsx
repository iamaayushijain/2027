import { SignInButton } from "@/components/sign-in-button";
import { APP_NAME } from "@/lib/constants";

export default function Landing() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-6 py-24 md:px-12">
        <div className="text-[56px] leading-none">🗓️</div>
        <h1 className="mt-6 font-serif text-[88px] font-bold leading-none tracking-tight md:text-[128px]">{APP_NAME}</h1>
        <p className="mt-5 text-xl text-muted">One year. Ten goals. Every week counts.</p>
        <div className="mt-3 max-w-md text-[15px] leading-relaxed text-faint">
          Turn fuzzy wishes into sharp goals, break them into milestones, and check in three times a week. That&apos;s it.
        </div>
        <div className="mt-10">
          <SignInButton />
        </div>
      </div>
      <footer className="px-6 pb-8 text-center text-xs text-faint">Your goals are private to you.</footer>
    </main>
  );
}
