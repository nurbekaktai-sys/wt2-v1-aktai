import pool from '../db/pool.js';

const SORT_COLUMNS = {
  created_at: 'b.created_at',
  title: 'b.title',
  author: 'b.author',
  published_year: 'b.published_year',
  copies_available: 'b.copies_available',
};

export async function listBooks({ q, bookType, sort = 'created_at', order = 'desc', page = 1, limit = 20 } = {}) {
  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(`(b.title ILIKE $${idx} OR b.author ILIKE $${idx} OR b.isbn ILIKE $${idx})`);
  }

  if (bookType) {
    params.push(bookType);
    conditions.push(`b.book_type = $${params.length}`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortCol = SORT_COLUMNS[sort] || SORT_COLUMNS.created_at;
  const sortDir = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const countSql = `SELECT COUNT(*)::int AS total FROM books b ${whereSql}`;
  const { rows: countRows } = await pool.query(countSql, params);
  const total = countRows[0]?.total || 0;

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];

  const dataSql = `
    SELECT b.id, b.isbn, b.title, b.author, b.book_type, b.published_year,
           b.copies_total, b.copies_available, b.cover_url, b.created_at
    FROM books b
    ${whereSql}
    ORDER BY ${sortCol} ${sortDir}, b.title ASC
    LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
  `;

  const { rows } = await pool.query(dataSql, dataParams);
  return {
    data: rows,
    meta: { page, limit, total },
  };
}

export async function getBookWithLoans(id) {
  const { rows } = await pool.query(
    `SELECT b.id, b.isbn, b.title, b.author, b.book_type, b.published_year,
            b.copies_total, b.copies_available, b.cover_url, b.created_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', l.id,
                  'member_id', l.member_id,
                  'member_name', m.full_name,
                  'loan_date', l.loan_date,
                  'due_date', l.due_date,
                  'return_date', l.return_date,
                  'status', l.status
                ) ORDER BY l.created_at DESC
              ) FILTER (WHERE l.id IS NOT NULL),
              '[]'::json
            ) AS loans
     FROM books b
     LEFT JOIN loans l ON l.book_id = b.id
     LEFT JOIN members m ON m.id = l.member_id
     WHERE b.id = $1
     GROUP BY b.id`,
    [id]
  );
  return rows[0] || null;
}

export async function createBook({ isbn, title, author, bookType = 'regular', publishedYear, copiesTotal, coverUrl = null }) {
  const { rows } = await pool.query(
    `INSERT INTO books (isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7)
     RETURNING id, isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url, created_at`,
    [isbn, title, author, bookType, publishedYear, copiesTotal, coverUrl]
  );
  return rows[0];
}

export async function replaceBook(id, { isbn, title, author, bookType, publishedYear, copiesTotal, coverUrl = null }) {
  const { rows } = await pool.query(
    `UPDATE books
     SET isbn = $2,
         title = $3,
         author = $4,
         book_type = $5,
         published_year = $6,
         copies_total = $7,
         copies_available = LEAST(copies_available, $7),
         cover_url = $8
     WHERE id = $1
     RETURNING id, isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url, created_at`,
    [id, isbn, title, author, bookType, publishedYear, copiesTotal, coverUrl]
  );
  return rows[0] || null;
}

export async function deleteBook(id) {
  const { rows } = await pool.query(
    `DELETE FROM books WHERE id = $1 RETURNING id`,
    [id]
  );
  return rows[0] || null;
}