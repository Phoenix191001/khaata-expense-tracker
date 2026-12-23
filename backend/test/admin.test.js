import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/createApp.js';
import { createMemoryRepo } from './memoryRepo.js';

const password = 'long-password';
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const setup = async () => {
  const repo = createMemoryRepo();
  const app = createApp({ repo, rateLimitPerMinute: 10_000, attemptsPerMinute: 1000, tokenSecret: 'test-secret' });
  const signUp = async (username) => {
    const res = await request(app).post('/api/auth/register').send({ username, password, role: 'admin' }).expect(201);
    return { ...res.body.user, auth: bearer(res.body.token) };
  };
  const admin = await signUp('boss');
  const user = await signUp('asha');
  await repo.setRole(admin.id, 'admin');
  return { app, admin, user };
};

test('signing up never makes an admin, whatever the request says', async () => {
  const { user } = await setup();
  assert.equal(user.role, 'user');
});

test('admin pages refuse guests and normal users', async () => {
  const { app, admin, user } = await setup();
  for (const [method, path] of [['get', ''], ['patch', `/${admin.id}`], ['delete', `/${admin.id}`]]) {
    await request(app)[method](`/api/admin/users${path}`).send({ role: 'user' }).expect(401);
    await request(app)[method](`/api/admin/users${path}`).set(user.auth).send({ role: 'user' }).expect(403);
  }
});

test('admins and users log in the same way and get their role', async () => {
  const { app } = await setup();
  for (const [username, role] of [['boss', 'admin'], ['asha', 'user']]) {
    const res = await request(app).post('/api/auth/login').send({ username, password }).expect(200);
    assert.equal(res.body.user.role, role);
  }
});

test('an admin lists accounts without passwords or entries', async () => {
  const { app, admin, user } = await setup();
  const entry = { title: 'Private', amount: 5, category: 'Food', date: '2026-12-01', type: 'Expense' };
  await request(app).post('/api/expenses').set(user.auth).send(entry).expect(201);
  const res = await request(app).get('/api/admin/users').set(admin.auth).expect(200);
  assert.deepEqual(res.body.map((u) => [u.username, u.role, u.entries]), [['boss', 'admin', 0], ['asha', 'user', 1]]);
  assert.ok(!/password|Private/.test(JSON.stringify(res.body)));
});

test('role changes and deletion take effect on the next request', async () => {
  const { app, admin, user } = await setup();
  const url = `/api/admin/users/${user.id}`;
  await request(app).patch(url).set(admin.auth).send({ role: 'owner' }).expect(400);
  await request(app).patch(url).set(admin.auth).send({ role: 'admin' }).expect(200);
  await request(app).get('/api/admin/users').set(user.auth).expect(200);
  await request(app).patch(url).set(admin.auth).send({ role: 'user' }).expect(200);
  await request(app).get('/api/admin/users').set(user.auth).expect(403);
  await request(app).delete(url).set(admin.auth).expect(200);
  await request(app).get('/api/expenses').set(user.auth).expect(401);
  await request(app).delete(url).set(admin.auth).expect(404);
  await request(app).delete('/api/admin/users/abc').set(admin.auth).expect(400);
});

test('an admin cannot demote or delete their own account', async () => {
  const { app, admin } = await setup();
  await request(app).patch(`/api/admin/users/${admin.id}`).set(admin.auth).send({ role: 'user' }).expect(400);
  await request(app).delete(`/api/admin/users/${admin.id}`).set(admin.auth).expect(400);
});

test('changing the password needs the old one and logs out other devices', async () => {
  const { app, user } = await setup();
  const change = (body) => request(app).put('/api/auth/password').set(user.auth).send(body);
  await request(app).put('/api/auth/password').send({ current: password, password: 'new-password' }).expect(401);
  await change({ current: 'wrong-password', password: 'new-password' }).expect(400);
  await change({ current: password, password: 'short' }).expect(400);
  const res = await change({ current: password, password: 'new-password' }).expect(200);
  await request(app).get('/api/auth/me').set(user.auth).expect(401);
  await request(app).get('/api/auth/me').set(bearer(res.body.token)).expect(200);
  await request(app).post('/api/auth/login').send({ username: 'asha', password }).expect(401);
  await request(app).post('/api/auth/login').send({ username: 'asha', password: 'new-password' }).expect(200);
});
