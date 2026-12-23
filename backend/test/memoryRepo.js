// In-memory stand-in for the database, used only by the automated tests.
export function createMemoryRepo(seed = []) {
  let nextId = 1;
  const rows = new Map();
  const create = async (data) => {
    const row = { id: nextId++, ...data };
    rows.set(row.id, row);
    return row;
  };
  seed.forEach((item) => create(item));
  return {
    create,
    async list({ category, type, search, from, to } = {}) {
      return [...rows.values()]
        .filter((r) => (!category || r.category === category) && (!type || r.type === type))
        .filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()))
        .filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    },
    async get(id) {
      return rows.get(id) ?? null;
    },
    async update(id, data) {
      if (!rows.has(id)) return null;
      rows.set(id, { ...rows.get(id), ...data });
      return rows.get(id);
    },
    async remove(id) {
      const row = rows.get(id) ?? null;
      rows.delete(id);
      return row;
    },
  };
}
