-- =====================================================================
-- Nothing-to-Something -- database schema
-- Run this in the Supabase SQL editor (SQL Editor -> New query -> Run).
-- Safe to re-run: uses "if not exists" / "or replace" where possible.
-- =====================================================================

-- ---- profiles ----  (one row per user; the questionnaire answers)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  interests   text,
  platform    text,
  on_camera   text,            -- 'face' | 'faceless'
  goal        text,
  sells       text,
  tone        text,            -- added: kills generic voice
  voice_sample text,           -- added: user's own past caption to match their voice
  follower_count    integer default 0,  -- added: "distance to getting paid" dashboard
  subscriber_count  integer default 0,  -- added: YouTube thresholds use subscribers
  plan        text default 'free',   -- 'free' | 'pro' (Stripe webhook updates this)
  created_at  timestamptz default now()
);

-- If the table already existed from the original spec, add the new columns:
alter table profiles add column if not exists tone text;
alter table profiles add column if not exists voice_sample text;
alter table profiles add column if not exists follower_count integer default 0;
alter table profiles add column if not exists subscriber_count integer default 0;
alter table profiles add column if not exists plan text default 'free';

-- ---- scripts ----  (every generated script, owned by the user)
create table if not exists scripts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users on delete cascade,
  topic       text,
  format      text,
  platform    text,
  hook        text,
  hooks       text[],          -- added: 3-5 alternative hooks to test
  body        text,
  comment_trigger text,
  lead_cta    text,            -- added: comment/DM lead-capture line
  title       text,
  hashtags    text[],
  notes       text,
  created_at  timestamptz default now()
);
create index if not exists scripts_user_idx on scripts (user_id, created_at desc);

-- If the scripts table already existed, add the new columns:
alter table scripts add column if not exists hooks text[];
alter table scripts add column if not exists lead_cta text;

-- ---- topics ----  (Part 2: Hot Topics board; filled by the cron job)
create table if not exists topics (
  id          uuid primary key default gen_random_uuid(),
  title       text,
  category    text,
  source      text,
  first_seen  timestamptz default now(),
  heat_score  numeric default 0
);

-- ---- daily_progress ----  (Part 2: Today page checklist + streak)
create table if not exists daily_progress (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users on delete cascade,
  day         date default current_date,
  posted      boolean default false,
  replied_comments boolean default false,
  left_comments boolean default false,
  created_at  timestamptz default now(),
  unique (user_id, day)
);
create index if not exists daily_user_idx on daily_progress (user_id, day desc);

-- ===================== Row Level Security =====================
-- Each user can only read/write THEIR OWN rows. topics is public-read.
alter table profiles enable row level security;
alter table scripts enable row level security;
alter table daily_progress enable row level security;
alter table topics enable row level security;

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own scripts" on scripts;
create policy "own scripts" on scripts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own progress" on daily_progress;
create policy "own progress" on daily_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "topics readable" on topics;
create policy "topics readable" on topics for select using (true);
-- (writes to topics happen server-side via the service role in the cron job,
--  which bypasses RLS -- so no insert policy is needed for normal users.)

-- ---- auto-create a profile row when a user signs up ----
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
