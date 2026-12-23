// Entry point. Vercel imports the exported app; local.js calls listen() on it.
import 'dotenv/config';
import { createHmac } from 'node:crypto';
import express from 'express'; // lets Vercel detect this as an Express app
import { createApp } from './src/createApp.js';
import { createSupabaseRepo } from './src/supabaseRepo.js';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY, API_DB_SECRET, CLIENT_ORIGINS } =
  process.env;
const key = SUPABASE_SECRET_KEY || SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !key) {
  throw new Error('Missing SUPABASE_URL or a Supabase key. Copy .env.example to .env and fill it in.');
}

// Sign-in tokens use their own key, derived from a secret the server already has.
const tokenSecret = createHmac('sha256', API_DB_SECRET || key).update('khaata-auth-token-v1').digest();

const app = createApp({
  tokenSecret,
  repo: createSupabaseRepo({ url: SUPABASE_URL, key, apiSecret: API_DB_SECRET }),
  origins: (CLIENT_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
});

export default app;
