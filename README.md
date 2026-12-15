# 2027

A calm, cosy life plan for one person and one year. Write down what you want from 2027, set a goal for each part of your wheel of life and score it every week, collect a vision board, keep daily rituals and reflections — and download it all as one PDF.

**Stack:** Next.js 15 (App Router, TypeScript) · Supabase (Postgres, Storage, Google auth) · Tailwind CSS

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project**. Pick any name and region, and set a database password.
2. When it's ready, open **SQL Editor → New query**. Paste the whole of `supabase/migrations/0001_init.sql` and click **Run**, then do the same with `0002_harden_rls.sql`, `0003_learning_mode.sql`, `0004_two_week_milestones.sql`, `0005_pictures_and_vision_board.sql`, `0006_vision_categories.sql`, `0007_life_plan.sql`, `0008_new_questions.sql`, `0009_wheel_baseline.sql`, `0010_letter_to_self.sql` and `0011_device_only_pictures.sql`, in that order.
   This creates every table, the private picture storage, and the Row Level Security rules (each user sees only their own rows).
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

Other commands: `npm run build`, `npm run typecheck` and `npm test` (unit tests for the wheel-of-life logic).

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
| Database schema, RLS, storage | `supabase/migrations/*.sql` (0007 adds the life plan) |
| Auth: Google only, session refresh and route guarding | `middleware.ts`, `lib/supabase/*`, `app/auth/callback` |
| Questions, wheel areas, month carry-forward (pure, unit-tested) | `lib/life.ts` |
| Reads and writes for answers, wheel and reflections | `lib/life-data.ts` |
| Vision board categories, collage layout and canvas drawing | `lib/vision.ts` |
| Pictures: shrink, save on the device, show | `lib/pictures.ts` |
| Profile + daily rituals store with optimistic updates | `lib/store.tsx` |
| Pages | `app/(app)/wheel`, `vision`, `rituals`, `dreams`, `app/onboarding`, `app/export` |
| Design tokens (warm pastel light/dark palette) | `app/globals.css`, `tailwind.config.ts` |

**Renaming the app:** change `APP_NAME` in `lib/constants.ts`, plus `name` and `short_name` in `public/manifest.webmanifest`.

### Onboarding
1. **Wheel of life:** score how each area feels today (Body, Mind, Soul, Mission, Money, Growth, Family, Friends, Romance), saved as the "before" picture.
2. **A letter to future me:** what you desperately want by the end of 2027, who you want to become, and why. It lives at the top of **What I want** afterwards.
3. **Daily steps:** the daily rituals that turn the letter into real life. Then on to the wheel, where goals for each area are set.

Every step can be skipped; everything saves as you type and can be filled in later.

### The four sections
- **Wheel of life** (home): one table per month. Score each area out of 10 for weeks 1–4 (days 29–31 count as week 4), plus feedback, the goal and why the goal. A month's goal and why carry forward from the latest earlier month, then from the onboarding goal.
- **Vision board:** 4 pictures each for physical health, emotional health, social life, career, how you look, and "anything goes" (where quotes count too). Once every part has 4, the 1600×2000 poster is split into tiles that cover it completely, with a title card and stickers. Shuffle picks a new seed; Download saves a PNG.
- **Daily rituals:** tick today's rituals, edit them, and write a daily reflection (mood + thoughts). Past reflections are listed below.
- **What I want:** the ten answers, editable, with up to 6 pictures each.

**Download my 2027** (sidebar) opens a print-ready page — life goals, wheel of life, vision board, daily rituals — and the browser's print dialog, where *Save as PDF* makes the file.

**Pictures never leave the device.** They are shrunk to 1600px JPEG and saved in the browser (IndexedDB); the database only stores a reference like `device/<uuid>.jpg`. A picture added on another device shows as "Other device". Pictures uploaded before this change stay in the private `pictures` bucket and are shown through 1-hour signed URLs; migration 0011 stops new uploads there.

---

## Assumptions & choices

- **The earlier goal features were removed** (goals with mini targets, Today, Progress, Weekly review). Their tables stay in the database so nothing is lost, and Settings → Data export still includes them.
- **Removing a ritual archives it** instead of deleting it, so past days keep their real totals.
- **Theme and the vision board shuffle are per device** (saved in the browser). Everything else is in Supabase.
- **Lean dependencies.** Components are hand-built and animations are CSS (with `prefers-reduced-motion` respected). No analytics and no AI APIs.
- **Deleting your account** removes your pictures from storage, then uses a `security definer` function (`delete_my_account`) that removes your auth user; everything else is deleted with it. No service-role key is needed in the app.
