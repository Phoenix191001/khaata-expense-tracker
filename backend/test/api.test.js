import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/createApp.js';
import { createMemoryRepo } from './memoryRepo.js';

const valid = { title: 'Lunch', amount: 350, category: 'Food', date: '2026-12-01', type: 'Expense' };
const ORIGIN = 'http://localhost:5173';
const makeApp = (repo = createMemoryRepo([valid])) =>
  createApp({ repo, origins: [ORIGIN], rateLimitPerMinute: 10_000, attemptsPerMinute: 1000, tokenSecret: 'test-secret' });

test('GET /api/expenses returns all records with 200', async () => {
  const res = await request(makeApp()).get('/api/expenses').expect(200);
  assert.equal(res.body.length, 1);
});

test('GET /api/expenses filters by category, type, search and date', async () => {
  const app = makeApp(createMemoryRepo([valid, { ...valid, title: 'Bus', category: 'Travel', date: '2026-11-02' }]));
  for (const query of ['category=Travel', 'search=bu', 'to=2026-11-30']) {
    const res = await request(app).get(`/api/expenses?${query}`).expect(200);
    assert.deepEqual(res.body.map((r) => r.title), ['Bus'], query);
  }
  await request(app).get('/api/expenses?type=Income').expect(200, []);
  await request(app).get('/api/expenses?category=Rent').expect(400);
  await request(app).get('/api/expenses?from=yesterday').expect(400);
  await request(app).get('/api/expenses?category=Food&category=Bills').expect(400);
});

test('GET /api/expenses/:id returns 200, 404 if missing, 400 if the id is invalid', async () => {
  const app = makeApp();
  const res = await request(app).get('/api/expenses/1').expect(200);
  assert.equal(res.body.title, 'Lunch');
  await request(app).get('/api/expenses/999').expect(404, { message: 'Expense not found' });
  for (const id of ['abc', '0', '-1', '1.5', '99999999999999999999']) {
    const bad = await request(app).get(`/api/expenses/${id}`).expect(400);
    assert.equal(bad.body.message, 'The id must be a positive whole number');
  }
});

test('POST creates a record with 201 and trims the title', async () => {
  const res = await request(makeApp())
    .post('/api/expenses')
    .send({ ...valid, title: '  Tea  ', amount: '49.50', id: 500 })
    .expect(201);
  assert.equal(res.body.title, 'Tea');
  assert.equal(res.body.amount, 49.5);
  assert.equal(res.body.id, 2, 'the client cannot choose the id');
});

test('POST returns 400 with a clear message for missing or invalid fields', async () => {
  const bad = [
    { title: '' }, { title: '   ' }, { title: 'x'.repeat(101) }, { title: 'a\u0000b' },
    { amount: 0 }, { amount: -5 }, { amount: 'abc' }, { amount: '' }, { amount: true },
    { amount: 1.234 }, { amount: 2e9 }, { category: 'Rent' }, { date: '2026-02-30' },
    { date: '01-12-2026' }, { type: 'Loan' },
  ];
  const app = makeApp();
  for (const change of bad) {
    const res = await request(app).post('/api/expenses').send({ ...valid, ...change }).expect(400);
    assert.ok(res.body.message, JSON.stringify(change));
    assert.ok(res.body.errors[Object.keys(change)[0]], JSON.stringify(change));
  }
  for (const field of Object.keys(valid)) {
    const { [field]: _omitted, ...rest } = valid;
    await request(app).post('/api/expenses').send(rest).expect(400);
  }
  await request(app).post('/api/expenses').send([valid]).expect(400);
  await request(app).post('/api/expenses').expect(400);
});

test('malformed JSON is a 400 and an oversized body is a 413', async () => {
  const app = makeApp();
  await request(app).post('/api/expenses').set('Content-Type', 'application/json').send('{bad').expect(400);
  await request(app).post('/api/expenses').send({ ...valid, title: 'x'.repeat(20_000) }).expect(413);
});

test('PUT replaces (200), PATCH changes some fields (200), with 400 and 404 cases', async () => {
  const app = makeApp();
  const put = await request(app).put('/api/expenses/1').send({ ...valid, amount: 400 }).expect(200);
  assert.equal(put.body.amount, 400);
  const patch = await request(app).patch('/api/expenses/1').send({ title: 'Dinner' }).expect(200);
  assert.equal(patch.body.title, 'Dinner');
  assert.equal(patch.body.amount, 400);
  await request(app).put('/api/expenses/1').send({ title: 'Only a title' }).expect(400);
  await request(app).patch('/api/expenses/1').send({ amount: -1 }).expect(400);
  await request(app).patch('/api/expenses/1').send({}).expect(400);
  await request(app).put('/api/expenses/999').send(valid).expect(404);
  await request(app).patch('/api/expenses/abc').send({ title: 'x' }).expect(400);
});

test('DELETE returns 200 once, then 404', async () => {
  const app = makeApp();
  await request(app).delete('/api/expenses/1').expect(200);
  await request(app).delete('/api/expenses/1').expect(404);
  await request(app).get('/api/expenses/1').expect(404);
});

test('unexpected database errors become a 500 that hides the details', async () => {
  const boom = async () => {
    throw new Error('password authentication failed for host secret-host');
  };
  const app = makeApp({ list: boom, get: boom, create: boom, update: boom, remove: boom });
  const originalError = console.error;
  console.error = () => {};
  try {
    for (const call of [
      request(app).get('/api/expenses'),
      request(app).get('/api/expenses/1'),
      request(app).post('/api/expenses').send(valid),
      request(app).put('/api/expenses/1').send(valid),
      request(app).delete('/api/expenses/1'),
    ]) {
      const res = await call.expect(500);
      assert.deepEqual(res.body, { message: 'Something went wrong on the server' });
    }
  } finally {
    console.error = originalError;
  }
});

test('CORS allows only the listed frontend, and unknown routes are JSON 404s', async () => {
  const app = makeApp();
  const ok = await request(app).get('/api/expenses').set('Origin', ORIGIN);
  assert.equal(ok.headers['access-control-allow-origin'], ORIGIN);
  const other = await request(app).get('/api/expenses').set('Origin', 'https://evil.example');
  assert.equal(other.headers['access-control-allow-origin'], undefined);
  await request(app).get('/nope').expect(404, { message: 'Route not found' });
  await request(app).get('/api/health').expect(200);
});
