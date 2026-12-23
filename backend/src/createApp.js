import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { expenseRoutes } from './routes.js';
import { authenticate, authRoutes, createTokens } from './auth.js';
import { adminRoutes } from './adminRoutes.js';
import { budgetRoutes, recurringRoutes } from './planRoutes.js';

export function createApp({ repo, origins = [], rateLimitPerMinute = 200, tokenSecret, attemptsPerMinute }) {
  const tokens = createTokens(tokenSecret);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Vercel sits one proxy in front of the app

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      // Requests without an Origin header (Postman, curl) are not browser requests.
      origin: (origin, done) => done(null, !origin || origins.includes(origin)),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitPerMinute,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { message: 'Too many requests. Please wait a minute and try again.' },
    }),
  );
  app.use(express.json({ limit: '10kb' }));

  app.get(['/', '/api/health'], (req, res) => {
    res.json({ status: 'ok', service: 'khaata-api', endpoints: '/api/expenses, /api/auth, /api/budgets, /api/recurring' });
  });
  app.use('/api/auth', authRoutes(repo, tokens, { attemptsPerMinute }));
  const session = authenticate(repo, tokens);
  app.use('/api/expenses', session, expenseRoutes(repo));
  app.use('/api/budgets', session, budgetRoutes(repo));
  app.use('/api/recurring', session, recurringRoutes(repo));
  app.use('/api/admin', session, adminRoutes(repo));

  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

  // Last stop for every error: always JSON, never internal details.
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'The request body is not valid JSON' });
    }
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error(`${req.method} ${req.path} failed: ${error.message}`);
    res.status(500).json({ message: 'Something went wrong on the server' });
  });

  return app;
}
