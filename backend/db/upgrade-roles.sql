-- Admin role. Run after upgrade-accounts.sql.
-- Everyone who signs up is a normal user. Admins can promote other users in the app.
alter table public.users
  add column if not exists role text not null default 'user' check (role in ('user', 'admin'));

-- The first admin: sign up in the app, then run this with your own username.
--   update public.users set role = 'admin' where username = 'YOUR-USERNAME';
