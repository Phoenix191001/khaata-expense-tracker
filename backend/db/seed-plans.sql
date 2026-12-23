-- Demo budgets and reminders for the shared (signed-out) ledger.
insert into public.budgets (user_id, category, amount) values
  (null, 'Food', 8000), (null, 'Travel', 4000), (null, 'Bills', 15000), (null, 'Other', 3000)
on conflict (user_id, category) do nothing;

insert into public.recurring (user_id, title, amount, category, type, next_date, day_of_month)
select null, v.title, v.amount, v.category, v.type, v.next_date::date, extract(day from v.next_date::date)
from (values
  ('Hostel rent', 12000, 'Bills', 'Expense', '2027-01-02'),
  ('Internet bill', 2200, 'Bills', 'Expense', '2026-12-20'),
  ('Monthly allowance', 35000, 'Other', 'Income', '2027-01-01'),
  ('Bus pass', 2500, 'Travel', 'Expense', '2026-12-28')
) as v(title, amount, category, type, next_date)
where not exists (select 1 from public.recurring where user_id is null);
