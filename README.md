# 2027

A calm, Notion-style goal system for one person and one year. You sharpen vague wishes into measurable goals, break each goal into milestones, check in three times a week and tick off small daily rituals. The Progress page then shows you how you're really doing.

**Stack:** Next.js 15 (App Router, TypeScript) · Supabase (Postgres + email magic-link auth) · Tailwind CSS · Recharts

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project**. Pick any name and region, and set a database password.
2. When it's ready, open **SQL Editor → New query**. Paste the whole of `supabase/migrations/0001_init.sql` and click **Run**, then do the same with `0002_harden_rls.sql`.
   This creates every table, the Row Level Security rules (each user sees only their own rows), the triggers (10-goal cap, one active milestone per goal, metric syncing) and the chart functions.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable** key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

## 2. Set up email sign-in

Users sign in with a one-time link emailed to them; the first sign-in creates the account. Email sign-in is on by default in Supabase.

1. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for now, then change it to your Vercel URL once deployed
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`
2. Supabase's built-in email only sends to members of your Supabase team and a few emails per hour. Before launch, add your own SMTP provider (for example Resend) under **Authentication → Emails → SMTP Settings**.

## 3. Run it locally

```bash
# Node 18.18+ (Node 20+ recommended)
npm install
# open .env.local and paste the two values from step 1
npm run dev
```

Open <http://localhost:3000> and enter your email to get a sign-in link. Open the link in the same browser.

Other commands: `npm run build`, `npm run typecheck` and `npm test` (unit tests for the clarity scoring).

## 4. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel, go to **Add New → Project** and import the repo.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Deploy. Then add the Vercel URL to:
   - Supabase **Site URL** and **Redirect URLs** (`https://your-app.vercel.app/auth/callback`)

**Install on your phone:** open the site, then use *Share → Add to Home Screen* (iOS) or *Install app* (Android).

---

## How it works

| Piece | Where |
|---|---|
| Database schema, RLS, triggers, chart RPCs | `supabase/migrations/0001_init.sql`, `0002_harden_rls.sql` |
| Auth: email magic link, session refresh and route guarding | `middleware.ts`, `lib/supabase/*`, `app/auth/callback` |
| Goal saving (Zod validation + clarity score computed on the server) | `app/actions.ts` |
| Clarity scoring + vague-word detection (pure, unit-tested) | `lib/clarity.ts` |
| "Sharpen your goal" guided flow (19 steps) | `components/goal-wizard/sharpen-flow.tsx` |
| Client data store with optimistic updates and undo | `lib/store.tsx` |
| Pages | `app/(app)/today`, `goals`, `progress`, `review`, `app/onboarding` |
| Design tokens (Notion-like light/dark palette) | `app/globals.css`, `tailwind.config.ts`, `lib/constants.ts` |

**Renaming the app:** change `APP_NAME` in `lib/constants.ts`, plus `name` and `short_name` in `public/manifest.webmanifest`.

**Tuning:** `STREAK_THRESHOLD` (0.7), `MAX_GOALS`, `MIN_MILESTONES` / `MAX_MILESTONES` and `CLARITY_GOOD` all live in `lib/constants.ts`.

### The weekly rhythm
- **Monday:** start-of-week check ("Committed to this milestone this week?")
- **Wednesday/Thursday:** mid-week check ("On track?")
- **Saturday/Sunday:** end-of-week check ("Made the progress you planned?"), plus your current metric value for numeric goals and an optional reflection

A missed check can still be filled in later the same week. Any check marked ✗ asks for a short reason, which feeds the "What gets in the way" chart.

### Before 1 January 2027
You can set everything up now. Today shows a countdown, and logging switches on automatically on 1 Jan. To try logging earlier, turn on **Settings → General → Practice week**.

---

## Assumptions & choices

- **One check-in per goal per slot.** Checks are unique per *goal + week + check type*, and each one records the milestone that was active at the time. That way, finishing a milestone mid-week doesn't make you answer the same check twice.
- **Daily streak and heatmap are based on daily rituals.** A day counts towards the streak when at least 70% of that day's rituals are done. Days with no rituals scheduled don't break the streak. Milestone checks have their own weekly-consistency chart.
- **Removing a ritual archives it** instead of deleting it, so past days keep their real totals.
- **Goals are saved as drafts** while you go through the Sharpen flow, so you can leave and resume later. Drafts don't count toward the 10-goal cap and don't appear on Today.
- **Theme and goal-view choice are per device** (saved in the browser). Everything else is in Supabase.
- **Lean dependencies.** shadcn/ui and Framer Motion were left out: the Notion-style components are hand-built and the animations are CSS (with `prefers-reduced-motion` respected). No analytics and no AI APIs. The clarity checker is rule-based.
- **Deleting your account** uses a `security definer` function (`delete_my_account`) that removes your auth user, and everything else is deleted with it. No service-role key is needed in the app.
- **Currency formatting** uses the Indian style (₹1,50,000). You can change it in `formatNum` in `lib/store.tsx`.
