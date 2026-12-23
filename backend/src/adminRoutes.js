// Account management. Admins see accounts and entry counts, never the entries themselves.
import { Router } from 'express';
import { parseId } from './routes.js';

const ROLES = ['user', 'admin'];
const invalid = (res, message) => res.status(400).json({ message });

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Please log in as an admin' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Only admins can do this' });
  next();
}

export function adminRoutes(repo) {
  const router = Router();
  router.use(requireAdmin);

  router.get('/users', async (req, res, next) => {
    try {
      res.json(await repo.listUsers());
    } catch (error) {
      next(error);
    }
  });

  // Admins cannot change or delete themselves here, so one admin always remains.
  router.param('id', (req, res, next, raw) => {
    req.targetId = parseId(raw);
    if (!req.targetId) return invalid(res, 'The id must be a positive whole number');
    if (req.targetId === req.user.id) return invalid(res, 'You cannot change your own account here');
    next();
  });

  router.patch('/users/:id', async (req, res, next) => {
    try {
      const role = req.body?.role;
      if (!ROLES.includes(role)) return invalid(res, 'Role must be user or admin');
      const user = await repo.setRole(req.targetId, role);
      if (!user) return res.status(404).json({ message: 'Account not found' });
      res.json(user);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/users/:id', async (req, res, next) => {
    try {
      if (!(await repo.removeUser(req.targetId))) return res.status(404).json({ message: 'Account not found' });
      res.json({ message: 'Account deleted' });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
