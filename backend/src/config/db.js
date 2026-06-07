const { Pool, types } = require('pg');
require('dotenv').config();

// Return TIMESTAMP columns as their raw strings ("YYYY-MM-DD HH:MM:SS[.ffffff]")
// instead of JS Date objects, so the JSON we send the client is timezone-stable
// and the frontend's date parser (utils/date.js) sees the same shape it did
// under MySQL. 1114 = OID for `timestamp without time zone`.
types.setTypeParser(1114, (value) => value);

// A shared connection pool keeps DB access fast and avoids opening a new
// socket per request. All queries in the app go through this pool.
const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'quicker_notes',
  max: 10,
});

/**
 * Verify the database is reachable on boot. Throws if the credentials or
 * host are wrong so the server fails loudly instead of on first request.
 */
async function assertConnection() {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
}

module.exports = { pool, assertConnection };
