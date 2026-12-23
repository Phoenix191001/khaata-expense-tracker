// Monthly budgets and recurring-payment reminders.
import { Router } from 'express';
import { parseId } from './routes.js';
import { CATEGORIES, nextMonth, validateBudget, validateExpense } from './validation.js';

const invalid = (res, errors) => res.status(400).json({ message: Object.values(errors)[0], errors });
const handle = (work) => async (req, res, next) => {
  try {
    await work(req, res);
  } catch (error) {
    next(error);
  }
};

export function budgetRoutes(repo) {
  const router = Router();

  router.get('/', handle(async (req, res) => {
    res.json(await repo.listBudgets(req.userId));
  }));

  router.put('/:category', handle(async (req, res) => {
    const { data, errors } = validateBudget(req.params.category, req.body);
    if (errors) return invalid(res, errors);
    res.json(await repo.setBudget(req.userId, data.category, data.amount));
  }));

  router.delete('/:category', handle(async (req, res) => {
    const { category } = req.params;
    const removed = CATEGORIES.includes(category) && (await repo.removeBudget(req.userId, category));
    if (!removed) return res.status(404).json({ message: 'No budget is set for that category' });
    res.json({ message: 'Budget removed' });
  }));

  return router;
}

export function recurringRoutes(repo) {
  const router = Router();
  const notFound = (res) => res.status(404).json({ message: 'Reminder not found' });

  /** Looks up the reminder in the URL, answering 400 or 404 itself when it cannot. */
  async function find(req, res) {
    const id = parseId(req.params.id);
    if (!id) return void invalid(res, { id: 'The id must be a positive whole number' });
    const item = await repo.getRecurring(req.userId, id);
    if (!item) return void notFound(res);
    return item;
  }

  router.get('/', handle(async (req, res) => {
    res.json(await repo.listRecurring(req.userId));
  }));

  router.post('/', handle(async (req, res) => {
    const { data, errors } = validateExpense(req.body);
    if (errors) return invalid(res, errors);
    if ((await repo.listRecurring(req.userId)).length >= 50) {
      return invalid(res, { body: 'You can keep up to 50 reminders' });
    }
    const { date, ...rest } = data;
    const created = await repo.createRecurring(req.userId, {
      ...rest,
      next_date: date,
      day_of_month: Number(date.slice(8)),
    });
    res.status(201).json(created);
  }));

  // "Record" saves the due payment in the ledger; "skip" only moves to next month.
  const advance = (record) => handle(async (req, res) => {
    const item = await find(req, res);
    if (!item) return;
    // Conditional on the old date, so a double click cannot record it twice.
    const moved = await repo.moveRecurring(
      req.userId, item.id, item.next_date, nextMonth(item.next_date, item.day_of_month));
    if (!moved) return res.status(409).json({ message: 'That reminder was already updated' });
    if (!record) return res.json({ reminder: moved });
    const { title, amount, category, type, next_date: date } = item;
    const expense = await repo.create(req.userId, { title, amount, category, type, date });
    res.status(201).json({ reminder: moved, expense });
  });
  router.post('/:id/record', advance(true));
  router.post('/:id/skip', advance(false));

  router.delete('/:id', handle(async (req, res) => {
    const item = await find(req, res);
    if (!item) return;
    await repo.removeRecurring(req.userId, item.id);
    res.json({ message: 'Reminder deleted' });
  }));

  return router;
}
