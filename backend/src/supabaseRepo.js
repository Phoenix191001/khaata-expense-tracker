import { createClient } from '@supabase/supabase-js';

const TABLE = 'expenses';
const COLUMNS = 'id, title, amount, category, date, type, created_at, updated_at';
const PAGE = 1000; // Supabase returns at most 1000 rows per request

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

  return {
    async list({ category, type, search, from, to } = {}) {
      const rows = [];
      for (let start = 0; ; start += PAGE) {
        let query = db.from(TABLE).select(COLUMNS);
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
    async get(id) {
      return toExpense(unwrap(await db.from(TABLE).select(COLUMNS).eq('id', id).maybeSingle()));
    },
    async create(data) {
      return toExpense(unwrap(await db.from(TABLE).insert(data).select(COLUMNS).single()));
    },
    async update(id, data) {
      return toExpense(
        unwrap(await db.from(TABLE).update(data).eq('id', id).select(COLUMNS).maybeSingle()),
      );
    },
    async remove(id) {
      return toExpense(unwrap(await db.from(TABLE).delete().eq('id', id).select(COLUMNS).maybeSingle()));
    },
  };
}
