import { Router } from 'express';
import { listLoans, createLoanTx, returnLoanTx } from '../models/loans.repo.js';

const router = Router();
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const status = req.query.status ? String(req.query.status).trim() : undefined;
    const memberId = req.query.member_id ? String(req.query.member_id).trim() : undefined;

    if (status && !['active', 'returned', 'overdue'].includes(status)) {
      return res.status(400).json({ error: 'Invalid loan status filter' });
    }
    if (memberId && !uuidRegex.test(memberId)) {
      return res.status(400).json({ error: 'Invalid member_id format' });
    }

    const loans = await listLoans({ status, memberId, limit, offset });
    res.json({ data: loans, limit, offset });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { book_id, member_id, due_date } = req.body || {};
    if (!book_id || !member_id || !due_date) {
      return res.status(400).json({ error: 'book_id, member_id, and due_date are required' });
    }
    if (!uuidRegex.test(book_id) || !uuidRegex.test(member_id)) {
      return res.status(400).json({ error: 'Invalid book_id or member_id format' });
    }

    const loan = await createLoanTx({
      bookId: book_id,
      memberId: member_id,
      dueDate: String(due_date).trim(),
    });
    res.status(201).json({ data: loan });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/return', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid loan id format' });
    }
    const loan = await returnLoanTx(req.params.id);
    res.json({ data: loan });
  } catch (err) {
    next(err);
  }
});

export default router;