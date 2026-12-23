import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/createApp.js';
import { nextMonth } from '../src/validation.js';
import { createMemoryRepo } from './memoryRepo.js';

const valid = { title: 'Rent', amount: 500, category: 'Bills', date: '2027-01-31', type: 'Expense' };
const makeApp = (options = {}) =>
  createApp({
    repo: createMemoryRepo([valid]),
    rateLimitPerMinute: 10_000,
    attemptsPerMinute: 1000,
    tokenSecret: 'test-secret',
    ...options,
  });
const signUp = async (app, username) => {
  const res = await request(app).post('/api/auth/register').send({ username, password: 'long-password' }).expect(201);
  return { Authorization: `Bearer ${res.body.token}` };
};

test('register, sign in and reject wrong or repeated details', async () => {
  const app = makeApp();
  await signUp(app, 'Asha');
  await request(app).post('/api/auth/register').send({ username: 'asha', password: 'long-password' }).expect(409);
  await request(app).post('/api/auth/register').send({ username: 'a', password: 'short' }).expect(400);
  const res = await request(app).post('/api/auth/login').send({ username: 'ASHA', password: 'long-password' }).expect(200);
  assert.equal(res.body.user.username, 'asha');
  assert.ok(!JSON.stringify(res.body).includes('password'));
  await request(app).post('/api/auth/login').send({ username: 'asha', password: 'wrong-password' }).expect(401);
  await request(app).post('/api/auth/login').send({ username: 'nobody', password: 'long-password' }).expect(401);
  await request(app).get('/api/auth/me').expect(401);
});

test('sign-in attempts are limited', async () => {
  const app = makeApp({ attemptsPerMinute: 2 });
  const attempt = () => request(app).post('/api/auth/login').send({ username: 'x', password: 'y' });
  await attempt().expect(401);
  await attempt().expect(401);
  await attempt().expect(429);
});

test('each user sees and changes only their own records', async () => {
  const app = makeApp();
  const asha = await signUp(app, 'asha');
  const bilal = await signUp(app, 'bilal');
  await request(app).get('/api/expenses').set(asha).expect(200, []);
  const made = await request(app).post('/api/expenses').set(asha).send(valid).expect(201);
  const url = `/api/expenses/${made.body.id}`;
  await request(app).get(url).set(bilal).expect(404);
  await request(app).put(url).set(bilal).send(valid).expect(404);
  await request(app).delete(url).set(bilal).expect(404);
  await request(app).get(url).expect(404); // signed out
  await request(app).get('/api/expenses/1').set(asha).expect(404); // demo row
  await request(app).get(url).set(asha).expect(200);
});

test('a forged or altered token is refused', async () => {
  const app = makeApp();
  const { Authorization } = await signUp(app, 'asha');
  for (const header of [`${Authorization}x`, 'Bearer nonsense', 'Basic abc', 'Bearer a.b.c']) {
    await request(app).get('/api/expenses').set('Authorization', header).expect(401);
  }
});

test('budgets are set, replaced, validated and removed', async () => {
  const app = makeApp();
  await request(app).put('/api/budgets/Food').send({ amount: 100 }).expect(200);
  await request(app).put('/api/budgets/Food').send({ amount: 250 }).expect(200);
  await request(app).get('/api/budgets').expect(200, [{ category: 'Food', amount: 250 }]);
  await request(app).put('/api/budgets/Rent').send({ amount: 10 }).expect(400);
  await request(app).put('/api/budgets/Food').send({ amount: -1 }).expect(400);
  await request(app).delete('/api/budgets/Food').expect(200);
  await request(app).delete('/api/budgets/Food').expect(404);
});

test('a reminder records the payment once and moves to the next month', async () => {
  const app = makeApp();
  const made = await request(app).post('/api/recurring').send(valid).expect(201);
  const url = `/api/recurring/${made.body.id}`;
  const recorded = await request(app).post(`${url}/record`).expect(201);
  assert.equal(recorded.body.expense.date, '2027-01-31');
  assert.equal(recorded.body.reminder.next_date, '2027-02-28');
  const skipped = await request(app).post(`${url}/skip`).expect(200);
  assert.equal(skipped.body.reminder.next_date, '2027-03-31');
  await request(app).post('/api/recurring/abc/record').expect(400);
  await request(app).delete(url).expect(200);
  await request(app).post(`${url}/record`).expect(404);
});

test('month steps and date ranges', async () => {
  assert.equal(nextMonth('2026-12-15', 15), '2027-01-15');
  assert.equal(nextMonth('2028-01-31', 31), '2028-02-29');
  await request(makeApp()).get('/api/expenses?from=2026-12-02&to=2026-12-01').expect(400);
});
