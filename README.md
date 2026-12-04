# 2027

A calm, Notion-style goal system for one person and one year. You sharpen vague wishes into measurable goals, break each goal into milestones, check in three times a week and tick off small daily rituals. The Progress page then shows you how you're really doing.

**Stack:** Next.js 15 (App Router, TypeScript) · Supabase (Postgres + Google auth) · Tailwind CSS · Recharts

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project**. Pick any name and region, and set a database password.
2. When it's ready, open **SQL Editor → New query**. Paste the whole of `supabase/migrations/0001_init.sql` and click **Run**, then do the same with `0002_harden_rls.sql` and `0003_learning_mode.sql`.
   This creates every table, the Row Level Security rules (each user sees only their own rows), the triggers (10-goal cap, one active milestone per goal, metric syncing) and the chart functions.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable** key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

## 2. Turn on Google sign-in

**In Google Cloud Console** (<https://console.cloud.google.com>):

1. Create a project, or pick an existing one.
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name and your email, and save. While the app is in *Testing*, add your own Google account under *Test users*.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - **Authorised JavaScript origins**: `http://localhost:3000` and later your Vercel URL (for example `https://your-app.vercel.app`)
   - **Authorised redirect URIs**: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client secret**.

**In Supabase:**

1. **Authentication → Sign In / Providers → Google** → enable it and paste the Client ID and Client secret.
2. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for now, then change it to your Vercel URL once deployed
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`

## 3. Run it locally

```bash
# Node 18.18+ (Node 20+ recommended)
npm install
# open .env.local and paste the two values from step 1
npm run dev
```

Open <http://localhost:3000> and click **Continue with Google**.

Other commands: `npm run build`, `npm run typecheck` and `npm test` (unit tests for the clarity scoring).

## 4. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel, go to **Add New → Project** and import the repo.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Deploy. Then add the Vercel URL to:
   - Supabase **Site URL** and **Redirect URLs** (`https://your-app.vercel.app/auth/callback`)
   - Google **Authorised JavaScript origins**

**Install on your phone:** open the site, then use *Share → Add to Home Screen* (iOS) or *Install app* (Android).

---

## How it works

| Piece | Where |
|---|---|
| Database schema, RLS, triggers, chart RPCs | `supabase/migrations/0001_init.sql`, `0002_harden_rls.sql`, `0003_learning_mode.sql` |
| Auth: Google only, session refresh and route guarding | `middleware.ts`, `lib/supabase/*`, `app/auth/callback` |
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
