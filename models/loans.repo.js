import pool from '../db/pool.js';

export async function listLoans({ status, memberId, limit = 20, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`l.status = $${params.length}`);
  }
  if (memberId) {
    params.push(memberId);
    conditions.push(`l.member_id = $${params.length}`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit, offset);

  const { rows } = await pool.query(
    `SELECT l.id, l.book_id, l.member_id, l.loan_date, l.due_date, l.return_date, l.status, l.created_at,
            b.title AS book_title, b.isbn, m.full_name AS member_name, m.student_id
     FROM loans l
     JOIN books b ON b.id = l.book_id
     JOIN members m ON m.id = l.member_id
     ${whereSql}
     ORDER BY l.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

export async function createLoanTx({ bookId, memberId, dueDate }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: bookRows } = await client.query(
      `SELECT id, copies_available FROM books WHERE id = $1 FOR UPDATE`,
      [bookId]
    );
    if (!bookRows.length) {
      const err = new Error('Book not found');
      err.status = 404;
      throw err;
    }
    if (bookRows[0].copies_available <= 0) {
      const err = new Error('No copies available');
      err.status = 409;
      throw err;
    }

    const { rows: memberRows } = await client.query(
      `SELECT id FROM members WHERE id = $1`,
      [memberId]
    );
    if (!memberRows.length) {
      const err = new Error('Member not found');
      err.status = 404;
      throw err;
    }

    const { rows: loanRows } = await client.query(
      `INSERT INTO loans (book_id, member_id, due_date, status)
       VALUES ($1, $2, $3, 'active')
       RETURNING id, book_id, member_id, loan_date, due_date, return_date, status, created_at`,
      [bookId, memberId, dueDate]
    );

    await client.query(
      `UPDATE books SET copies_available = copies_available - 1 WHERE id = $1`,
      [bookId]
    );

    await client.query('COMMIT');
    return loanRows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function returnLoanTx(loanId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: loanRows } = await client.query(
      `SELECT id, book_id, status FROM loans WHERE id = $1 FOR UPDATE`,
      [loanId]
    );
    if (!loanRows.length) {
      const err = new Error('Loan not found');
      err.status = 404;
      throw err;
    }
    if (loanRows[0].status === 'returned') {
      const err = new Error('Loan already returned');
      err.status = 409;
      throw err;
    }

    const { rows: updated } = await client.query(
      `UPDATE loans
       SET status = 'returned', return_date = CURRENT_DATE
       WHERE id = $1
       RETURNING id, book_id, member_id, loan_date, due_date, return_date, status, created_at`,
      [loanId]
    );

    await client.query(
      `UPDATE books SET copies_available = copies_available + 1 WHERE id = $1`,
      [loanRows[0].book_id]
    );

    await client.query('COMMIT');
    return updated[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}