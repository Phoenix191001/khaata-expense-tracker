import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validateCredentials, validateLogin, validatePassword } from './validation.js';

const derive = promisify(scrypt);
const WEEK = 7 * 24 * 60 * 60;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, 64);
  return `${salt.toString('base64url')}.${hash.toString('base64url')}`;
}

export async function checkPassword(password, stored) {
  const [salt, hash] = stored.split('.').map((part) => Buffer.from(part, 'base64url'));
  return timingSafeEqual(await derive(password, salt, hash.length), hash);
}

/** Tokens are `payload.signature`, signed with HMAC-SHA256 and valid for one week. */
export function createTokens(secret) {
  const sign = (text) => createHmac('sha256', secret).update(text).digest('base64url');
  // Changes with the password, so a new password logs out every other device.
  const stamp = (user) => sign(`password:${user.password_hash}`).slice(0, 16);
  return {
    issue(user) {
      const exp = Math.floor(Date.now() / 1000) + WEEK;
      const payload = Buffer.from(JSON.stringify({ sub: user.id, stamp: stamp(user), exp })).toString('base64url');
      return `${payload}.${sign(payload)}`;
    },
    read(token) {
      const [payload, signature, extra] = String(token).split('.');
      if (!payload || !signature || extra !== undefined) return null;
      const expected = Buffer.from(sign(payload));
      const given = Buffer.from(signature);
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
      return data.exp > Date.now() / 1000 ? data : null;
    },
    matches: (claims, user) => claims.stamp === stamp(user),
  };
}

const publicUser = ({ id, username, role }) => ({ id, username, role });

/**
 * No Authorization header = the shared demo ledger. A bad token is refused, never ignored.
 * The account is read from the database each time, so a deleted account or a changed role counts at once.
 */
export const authenticate = (repo, tokens) => async (req, res, next) => {
  try {
    const header = req.get('authorization');
    req.userId = null;
    if (!header) return next();
    const claims = header.startsWith('Bearer ') ? tokens.read(header.slice(7)) : null;
    const user = claims && (await repo.getUser(claims.sub));
    if (!user || !tokens.matches(claims, user)) {
      return res.status(401).json({ message: 'Your session has ended. Please log in again.' });
    }
    req.userId = user.id;
    req.user = publicUser(user);
    next();
  } catch (error) {
    next(error);
  }
};

export function authRoutes(repo, tokens, { attemptsPerMinute = 10 } = {}) {
  const router = Router();
  const limit = rateLimit({
    windowMs: 60_000,
    limit: attemptsPerMinute,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please wait a minute and try again.' },
  });
  const session = (user) => ({ token: tokens.issue(user), user: publicUser(user) });
  const invalid = (res, errors) => res.status(400).json({ message: Object.values(errors)[0], errors });
  // Used when the username does not exist, so both cases take the same time.
  const decoy = hashPassword(randomBytes(16).toString('hex'));

  router.post('/register', limit, async (req, res, next) => {
    try {
      const { data, errors } = validateCredentials(req.body);
      if (errors) return invalid(res, errors);
      const user = await repo.createUser(data.username, await hashPassword(data.password));
      if (!user) return res.status(409).json({ message: 'That username is already taken' });
      res.status(201).json(session(user));
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', limit, async (req, res, next) => {
    try {
      const { data, errors } = validateLogin(req.body);
      if (errors) return invalid(res, errors);
      const user = await repo.findUser(data.username);
      const ok = await checkPassword(data.password, user ? user.password_hash : await decoy);
      if (!user || !ok) return res.status(401).json({ message: 'Wrong username or password' });
      res.status(200).json(session(user));
    } catch (error) {
      next(error);
    }
  });

  const loggedIn = [
    authenticate(repo, tokens),
    (req, res, next) => (req.user ? next() : res.status(401).json({ message: 'You are not logged in' })),
  ];

  router.get('/me', loggedIn, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  // Returns a new token, because the old ones stop working.
  router.put('/password', limit, loggedIn, async (req, res, next) => {
    try {
      const { current, password } = req.body ?? {};
      const problem = validatePassword(password);
      if (problem) return invalid(res, { password: problem });
      const user = await repo.getUser(req.userId);
      const known = typeof current === 'string' && current.length <= 72 && user;
      if (!known || !(await checkPassword(current, user.password_hash))) {
        return invalid(res, { current: 'Your current password is wrong' });
      }
      const changed = await repo.setPassword(user.id, await hashPassword(password));
      res.status(200).json(session(changed));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
