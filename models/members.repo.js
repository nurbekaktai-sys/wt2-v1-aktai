import pool from '../db/pool.js';

export async function listMembers({ limit = 20, offset = 0 } = {}) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, student_id, created_at
     FROM members
     ORDER BY created_at DESC, full_name ASC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

export async function getMemberById(id) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email, student_id, created_at
     FROM members WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function createMember({ fullName, email, studentId = null }) {
  const { rows } = await pool.query(
    `INSERT INTO members (full_name, email, student_id)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email, student_id, created_at`,
    [fullName, email, studentId]
  );
  return rows[0];
}