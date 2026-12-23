import { Router } from 'express';
import { validateExpense, validateFilters } from './validation.js';

const notFound = (res) => res.status(404).json({ message: 'Expense not found' });
const invalid = (res, errors) =>
  res.status(400).json({ message: Object.values(errors)[0], errors });

/** An id is a positive whole number. Anything else is a bad request. */
export const parseId = (raw) => (/^[1-9]\d{0,14}$/.test(raw) ? Number(raw) : null);
const badId = (res) => invalid(res, { id: 'The id must be a positive whole number' });

/** The five CRUD endpoints. `repo` is the data layer (Supabase in production). */
export function expenseRoutes(repo) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { filters, errors } = validateFilters(req.query);
      if (errors) return invalid(res, errors);
      res.status(200).json(await repo.list(req.userId, filters));
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return badId(res);
      const expense = await repo.get(req.userId, id);
      if (!expense) return notFound(res);
      res.status(200).json(expense);
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const { data, errors } = validateExpense(req.body);
      if (errors) return invalid(res, errors);
      res.status(201).json(await repo.create(req.userId, data));
    } catch (error) {
      next(error);
    }
  });

  const update = (partial) => async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return badId(res);
      if (!(await repo.get(req.userId, id))) return notFound(res);
      const { data, errors } = validateExpense(req.body, { partial });
      if (errors) return invalid(res, errors);
      const expense = await repo.update(req.userId, id, data);
      if (!expense) return notFound(res);
      res.status(200).json(expense);
    } catch (error) {
      next(error);
    }
  };
  router.put('/:id', update(false));
  router.patch('/:id', update(true));

  router.delete('/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return badId(res);
      const expense = await repo.remove(req.userId, id);
      if (!expense) return notFound(res);
      res.status(200).json({ message: 'Expense deleted', expense });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
