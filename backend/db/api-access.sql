-- Only needed when the backend uses a PUBLISHABLE key instead of a secret key.
-- The backend sends a long random value in the "x-api-secret" header; the database
-- stores only its SHA-256 hash and allows access only when the two match.

create schema if not exists private;
create table if not exists private.api_secret (hash text primary key);

create or replace function private.is_backend()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.api_secret
    where hash = encode(sha256(convert_to(
      coalesce(current_setting('request.headers', true)::json ->> 'x-api-secret', ''), 'UTF8')), 'hex')
  );
$$;

revoke all on function private.is_backend() from public;
grant usage on schema private to anon;
grant execute on function private.is_backend() to anon;

drop policy if exists backend_only on public.expenses;
create policy backend_only on public.expenses
  for all to anon using (private.is_backend()) with check (private.is_backend());

-- Then store the hash of your own secret (do not commit the real value):
--   insert into private.api_secret values (encode(sha256(convert_to('YOUR-LONG-RANDOM-SECRET','UTF8')),'hex'));
