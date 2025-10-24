import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

import { API_PREFIX, PORT } from './config.js';
import healthRoutes from './src/routes/healthRoutes.js';
import authRoutes from './src/routes/authRoutes.js';
import cloudRoutes from './src/routes/cloudRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));

// static client
app.use(express.static(path.join(__dirname, 'public')));

app.use(`${API_PREFIX}/health`, healthRoutes);
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/cloud`, cloudRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);

// error handler
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err);
  const code = err.status || 500;
  res.status(code).json({ error: err?.message || String(err), code });
});

app.listen(PORT, () => {
  console.log(`A2 API listening on :${PORT}${API_PREFIX}`);
});
