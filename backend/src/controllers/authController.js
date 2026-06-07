const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { signToken } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Shape a DB user row into the public JSON we return to clients. */
function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at };
}

/**
 * POST /api/auth/signup
 * Body: { name, email, password }
 */
async function signup(req, res) {
  let { name, email, password } = req.body || {};

  name = (name || '').trim();
  email = (email || '').trim().toLowerCase();

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  // Reject duplicates up front for a friendly message (the UNIQUE index is
  // the real guard against races).
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    const user = rows[0];
    const token = signToken(user.id);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    throw err;
  }
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
async function login(req, res) {
  let { email, password } = req.body || {};
  email = (email || '').trim().toLowerCase();

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];

  // Use a generic message so we don't reveal which accounts exist.
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = signToken(user.id);
  return res.json({ token, user: publicUser(user) });
}

/**
 * GET /api/auth/me  (requires auth)
 * Returns the current user — handy for restoring a session on app launch.
 */
async function me(req, res) {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user: publicUser(rows[0]) });
}

module.exports = { signup, login, me };
