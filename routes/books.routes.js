import { Router } from 'express';
import {
  listBooks,
  getBookWithLoans,
  createBook,
  replaceBook,
  deleteBook,
} from '../models/books.repo.js';
import { listLoans, createLoanTx } from '../models/loans.repo.js';

const router = Router();
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_SORT = new Set(['created_at', 'title', 'author', 'published_year', 'copies_available']);
const ALLOWED_ORDER = new Set(['asc', 'desc']);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const q = req.query.q ? String(req.query.q).trim() : undefined;
    const bookType = req.query.book_type ? String(req.query.book_type).trim() : undefined;
    const sort = req.query.sort ? String(req.query.sort).trim() : 'created_at';
    const order = req.query.order ? String(req.query.order).trim().toLowerCase() : 'desc';

    if (bookType && !['regular', 'rare'].includes(bookType)) {
      return res.status(400).json({ error: 'Invalid book_type filter' });
    }
    if (!ALLOWED_SORT.has(sort)) {
      return res.status(400).json({ error: 'Invalid sort field' });
    }
    if (!ALLOWED_ORDER.has(order)) {
      return res.status(400).json({ error: 'Invalid order direction' });
    }

    const result = await listBooks({ q, bookType, sort, order, page, limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const book = await getBookWithLoans(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json({ data: book });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { isbn, title, author, book_type, published_year, copies_total, cover_url } = req.body || {};
    if (!isbn || !title || !author || published_year === undefined || copies_total === undefined) {
      return res.status(400).json({ error: 'isbn, title, author, published_year, and copies_total are required' });
    }

    const book = await createBook({
      isbn: String(isbn).trim(),
      title: String(title).trim(),
      author: String(author).trim(),
      bookType: book_type || 'regular',
      publishedYear: Number(published_year),
      copiesTotal: Number(copies_total),
      coverUrl: cover_url || null,
    });

    res.status(201).location(`/api/books/${book.id}`).json({ data: book });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const { isbn, title, author, book_type, published_year, copies_total, cover_url } = req.body || {};
    if (!isbn || !title || !author || !book_type || published_year === undefined || copies_total === undefined) {
      return res.status(400).json({ error: 'isbn, title, author, book_type, published_year, and copies_total are required' });
    }

    const updated = await replaceBook(req.params.id, {
      isbn: String(isbn).trim(),
      title: String(title).trim(),
      author: String(author).trim(),
      bookType: String(book_type).trim(),
      publishedYear: Number(published_year),
      copiesTotal: Number(copies_total),
      coverUrl: cover_url || null,
    });

    if (!updated) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const deleted = await deleteBook(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.get('/:id/loans', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const book = await getBookWithLoans(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const loans = await listLoans({ limit: 100, offset: 0 });
    res.json({ data: loans.filter((l) => l.book_id === req.params.id) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/loans', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const { member_id, due_date } = req.body || {};
    if (!member_id || !due_date) {
      return res.status(400).json({ error: 'member_id and due_date are required' });
    }
    if (!uuidRegex.test(member_id)) {
      return res.status(400).json({ error: 'Invalid member_id format' });
    }

    const loan = await createLoanTx({
      bookId: req.params.id,
      memberId: member_id,
      dueDate: String(due_date).trim(),
    });
    res.status(201).location(`/api/loans/${loan.id}`).json({ data: loan });
  } catch (err) {
    next(err);
  }
});

export default router;