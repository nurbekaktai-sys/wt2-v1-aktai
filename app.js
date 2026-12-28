import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import pagesRoutes from './routes/pages.routes.js';
import itemsRoutes from './routes/items.routes.js';
import calculatorRoutes from './routes/calculator.routes.js';
import apiRoutes from './routes/api.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Order: parsers & static -> logger -> routes -> not-found -> error-handler
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(logger);

app.use('/', pagesRoutes);
app.use('/loans', itemsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;