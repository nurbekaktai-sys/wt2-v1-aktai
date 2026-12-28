import 'dotenv/config';
import express from 'express';
import pool from './db/pool.js';
import booksRoutes from './routes/books.routes.js';
import membersRoutes from './routes/members.routes.js';
import loansRoutes from './routes/loans.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import externalRoutes from './routes/external.routes.js';

const app = express();
app.use(express.json());

app.get('/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    next(err);
  }
});

app.use('/api/books', booksRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/loans', loansRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/external', externalRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.code || err.status || 'ERR', err.message);

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Duplicate record' });
  }
  if (err.code === '23503') {
    const status = req.method === 'DELETE' ? 409 : 400;
    const message = status === 409 ? 'Cannot delete referenced record' : 'Referenced record does not exist';
    return res.status(status).json({ error: message });
  }
  if (err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input data' });
  }

  res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received, closing server and DB pool...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));