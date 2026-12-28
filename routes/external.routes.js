import { Router } from 'express';
import { fetchBookByIsbn } from '../services/openlibrary.client.js';

const router = Router();

router.get('/book', async (req, res, next) => {
  try {
    const isbn = req.query.isbn || req.query.q;
    if (!isbn) {
      return res.status(400).json({ error: 'isbn query parameter is required' });
    }
    const data = await fetchBookByIsbn(isbn);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

export default router;