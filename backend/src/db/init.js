/**
 * One-shot database initializer.
 *
 *   npm run db:init
 *
 * Connects to MySQL using the credentials in .env (but WITHOUT selecting a
 * database, so it can create one), then executes schema.sql. Safe to re-run —
 * every statement uses IF NOT EXISTS.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true, // schema.sql contains several statements
  });

  console.log('→ Connected to MySQL. Applying schema…');
  await connection.query(schema);
  await connection.end();
  console.log('✓ Database "quicker_notes" and tables are ready.');
}

main().catch((err) => {
  console.error('✗ Database init failed:', err.message);
  process.exit(1);
});
