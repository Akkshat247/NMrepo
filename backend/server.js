require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { assertConnection } = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const notesRoutes = require('./src/routes/notesRoutes');
const tagsRoutes = require('./src/routes/tagsRoutes');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// ─── Global middleware ──────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN === '*' || !process.env.CORS_ORIGIN
      ? true
      : process.env.CORS_ORIGIN.split(',').map((o) => o.trim()),
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Light rate limiting on auth to slow down brute-force attempts.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
});

// ─── Routes ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'quicker-notes' }));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/tags', tagsRoutes);

// ─── Error handling ─────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Boot ───────────────────────────────────────────────────
async function start() {
  try {
    await assertConnection();
    console.log('✓ Connected to PostgreSQL.');
  } catch (err) {
    console.error('✗ Could not connect to PostgreSQL:', err.message);
    console.error('  Check your .env credentials and that PostgreSQL is running.');
    process.exit(1);
  }

  // 0.0.0.0 so a physical phone running Expo can reach the API over LAN.
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Quicker Notes API listening on http://0.0.0.0:${PORT}`);
  });
}

start();
