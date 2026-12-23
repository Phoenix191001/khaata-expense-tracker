-- Accounts, monthly budgets and recurring reminders.
-- Run after schema.sql (and after api-access.sql if you use a publishable key).
-- user_id NULL means the shared demo data that anyone can see without signing in.

create table if not exists public.users (
  id            bigint generated always as identity primary key,
  username      text        not null unique check (username ~ '^[a-z0-9_.-]{3,30}$'),
  password_hash text        not null,
  created_at    timestamptz not null default now()
);

alter table public.expenses
  add column if not exists user_id bigint references public.users(id) on delete cascade;
create index if not exists expenses_user_idx on public.expenses (user_id, date desc, id desc);

create table if not exists public.budgets (
  id       bigint generated always as identity primary key,
  user_id  bigint references public.users(id) on delete cascade,
  category text          not null check (category in ('Food', 'Travel', 'Bills', 'Other')),
  amount   numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  unique nulls not distinct (user_id, category)
);

create table if not exists public.recurring (
  id           bigint generated always as identity primary key,
  user_id      bigint references public.users(id) on delete cascade,
  title        text          not null check (char_length(btrim(title)) between 1 and 100),
  amount       numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  category     text          not null check (category in ('Food', 'Travel', 'Bills', 'Other')),
  type         text          not null check (type in ('Income', 'Expense')),
  next_date    date          not null,
  day_of_month smallint      not null check (day_of_month between 1 and 31),
  created_at   timestamptz   not null default now()
);
create index if not exists recurring_user_idx on public.recurring (user_id, next_date);

alter table public.users enable row level security;
alter table public.budgets enable row level security;
alter table public.recurring enable row level security;

do $$
declare t text;
begin
  if to_regprocedure('private.is_backend()') is null then return; end if;
  foreach t in array array['users', 'budgets', 'recurring'] loop
    execute format('drop policy if exists backend_only on public.%I', t);
    execute format('create policy backend_only on public.%I for all to anon using (private.is_backend()) with check (private.is_backend())', t);
  end loop;
end $$;
