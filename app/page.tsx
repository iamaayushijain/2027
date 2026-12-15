import Link from "next/link";
import { SignInButton } from "@/components/sign-in-button";
import { BigCountdown, JournalDemo, QuestionStrip, RitualsDemo, RotatingDream, VisionDemo, WheelDemo } from "@/components/landing";
import { APP_NAME, YEAR } from "@/lib/constants";

/* Three folds: a playable tour of the whole app, the five questions, and the countdown. */

const MARQUEE = [
  "✈️ see Tokyo",
  "🏃 run a half marathon",
  "💰 save ₹1 lakh",
  "🎸 learn the guitar",
  "📞 call mum every Sunday",
  "🧘 meditate three times a week",
  "🎨 finish the painting",
  "🌱 grow my own herbs",
  "💼 land the internship",
  "📚 read 24 books",
  "💞 plan date nights",
  "🏡 make home feel calm",
];

const EXTRAS = [
  { text: "📄 Download it all as one PDF", tone: "bg-peach" },
  { text: "🧭 Learning mode explains every screen", tone: "bg-sky" },
  { text: "🗓️ A wheel for every month of the year", tone: "bg-mint" },
  { text: "🔒 Private to you, always", tone: "bg-lilac" },
];

export default function Landing() {
  return (
    <main className="overflow-x-hidden">
      {/* Fold 1: the whole app, playable */}
      <section className="mx-auto flex min-h-screen max-w-[1320px] flex-col px-4 pb-6 pt-5 md:px-8">
        <div className="pt-10 md:pt-16">
          <h1 className="text-[40px] font-black leading-[1.05] tracking-tight md:text-[60px]">
            Make <span className="text-accent">{YEAR}</span> the year you
            <br />
            <RotatingDream />
          </h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">
            Decide what you want, score your life every week, pin your dreams to a vision board, keep your daily rituals and journal every night. Everything you need to make {YEAR} great, in one cosy place. Try it all below 
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <SignInButton />
            <p className="text-xs font-semibold text-faint">Sign in with Google · set up in about ten minutes</p>
          </div>
        </div>

        <div className="mt-5 grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1.35fr_1fr_1fr]">
          <WheelDemo />
          <VisionDemo />
          <RitualsDemo />
          <JournalDemo />
        </div>

        <div className="relative mt-5 overflow-hidden rounded-full bg-card/70 py-2.5 shadow-soft" aria-hidden>
          <div className="flex w-max animate-marquee gap-8 whitespace-nowrap text-sm font-bold text-muted motion-reduce:animate-none">
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Fold 2: the five questions */}
      <section className="mx-auto flex min-h-[80vh] max-w-[1320px] flex-col justify-center px-6 py-20 md:px-8">
        <p className="text-xs font-extrabold uppercase tracking-wider text-accent">It starts with five honest questions</p>
        <h2 className="mt-2 max-w-3xl text-[32px] font-black leading-tight tracking-tight md:text-[46px]">Find out what you actually want, before you plan a single thing.</h2>
        <div className="mt-10">
          <QuestionStrip />
        </div>
        {/* <div className="mt-8 flex flex-wrap gap-2">
          {EXTRAS.map((x) => (
            <span key={x.text} className={`rounded-full px-4 py-2 text-sm font-bold ${x.tone}`}>
              {x.text}
            </span>
          ))}
        </div> */}
      </section>

      {/* Fold 3: countdown and sign in */}
      <section className="mx-auto flex min-h-[80vh] max-w-[1000px] flex-col items-center justify-center px-6 py-20 text-center">
        <BigCountdown />
        <h2 className="mt-6 text-[34px] font-black leading-tight tracking-tight md:text-[52px]">
          Make {YEAR} great. <span className="font-hand text-[1.15em] text-accent">Start tonight.</span>
        </h2>
        <p className="mt-3 max-w-lg text-lg text-muted">Five questions, nine goals, one vision board and a handful of daily rituals. Your best year is closer than it looks.</p>
        <div className="mt-8">
          <SignInButton />
        </div>
      </section>

      <footer className="px-6 pb-8 text-center text-xs text-faint">
        <p>{APP_NAME} · Your goals are private to you. 🔒</p>
        <p className="mt-2 space-x-4">
          <Link href="/privacy" className="hover:text-muted hover:underline">
            Privacy policy
          </Link>
          <Link href="/terms" className="hover:text-muted hover:underline">
            Terms of service
          </Link>
        </p>
      </footer>
    </main>
  );
}
