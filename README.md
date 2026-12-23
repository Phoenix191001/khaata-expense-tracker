# Khaata — Personal Expense Tracker

Full-stack CRUD app: **React (Vite)** frontend, **Node.js + Express** REST API, **Supabase (PostgreSQL)** database, hosted on **Vercel**.

The browser talks only to the API. Only the API talks to the database.

**Live app:** https://khaata-web-two.vercel.app  
**Live API:** https://khaata-api.vercel.app/api/expenses

## Features

- List, add, edit (pre-filled dialog) and delete (with confirmation)
- Summary cards: total income, total expense and balance
- Filter by category, type and month; search by title; sort by date or amount
- Spending by category and month-by-month chart, CSV download
- Validation in the browser and again on the server
- Optional accounts: each signed-in user sees only their own records (without signing in you use a shared demo)
- Monthly budgets per category, recurring payment reminders, date-range filter and monthly reports
- Loading and error states, light and dark mode
- Layout chosen automatically for phones, tablets and computers, with a button for mobile or desktop view
- Can be installed on a phone or computer (web app manifest)

## Run it locally

Needs Node.js 20 or newer and a free Supabase project.

1. In the Supabase SQL editor run `backend/db/schema.sql`, then `backend/db/seed.sql` (demo data).
   If you use a publishable key, also run `backend/db/api-access.sql`.
   Then run `backend/db/upgrade-accounts.sql` and, for demo budgets and reminders, `backend/db/seed-plans.sql`.
2. Backend:

   ```bash
   cd backend
   npm install
   cp .env.example .env   # then fill in your values
   npm run dev            # http://localhost:4000
   ```
3. Frontend, in a second terminal:

   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev            # http://localhost:5173
   ```

## API

| Method | Endpoint | Success | Errors |
| --- | --- | --- | --- |
| GET | `/api/expenses` (optional `category`, `type`, `search`, `from`, `to`) | 200 | 400, 500 |
| GET | `/api/expenses/:id` | 200 | 400, 404, 500 |
| POST | `/api/expenses` | 201 | 400, 500 |
| PUT / PATCH | `/api/expenses/:id` | 200 | 400, 404, 500 |
| DELETE | `/api/expenses/:id` | 200 | 400, 404, 500 |
| POST | `/api/auth/register`, `/api/auth/login` | 201, 200 | 400, 401, 409, 429 |
| GET | `/api/auth/me` | 200 | 401 |
| GET / PUT / DELETE | `/api/budgets`, `/api/budgets/:category` | 200 | 400, 404 |
| GET / POST / DELETE | `/api/recurring`, `/api/recurring/:id` | 200, 201 | 400, 404 |
| POST | `/api/recurring/:id/record`, `/skip` | 201, 200 | 400, 404, 409 |

A non-numeric id returns 400. Send `Authorization: Bearer <token>` to work with your own records.

Body for POST and PUT:

```json
{ "title": "Bus pass", "amount": 2500, "category": "Travel", "date": "2026-12-04", "type": "Expense" }
```

`category` is Food, Travel, Bills or Other. `type` is Income or Expense. Errors look like `{ "message": "Expense not found" }`.

## Tests

```bash
cd backend && npm test                                   # API tests
cd frontend && npm test                                  # helper tests
cd backend && node scripts/smoke.mjs http://localhost:4000   # against a running API
```

## Security notes

- Secrets live in `.env` (ignored by Git) and in the hosting dashboard.
- Row Level Security blocks direct database access without the backend's secret.
- Passwords are stored as salted scrypt hashes; sign-in attempts are rate limited.
- Without signing in, the data is a public demo that anyone can edit.
