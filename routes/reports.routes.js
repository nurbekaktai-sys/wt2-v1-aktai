import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

router.get('/loans-by-member', async (req, res, next) => {
  try {
    const fromDate = req.query.from ? String(req.query.from).trim() : null;
    const toDate = req.query.to ? String(req.query.to).trim() : null;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    if (fromDate && !dateRegex.test(fromDate)) {
      return res.status(400).json({ error: 'Invalid from date format (YYYY-MM-DD)' });
    }
    if (toDate && !dateRegex.test(toDate)) {
      return res.status(400).json({ error: 'Invalid to date format (YYYY-MM-DD)' });
    }

    const conditions = [];
    const params = [];

    if (fromDate) {
      params.push(fromDate);
      conditions.push(`l.loan_date >= $${params.length}`);
    }
    if (toDate) {
      params.push(toDate);
      conditions.push(`l.loan_date <= $${params.length}`);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT m.id AS member_id,
             m.full_name,
             m.student_id,
             COUNT(l.id)::int AS total_loans,
             COUNT(l.id) FILTER (WHERE l.status = 'active')::int AS active_loans,
             COUNT(l.id) FILTER (WHERE l.status = 'overdue')::int AS overdue_loans
      FROM members m
      LEFT JOIN loans l ON l.member_id = m.id
      ${whereSql ? `${whereSql} AND m.id IS NOT NULL` : ''}
      GROUP BY m.id, m.full_name, m.student_id
      ORDER BY total_loans DESC, m.full_name ASC
    `;

    const { rows } = await pool.query(sql, params);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;