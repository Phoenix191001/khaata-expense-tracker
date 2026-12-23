-- Khaata: database schema for Supabase (PostgreSQL). Run once in the SQL editor.

create table if not exists public.expenses (
  id          bigint generated always as identity primary key,
  title       text          not null check (char_length(btrim(title)) between 1 and 100),
  amount      numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  category    text          not null check (category in ('Food', 'Travel', 'Bills', 'Other')),
  date        date          not null check (date between date '2000-01-01' and date '2100-12-31'),
  type        text          not null check (type in ('Income', 'Expense')),
  created_at  timestamptz   not null default now(),
  updated_at  timestamptz   not null default now()
);

create index if not exists expenses_date_idx on public.expenses (date desc, id desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists expenses_updated_at on public.expenses;
create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();

-- Row Level Security: with no policy, a publishable (anon) key can do nothing.
-- A secret key bypasses RLS, so a backend that uses one needs nothing more.
alter table public.expenses enable row level security;
