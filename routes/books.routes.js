import { Router } from 'express';
import {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} from '../models/books.repo.js';

const router = Router();
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const q = req.query.q ? String(req.query.q).trim() : undefined;
    const bookType = req.query.book_type ? String(req.query.book_type).trim() : undefined;

    if (bookType && !['regular', 'rare'].includes(bookType)) {
      return res.status(400).json({ error: 'Invalid book_type filter' });
    }

    const books = await listBooks({ q, bookType, limit, offset });
    res.json({ data: books, limit, offset });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const book = await getBookById(req.params.id);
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

    res.status(201).json({ data: book });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book id format' });
    }
    const { title, author, book_type, published_year, copies_total, cover_url } = req.body || {};
    const updated = await updateBook(req.params.id, {
      title,
      author,
      bookType: book_type,
      publishedYear: published_year !== undefined ? Number(published_year) : undefined,
      copiesTotal: copies_total !== undefined ? Number(copies_total) : undefined,
      coverUrl: cover_url,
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

export default router;