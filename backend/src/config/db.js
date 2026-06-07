const mysql = require('mysql2/promise');
require('dotenv').config();

// A shared connection pool keeps DB access fast and avoids opening a new
// socket per request. All queries in the app go through this pool.
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'quicker_notes',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return DATETIME/TIMESTAMP columns as ISO-ish strings so the JSON we
  // send to the client is unambiguous and timezone-stable.
  dateStrings: true,
  charset: 'utf8mb4_unicode_ci',
});

/**
 * Verify the database is reachable on boot. Throws if the credentials or
 * host are wrong so the server fails loudly instead of on first request.
 */
async function assertConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

module.exports = { pool, assertConnection };
