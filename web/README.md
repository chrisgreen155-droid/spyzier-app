# Nothing → Something (web app)

AI content coach that helps creators grow from zero: voice-matched **scripts**, a daily
**game plan** with a streak, and (Part 2) a **Hot Topics** board and **Battle/Remix** engine.

Stack: **Next.js 14** (App Router) · **Supabase** (auth + Postgres + RLS) · **Anthropic Claude** · **Tailwind** · deploy on **Vercel**.

> ⚠️ This app lives in the `web/` subfolder of the repo. When you deploy on Vercel, set the
> project's **Root Directory = `web`**. (Long-term, consider moving it to its own repo.)

---

## What's built (v1 — working now)

- Email sign up / sign in (Supabase auth)
- Onboarding questionnaire → `profiles` (interests, platform, face/faceless, goal, sells, **tone**, **voice sample**)
- **Script generator** (`/create` → `POST /api/script`) using Claude, returns Hook / Body / Comment-trigger / Title / Hashtags / Notes, saved to `scripts`
- **Today** page: recommended topic, best time to post, checklist, 🔥 **streak counter** (`daily_progress`)
- **Saved scripts** library with Copy buttons
- **Hot Topics** board (Pro-gated; reads the `topics` table — fill it in Part 2)
- **Pricing** page (Free: 8 scripts/mo · Pro: unlimited + Hot Topics). Free-plan limit is enforced in the API.
- Row-Level Security so every user sees only their own data.

## What's stubbed for Part 2 (clearly marked in code)

- Hot Topics **refresh job** (YouTube Data API + Google Trends → `topics`)
- **Battle/Remix** script button (uses the existing `/api/script` with `format=debate`)
- **Comment reply helper** (new page + `/api/comments` using `COMMENT_MODEL` = Haiku)
- **Seller mode** polish + comment→DM funnel builder
- **Stripe** Checkout + webhook → `profiles.plan`

---

## Setup (≈20 minutes)

### 1. Install
```bash
cd web
npm install
```

### 2. Create a Supabase project
- supabase.com → New project.
- Open **SQL Editor** → paste all of [`supabase/schema.sql`](./supabase/schema.sql) → **Run**.
  (Creates the tables, RLS policies, and the trigger that makes a profile row on signup.)
- **Project Settings → API**: copy the **Project URL** and the **anon public** key.
- **Authentication → Providers → Email**: for fast testing, turn **"Confirm email" OFF**
  (so you can sign up and log in immediately). Turn it back on before real users.

### 3. Environment variables
Copy `.env.example` → `.env.local` and fill in:
```
NEXT_PUBLIC_SUPABASE_URL=...        # from Supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=...   # from Supabase
ANTHROPIC_API_KEY=...               # platform.claude.com — SERVER ONLY, never NEXT_PUBLIC
```

### 4. Run it
```bash
npm run dev      # http://localhost:3000
```
Sign up → finish the questionnaire → generate a script.

---

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Vercel → **Add New Project** → import the repo.
3. **Set Root Directory = `web`.**
4. Add the 3 environment variables from step 3.
5. **Deploy.** Vercel gives you a URL.
6. In Supabase → **Authentication → URL Configuration** → set **Site URL** to your Vercel URL
   (and add it to Redirect URLs). This makes email links / sessions work in production.

---

## Models & cost

Set in [`src/lib/config.ts`](./src/lib/config.ts) (override via env):

| Use | Model | Price (per 1M tokens) |
|---|---|---|
| Scripts | `claude-sonnet-5-5` | $2 in / $10 out |
| Comment replies / bulk (Part 2) | `claude-haiku-5-5` | $0.10 in / $0.50 out |
| Max quality (optional) | `claude-opus-5-5` | $4 in / $20 out |

A 30-second script is ~1–2k tokens total → **roughly $0.01–0.03 each** on Sonnet. Your original
spec named `claude-sonnet-4-5` (now retired); `claude-sonnet-5-5` is the current equivalent.
**Verify current model IDs/prices at platform.claude.com before launch** — they change.

---

## Project map

```
web/
  supabase/schema.sql         # tables + RLS + signup trigger  (run this first)
  src/lib/config.ts           # models, plan limits, platforms, best-times  <- tune here
  src/lib/anthropic.ts        # THE system prompt (the product's moat)      <- tune here
  src/lib/supabase/           # browser + server + middleware clients
  src/app/api/script/route.ts # generate + save + enforce plan limit
  src/app/onboarding/         # questionnaire
  src/app/(app)/today/        # daily game plan + streak
  src/app/(app)/create/       # script generator
  src/app/(app)/scripts/      # saved library
  src/app/(app)/topics/       # Hot Topics board (Pro)
  src/app/pricing/            # plans
```

## Guardrails (built in — keep them)
No invented quotes from real people · politics uses verified facts + both sides · no false
product claims + disclose paid promos · no bots/auto-posting (user copies & posts) · every script
ends with "Double-check every fact before you post."
