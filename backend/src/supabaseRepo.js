import { createClient } from '@supabase/supabase-js';

const TABLE = 'expenses';
const COLUMNS = 'id, title, amount, category, date, type, created_at, updated_at';
const PAGE = 1000; // Supabase returns at most 1000 rows per request

const ACCOUNT = 'id, username, role, password_hash';
const PLAN = 'id, title, amount, category, type, next_date, day_of_month';

const unwrap = ({ data, error }) => {
  if (error) throw new Error(`Database error: ${error.message}`);
  return data;
};
const toExpense = (row) => row && { ...row, amount: Number(row.amount) };
const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

/** The only file that talks to the database. */
export function createSupabaseRepo({ url, key, apiSecret }) {
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: apiSecret ? { headers: { 'x-api-secret': apiSecret } } : {},
  });

  // Every query is limited to one owner: a user, or the shared demo rows (NULL).
  const own = (query, userId) => (userId ? query.eq('user_id', userId) : query.is('user_id', null));

  return {
    async list(userId, { category, type, search, from, to } = {}) {
      const rows = [];
      for (let start = 0; ; start += PAGE) {
        let query = own(db.from(TABLE).select(COLUMNS), userId);
        if (category) query = query.eq('category', category);
        if (type) query = query.eq('type', type);
        if (search) query = query.ilike('title', `%${escapeLike(search)}%`);
        if (from) query = query.gte('date', from);
        if (to) query = query.lte('date', to);
        const page = unwrap(
          await query
            .order('date', { ascending: false })
            .order('id', { ascending: false })
            .range(start, start + PAGE - 1),
        );
        rows.push(...page);
        if (page.length < PAGE) return rows.map(toExpense);
      }
    },
    async get(userId, id) {
      return toExpense(unwrap(await own(db.from(TABLE).select(COLUMNS).eq('id', id), userId).maybeSingle()));
    },
    async create(userId, data) {
      const row = { ...data, user_id: userId };
      return toExpense(unwrap(await db.from(TABLE).insert(row).select(COLUMNS).single()));
    },
    async update(userId, id, data) {
      return toExpense(
        unwrap(await own(db.from(TABLE).update(data).eq('id', id), userId).select(COLUMNS).maybeSingle()),
      );
    },
    async remove(userId, id) {
      return toExpense(
        unwrap(await own(db.from(TABLE).delete().eq('id', id), userId).select(COLUMNS).maybeSingle()),
      );
    },

    /** Returns null when the username is taken. */
    async createUser(username, password_hash) {
      const { data, error } = await db.from('users').insert({ username, password_hash }).select(ACCOUNT).single();
      if (error?.code === '23505') return null;
      return unwrap({ data, error });
    },
    async findUser(username) {
      return unwrap(await db.from('users').select(ACCOUNT).eq('username', username).maybeSingle());
    },
    async getUser(id) {
      return unwrap(await db.from('users').select(ACCOUNT).eq('id', id).maybeSingle());
    },
    async setPassword(id, password_hash) {
      return unwrap(await db.from('users').update({ password_hash }).eq('id', id).select(ACCOUNT).single());
    },

    /** Every account with its number of entries, oldest first. Never returns password hashes. */
    async listUsers() {
      const users = [];
      for (let start = 0; ; start += PAGE) {
        const query = db.from('users').select('id, username, role, created_at, expenses(count)').order('id');
        const page = unwrap(await query.range(start, start + PAGE - 1));
        users.push(...page.map(({ expenses, ...user }) => ({ ...user, entries: expenses[0]?.count ?? 0 })));
        if (page.length < PAGE) return users;
      }
    },
    async setRole(id, role) {
      return unwrap(await db.from('users').update({ role }).eq('id', id).select('id, username, role').maybeSingle());
    },
    /** The database deletes the account's entries, budgets and reminders with it. */
    async removeUser(id) {
      return unwrap(await db.from('users').delete().eq('id', id).select('id')).length > 0;
    },

    async listBudgets(userId) {
      return unwrap(await own(db.from('budgets').select('category, amount'), userId)).map(toExpense);
    },
    async setBudget(userId, category, amount) {
      const query = db.from('budgets').upsert({ user_id: userId, category, amount }, { onConflict: 'user_id,category' });
      return toExpense(unwrap(await query.select('category, amount').single()));
    },
    async removeBudget(userId, category) {
      return unwrap(await own(db.from('budgets').delete().eq('category', category), userId).select('category')).length > 0;
    },

    async listRecurring(userId) {
      const query = own(db.from('recurring').select(PLAN), userId).order('next_date').order('id');
      return unwrap(await query).map(toExpense);
    },
    async getRecurring(userId, id) {
      return toExpense(unwrap(await own(db.from('recurring').select(PLAN).eq('id', id), userId).maybeSingle()));
    },
    async createRecurring(userId, data) {
      return toExpense(unwrap(await db.from('recurring').insert({ ...data, user_id: userId }).select(PLAN).single()));
    },
    async moveRecurring(userId, id, from, next_date) {
      const query = db.from('recurring').update({ next_date }).eq('id', id).eq('next_date', from);
      return toExpense(unwrap(await own(query, userId).select(PLAN).maybeSingle()));
    },
    async removeRecurring(userId, id) {
      unwrap(await own(db.from('recurring').delete().eq('id', id), userId));
    },
  };
}
