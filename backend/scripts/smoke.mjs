// End-to-end check of a running API: node scripts/smoke.mjs http://localhost:4000
// It creates one temporary record and deletes it again.
const base = (process.argv[2] || 'http://localhost:4000').replace(/\/$/, '');
let failed = 0;

async function call(method, path, body, expected) {
  const res = await fetch(base + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: typeof body === 'string' ? body : body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  const ok = res.status === expected;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${method.padEnd(6)} ${path.padEnd(32)} ${res.status} (expected ${expected})`);
  return json;
}

const item = { title: 'Smoke test entry', amount: 10, category: 'Other', date: '2026-12-23', type: 'Expense' };

await call('GET', '/api/health', null, 200);
await call('GET', '/api/expenses', null, 200);
const created = await call('POST', '/api/expenses', item, 201);
const path = `/api/expenses/${created?.id}`;
await call('GET', path, null, 200);
await call('PUT', path, { ...item, amount: 25.5 }, 200);
await call('PATCH', path, { title: 'Smoke test (edited)' }, 200);
await call('GET', '/api/expenses?category=Food&type=Expense&search=lunch', null, 200);
await call('POST', '/api/expenses', { ...item, title: '' }, 400);
await call('POST', '/api/expenses', '{not json', 400);
await call('PUT', path, { ...item, date: '2026-02-30' }, 400);
await call('PATCH', path, { amount: -1 }, 400);
await call('GET', '/api/expenses/999999', null, 404);
await call('PUT', '/api/expenses/999999', item, 404);
await call('DELETE', path, null, 200);
await call('DELETE', path, null, 404);
await call('GET', path, null, 404);

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exitCode = failed ? 1 : 0;
