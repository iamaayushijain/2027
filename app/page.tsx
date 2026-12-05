import { SignInButton } from "@/components/sign-in-button";
import { Countdown } from "@/components/countdown";
import { APP_NAME, YEAR } from "@/lib/constants";

const TRUTHS = [
  {
    icon: "🌱",
    tone: "bg-mint",
    title: "You're not starting from zero.",
    body: "You're starting from everything this year taught you, the wins and the hard parts. That's a head start.",
  },
  {
    icon: "🧭",
    tone: "bg-sky",
    title: "A clear year beats a busy one.",
    body: "Most years drift because nobody asks what we really want. Answer that once, honestly, and the rest gets lighter.",
  },
  {
    icon: "🫶",
    tone: "bg-blush",
    title: "Gentle beats perfect.",
    body: "No streak-shaming or guilt. Show up most days, be kind to yourself on the rest, and keep going.",
  },
];

const JOURNEY = [
  { n: 1, icon: "🌟", tone: "bg-lilac", title: "Dream", body: "Five honest questions about what you really want, and why." },
  { n: 2, icon: "🎡", tone: "bg-peach", title: "Plan", body: "One goal for each of the nine parts of your life: body, mind, soul, work, money, love and more." },
  { n: 3, icon: "🌈", tone: "bg-butter", title: "See it", body: "A vision board collage of the year you're about to have, ready to download and keep." },
  { n: 4, icon: "☀️", tone: "bg-mint", title: "Live it", body: "Small daily rituals, a weekly check-in on your wheel, and a minute to reflect each night." },
];

export default function Landing() {
  return (
    <main className="overflow-x-hidden">
      {/* Hero */}
      <section className="mx-auto flex min-h-[92vh] w-full max-w-[920px] flex-col justify-center px-6 py-16 md:px-12">
        <div className="flex gap-3" aria-hidden>
          {[
            ["🌷", "bg-peach", ""],
            ["🌱", "bg-mint", "[animation-delay:0.6s]"],
            ["✨", "bg-lilac", "[animation-delay:1.2s]"],
            ["🌈", "bg-sky", "[animation-delay:1.8s]"],
          ].map(([e, tone, delay]) => (
            <span key={e} className={`inline-flex h-14 w-14 animate-float items-center justify-center rounded-3xl text-3xl shadow-soft md:h-16 md:w-16 md:text-4xl ${tone} ${delay}`}>
              {e}
            </span>
          ))}
        </div>
        <div className="mt-8">
          <Countdown />
        </div>
        <h1 className="mt-5 text-[46px] font-black leading-[1.02] tracking-tight md:text-[76px]">
          Make <span className="text-accent">{YEAR}</span> the <span className="whitespace-nowrap font-hand text-[1.25em] font-bold text-accent">greatest year</span> of your life.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted md:text-xl">
          Not by trying harder, but by knowing what you want, why you want it, and taking one small step every day. {APP_NAME} is a calm, cosy home for that.
        </p>
        <div className="mt-9">
          <SignInButton />
        </div>
        <p className="mt-4 text-sm text-faint">Takes a few minutes to set up · private to you 🔒</p>
      </section>

      {/* Hope */}
      <section className="mx-auto max-w-[920px] px-6 py-16 md:px-12">
        <p className="text-xs font-extrabold uppercase tracking-wider text-accent">Why this year can be different</p>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight md:text-[40px]">Next year doesn&apos;t have to look like the last one.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {TRUTHS.map((t) => (
            <div key={t.title} className={`rounded-3xl p-6 ${t.tone}`}>
              <div className="text-3xl">{t.icon}</div>
              <p className="mt-3 text-lg font-extrabold leading-snug">{t.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Compounding */}
      <section className="mx-auto max-w-[920px] px-6 py-12 md:px-12">
        <div className="rounded-[32px] bg-card p-8 shadow-soft md:p-12">
          <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
            <div>
              <p className="text-[84px] font-black leading-none tracking-tight text-accent md:text-[112px]">37×</p>
              <p className="mt-1 font-hand text-2xl text-muted">1.01³⁶⁵ ≈ 37.8</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold leading-snug">Get 1% better each day, and by the end of the year you&apos;re about 37 times better off.</p>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                Great years aren&apos;t made of a few giant leaps. They come from small, kind, repeated steps: a glass of water, ten pages, one honest conversation. {APP_NAME} helps you take them, day after day.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="mx-auto max-w-[920px] px-6 py-16 md:px-12">
        <p className="text-xs font-extrabold uppercase tracking-wider text-accent">How you&apos;ll get there</p>
        <h2 className="mt-2 text-[32px] font-extrabold leading-tight tracking-tight md:text-[40px]">From a wish to a way of living.</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {JOURNEY.map((s) => (
            <li key={s.n} className="flex gap-4 rounded-3xl bg-card p-5 shadow-soft">
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl ${s.tone}`}>{s.icon}</span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-faint">Step {s.n}</p>
                <p className="text-lg font-extrabold">{s.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Letter from the future */}
      <section className="mx-auto max-w-[720px] px-6 py-16 md:px-12">
        <div className="-rotate-1 rounded-3xl bg-butter p-8 shadow-pop md:p-10">
          <p className="font-hand text-[26px] leading-snug md:text-[30px]">
            Dear me,
            <br />
            <br />
            It&apos;s the 31st of December {YEAR}. I&apos;m writing to say thank you, for deciding, back when the year was still blank, that this one would be different. For the small things you kept doing even on the hard days. We did it. This was the best year yet.
            <br />
            <br />
            Love, future you 💛
          </p>
        </div>
      </section>

      {/* Final call */}
      <section className="mx-auto flex max-w-[920px] flex-col items-center px-6 pb-24 pt-10 text-center md:px-12">
        <div className="text-5xl">🌅</div>
        <h2 className="mt-4 text-[34px] font-black leading-tight tracking-tight md:text-[48px]">
          Your greatest year starts
          <br className="hidden sm:block" /> with a single page.
        </h2>
        <p className="mt-3 max-w-md text-muted">Write it today, while {YEAR} is still a blank page full of possibility.</p>
        <div className="mt-8">
          <SignInButton />
        </div>
      </section>

      <footer className="px-6 pb-8 text-center text-xs text-faint">Your goals are private to you. 🔒</footer>
    </main>
  );
}
