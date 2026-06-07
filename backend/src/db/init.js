/**
 * One-shot database initializer.
 *
 *   npm run db:init
 *
 * Connects to PostgreSQL's maintenance `postgres` database to create the
 * `quicker_notes` database if it doesn't exist, then connects to it and applies
 * schema.sql. Safe to re-run — tables use IF NOT EXISTS and the trigger is
 * recreated each time.
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();

const DB_NAME = process.env.DB_NAME || 'quicker_notes';

const baseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
};

async function ensureDatabase() {
  // Connect to the maintenance DB so we can issue CREATE DATABASE.
  const admin = new Client({ ...baseConfig, database: 'postgres' });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
    if (rowCount === 0) {
      // CREATE DATABASE can't be parameterized or run inside a transaction.
      // The name comes from our own config, not user input.
      await admin.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`→ Created database "${DB_NAME}".`);
    } else {
      console.log(`→ Database "${DB_NAME}" already exists.`);
    }
  } finally {
    await admin.end();
  }
}

async function applySchema() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const client = new Client({ ...baseConfig, database: DB_NAME });
  await client.connect();
  try {
    console.log('→ Connected to PostgreSQL. Applying schema…');
    await client.query(schema); // schema.sql contains several statements
  } finally {
    await client.end();
  }
}

async function main() {
  await ensureDatabase();
  await applySchema();
  console.log(`✓ Database "${DB_NAME}" and tables are ready.`);
}

main().catch((err) => {
  console.error('✗ Database init failed:', err.message);
  process.exit(1);
});
