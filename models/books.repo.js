import pool from '../db/pool.js';

export async function listBooks({ q, bookType, limit = 20, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(`(title ILIKE $${idx} OR author ILIKE $${idx} OR isbn ILIKE $${idx})`);
  }

  if (bookType) {
    params.push(bookType);
    conditions.push(`book_type = $${params.length}`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit, offset);

  const sql = `
    SELECT id, isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url, created_at
    FROM books
    ${whereSql}
    ORDER BY created_at DESC, title ASC
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;

  const { rows } = await pool.query(sql, params);
  return rows;
}

export async function getBookById(id) {
  const { rows } = await pool.query(
    `SELECT id, isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url, created_at
     FROM books WHERE id = $1`,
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

export async function updateBook(id, { title, author, bookType, publishedYear, copiesTotal, coverUrl }) {
  const { rows } = await pool.query(
    `UPDATE books
     SET title = COALESCE($2, title),
         author = COALESCE($3, author),
         book_type = COALESCE($4, book_type),
         published_year = COALESCE($5, published_year),
         copies_total = COALESCE($6, copies_total),
         copies_available = CASE
           WHEN $6 IS NULL THEN copies_available
           ELSE LEAST(copies_available, $6)
         END,
         cover_url = COALESCE($7, cover_url)
     WHERE id = $1
     RETURNING id, isbn, title, author, book_type, published_year, copies_total, copies_available, cover_url, created_at`,
    [id, title ?? null, author ?? null, bookType ?? null, publishedYear ?? null, copiesTotal ?? null, coverUrl ?? null]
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