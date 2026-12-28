import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const schemaSql = await fs.readFile(path.resolve('db/schema.sql'), 'utf8');
  const seedSql = await fs.readFile(path.resolve('db/seed.sql'), 'utf8');

  await pool.query(schemaSql);
  await pool.query(seedSql);

  console.log('DB setup complete (schema + seed).');
  await pool.end();
}

run().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
