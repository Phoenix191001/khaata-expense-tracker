// In-memory stand-in for the database, used only by the automated tests.
export function createMemoryRepo(seed = []) {
  let nextId = 1;
  const rows = new Map();
  const plans = new Map();
  const budgets = new Map(); // key: "user:category"
  const users = new Map();
  const byId = (id) => [...users.values()].find((u) => u.id === id) ?? null;
  const mine = (map, userId, id) => (map.get(id)?.user_id === userId ? map.get(id) : null);
  const view = (row) => {
    if (!row) return null;
    const { user_id, ...rest } = row;
    return rest;
  };
  const add = (map, userId, data) => {
    const row = { id: nextId++, ...data, user_id: userId };
    map.set(row.id, row);
    return view(row);
  };
  seed.forEach((item) => add(rows, null, item));

  return {
    async create(userId, data) {
      return add(rows, userId, data);
    },
    async list(userId, { category, type, search, from, to } = {}) {
      return [...rows.values()]
        .filter((r) => r.user_id === userId)
        .filter((r) => (!category || r.category === category) && (!type || r.type === type))
        .filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()))
        .filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
        .map(view);
    },
    async get(userId, id) {
      return view(mine(rows, userId, id));
    },
    async update(userId, id, data) {
      if (!mine(rows, userId, id)) return null;
      rows.set(id, { ...rows.get(id), ...data });
      return view(rows.get(id));
    },
    async remove(userId, id) {
      const row = view(mine(rows, userId, id));
      if (row) rows.delete(id);
      return row;
    },
    async createUser(username, password_hash) {
      if (users.has(username)) return null;
      const user = { id: nextId++, username, password_hash, role: 'user' };
      users.set(username, user);
      return user;
    },
    async findUser(username) {
      return users.get(username) ?? null;
    },
    async getUser(id) {
      return byId(id);
    },
    async setPassword(id, password_hash) {
      return Object.assign(byId(id), { password_hash });
    },
    async listUsers() {
      return [...users.values()].map(({ password_hash, ...user }) => ({
        ...user,
        entries: [...rows.values()].filter((r) => r.user_id === user.id).length,
      }));
    },
    async setRole(id, role) {
      const user = byId(id);
      return user && { id, username: user.username, role: (user.role = role) };
    },
    async removeUser(id) {
      return users.delete(byId(id)?.username);
    },
    async listBudgets(userId) {
      return [...budgets.values()].filter((b) => b.user_id === userId).map(view);
    },
    async setBudget(userId, category, amount) {
      budgets.set(`${userId}:${category}`, { user_id: userId, category, amount });
      return { category, amount };
    },
    async removeBudget(userId, category) {
      return budgets.delete(`${userId}:${category}`);
    },
    async listRecurring(userId) {
      return [...plans.values()].filter((r) => r.user_id === userId).map(view);
    },
    async getRecurring(userId, id) {
      return view(mine(plans, userId, id));
    },
    async createRecurring(userId, data) {
      return add(plans, userId, data);
    },
    async moveRecurring(userId, id, from, next_date) {
      const row = mine(plans, userId, id);
      if (!row || row.next_date !== from) return null;
      row.next_date = next_date;
      return view(row);
    },
    async removeRecurring(userId, id) {
      if (mine(plans, userId, id)) plans.delete(id);
    },
  };
}
