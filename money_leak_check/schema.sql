-- MONEY LEAK CHECK — DATABASE SCHEMA (Supabase / Postgres)
-- =========================================================
-- Rule number one: every row belongs to exactly one business, and
-- row level security makes sure Owner A can never see Owner B.
--
-- Roles inside a business:
--   owner  — sees and changes everything for that business
--   worker — sees only jobs assigned to them, and taps the crew buttons
--
-- Money is stored in cents (bigint) so totals never drift.
-- Run this once in the Supabase SQL editor, or as a migration.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------ businesses

create table public.businesses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  tax_set_aside_rate numeric(5,4) check (tax_set_aside_rate between 0 and 1),
  target_margin      numeric(5,4) not null default 0.40 check (target_margin >= 0 and target_margin < 1),
  created_at  timestamptz not null default now()
);

create table public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null check (role in ('owner', 'worker')),
  display_name text,
  hourly_cost_cents bigint check (hourly_cost_cents >= 0),
  created_at  timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index on public.business_members (user_id);

-- Helper checks. SECURITY DEFINER so policies can read business_members
-- without recursing into its own policies.
create or replace function public.is_member(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from business_members
                 where business_id = b and user_id = auth.uid());
$$;

create or replace function public.is_owner(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from business_members
                 where business_id = b and user_id = auth.uid() and role = 'owner');
$$;

-- Creating a business makes the creator its owner, in one step.
create or replace function public.create_business(business_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'must be logged in';
  end if;
  insert into businesses (name) values (business_name) returning id into new_id;
  insert into business_members (business_id, user_id, role) values (new_id, auth.uid(), 'owner');
  return new_id;
end;
$$;

-- ------------------------------------------------------------ money

-- Money in and money out, one row per entry. Daily / monthly / yearly
-- totals come from grouping by entry_date.
create table public.money_entries (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  entry_date  date not null,
  direction   text not null check (direction in ('in', 'out')),
  category    text not null default 'other',   -- e.g. sales, parts, labor, rent
  amount_cents bigint not null check (amount_cents >= 0),
  note        text,
  receipt_path text,                            -- Supabase Storage path
  created_at  timestamptz not null default now()
);
create index on public.money_entries (business_id, entry_date);

create table public.invoices (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer    text not null,
  amount_cents bigint not null check (amount_cents >= 0),
  issued_on   date not null default current_date,
  due_on      date,
  paid        boolean not null default false,
  paid_on     date,
  job_id      uuid,                              -- linked below once jobs exists
  created_at  timestamptz not null default now()
);
create index on public.invoices (business_id, paid);

-- Failed cards, missing credits, supplier mistakes: money to chase.
create table public.money_to_chase (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null,
  kind        text not null check (kind in ('failed_card', 'missing_credit', 'supplier_mistake')),
  amount_cents bigint not null check (amount_cents >= 0),
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.bills (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null,
  monthly_amount_cents bigint not null check (monthly_amount_cents >= 0),
  used        boolean not null default true,
  duplicate   boolean not null default false,
  renews_on   date,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ stock

create table public.inventory_items (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null,
  quantity    numeric not null default 0 check (quantity >= 0),
  unit_cost_cents bigint not null default 0 check (unit_cost_cents >= 0),
  sell_price_cents bigint check (sell_price_cents >= 0),
  last_sold_on date,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ jobs

create table public.jobs (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null,
  customer    text,
  job_type    text,                              -- used to build normal ranges from past jobs
  assigned_to uuid references auth.users(id) on delete set null,
  scheduled_on date,
  expected_low_hours  numeric check (expected_low_hours >= 0),
  expected_high_hours numeric check (expected_high_hours >= 0),
  parts_cost_cents bigint not null default 0 check (parts_cost_cents >= 0),
  invoice_cents    bigint check (invoice_cents >= 0),
  reason_for_gap text,                           -- ask why before blaming anyone
  callback    boolean not null default false,
  status      text not null default 'scheduled'
              check (status in ('scheduled', 'on_my_way', 'arrived', 'finding_the_problem',
                                'waiting_on_part', 'working', 'done')),
  created_at  timestamptz not null default now(),
  check (expected_low_hours is null or expected_high_hours is null
         or expected_low_hours <= expected_high_hours)
);
create index on public.jobs (business_id, scheduled_on);
create index on public.jobs (assigned_to);

alter table public.invoices
  add constraint invoices_job_fk foreign key (job_id) references public.jobs(id) on delete set null;

-- Every crew button tap is one row. Time per piece = gap to the next tap.
-- No GPS columns on purpose (version one).
create table public.job_events (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  job_id      uuid references public.jobs(id) on delete cascade,  -- null for "Start My Day"
  user_id     uuid not null references auth.users(id) on delete cascade,
  button      text not null check (button in ('start_my_day', 'on_my_way', 'arrived',
                'finding_the_problem', 'waiting_on_part', 'working', 'done')),
  tapped_at   timestamptz not null default now(),
  note        text
);
create index on public.job_events (job_id, tapped_at);

-- Quotes not followed up, extra work not billed, renewals, etc.
create table public.owner_warnings (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind        text not null check (kind in (
                'quote_not_followed_up', 'extra_work_not_billed', 'deposit_missed',
                'callback', 'missing_truck_part', 'second_trip', 'drive_time',
                'overtime_creep', 'discount_without_profit', 'no_show', 'renewal',
                'truck_maintenance', 'supplier_credit', 'repeat_loser')),
  detail      text,
  dollars_cents bigint not null default 0,
  due_on      date,
  dismissed   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ contracts

-- Private to the business's owners. Easy delete: deleting the row and the
-- storage file removes it. ai_reader records any outside AI used, so it
-- can be disclosed to the owner.
create table public.contracts (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title       text not null,
  file_paths  text[] not null default '{}',     -- Supabase Storage paths
  expected_pages int check (expected_pages > 0),
  pages_text  text[] not null default '{}',     -- one string per page
  check_result jsonb,                           -- output of contract_check()
  ai_reader   text,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ security

alter table public.businesses       enable row level security;
alter table public.business_members enable row level security;
alter table public.money_entries    enable row level security;
alter table public.invoices         enable row level security;
alter table public.money_to_chase   enable row level security;
alter table public.bills            enable row level security;
alter table public.inventory_items  enable row level security;
alter table public.jobs             enable row level security;
alter table public.job_events       enable row level security;
alter table public.owner_warnings   enable row level security;
alter table public.contracts        enable row level security;

-- Businesses: members can see their own; owners can rename.
-- New businesses are made only through create_business().
create policy "members read business" on public.businesses
  for select using (public.is_member(id));
create policy "owners update business" on public.businesses
  for update using (public.is_owner(id)) with check (public.is_owner(id));
create policy "owners delete business" on public.businesses
  for delete using (public.is_owner(id));

-- Members: you see the people in your business; only owners add/remove.
create policy "members read members" on public.business_members
  for select using (public.is_member(business_id));
create policy "owners manage members" on public.business_members
  for all using (public.is_owner(business_id)) with check (public.is_owner(business_id));

-- Owner-only tables: all money, stock, bills, warnings, contracts.
do $$
declare t text;
begin
  foreach t in array array['money_entries', 'invoices', 'money_to_chase', 'bills',
                           'inventory_items', 'owner_warnings', 'contracts']
  loop
    execute format(
      'create policy "owners only" on public.%I for all
         using (public.is_owner(business_id)) with check (public.is_owner(business_id))', t);
  end loop;
end $$;

-- Jobs: owners do everything; a worker sees only jobs assigned to them.
create policy "owners manage jobs" on public.jobs
  for all using (public.is_owner(business_id)) with check (public.is_owner(business_id));
create policy "workers read own jobs" on public.jobs
  for select using (assigned_to = auth.uid() and public.is_member(business_id));

-- Workers can't edit job money fields directly; their button taps move
-- the job's status through this function instead.
create or replace function public.tap_button(p_business uuid, p_job uuid, p_button text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_business) then
    raise exception 'not a member of this business';
  end if;
  if p_job is not null and not exists (
       select 1 from jobs where id = p_job and business_id = p_business
         and (assigned_to = auth.uid() or is_owner(p_business))) then
    raise exception 'job not found or not assigned to you';
  end if;
  insert into job_events (business_id, job_id, user_id, button, note)
  values (p_business, p_job, auth.uid(), p_button, p_note);
  if p_job is not null and p_button <> 'start_my_day' then
    update jobs set status = p_button where id = p_job;
  end if;
end;
$$;

-- Job events: owners see all for their business; workers see their own.
-- Inserts go through tap_button().
create policy "owners read events" on public.job_events
  for select using (public.is_owner(business_id));
create policy "workers read own events" on public.job_events
  for select using (user_id = auth.uid() and public.is_member(business_id));

-- Only logged-in users may call the functions.
revoke execute on function public.create_business(text) from public, anon;
revoke execute on function public.tap_button(uuid, uuid, text, text) from public, anon;
grant execute on function public.create_business(text) to authenticated;
grant execute on function public.tap_button(uuid, uuid, text, text) to authenticated;

-- ------------------------------------------------------------ handy views

-- Money kept per month (security_invoker so the owner-only policy applies).
create view public.money_by_month with (security_invoker = true) as
select business_id,
       date_trunc('month', entry_date)::date as month,
       sum(amount_cents) filter (where direction = 'in')  as money_in_cents,
       sum(amount_cents) filter (where direction = 'out') as money_out_cents,
       coalesce(sum(amount_cents) filter (where direction = 'in'), 0)
         - coalesce(sum(amount_cents) filter (where direction = 'out'), 0) as kept_cents
from public.money_entries
group by business_id, date_trunc('month', entry_date);

-- Unpaid money per business.
create view public.unpaid_totals with (security_invoker = true) as
select business_id,
       count(*) as open_invoices,
       sum(amount_cents) as unpaid_cents,
       max(current_date - coalesce(due_on, issued_on)) as oldest_days_late
from public.invoices
where not paid
group by business_id;
