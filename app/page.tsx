import { SignInButton } from "@/components/sign-in-button";
import { APP_NAME } from "@/lib/constants";

export default function Landing() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-6 py-20 md:px-12">
        <div className="flex gap-3" aria-hidden>
          <span className="inline-flex h-16 w-16 animate-float items-center justify-center rounded-3xl bg-peach text-4xl shadow-soft">🌷</span>
          <span className="inline-flex h-16 w-16 animate-float items-center justify-center rounded-3xl bg-mint text-4xl shadow-soft [animation-delay:0.6s]">🌱</span>
          <span className="inline-flex h-16 w-16 animate-float items-center justify-center rounded-3xl bg-lilac text-4xl shadow-soft [animation-delay:1.2s]">✨</span>
        </div>
        <h1 className="mt-8 text-[88px] font-black leading-none tracking-tight text-accent md:text-[128px]">{APP_NAME}</h1>
        <p className="mt-5 text-2xl font-bold">A calm, cosy home for your year.</p>
        <p className="mt-3 max-w-md text-[16px] leading-relaxed text-muted">
          Write down what you want from your year, set a goal for every part of your life, check in on your wheel of life each week, and keep your daily rituals. Gentle, focused, yours.
        </p>
        <div className="mt-10">
          <SignInButton />
        </div>
        <div className="mt-12 grid max-w-lg grid-cols-3 gap-3 text-sm">
          {[
            ["🎡", "Wheel of life", "bg-peach"],
            ["🌈", "Vision board", "bg-lilac"],
            ["☀️", "Daily rituals", "bg-butter"],
          ].map(([icon, label, tone]) => (
            <div key={label} className={`rounded-2xl px-3 py-3 ${tone}`}>
              <div className="text-xl">{icon}</div>
              <p className="mt-1 font-bold">{label}</p>
            </div>
          ))}
        </div>
      </div>
      <footer className="px-6 pb-8 text-center text-xs text-faint">Your goals are private to you. 🔒</footer>
    </main>
  );
}
