import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

if (process.argv.includes('--production-only') && process.env.VERCEL_ENV !== 'production') {
  console.log('Skipping automatic production database initialization.');
  process.exit(0);
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
const sql = neon(process.env.DATABASE_URL);
const statements = (await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')).split(';').map(s => s.trim()).filter(Boolean);
try {
  await sql.transaction(statements.map(statement => sql.query(statement)));
  console.log('Database schema ready: assets, versions, audit_log, visit_events, analytics, campaigns, approvals, document index and managed editors.');
} catch {
  console.error('Database initialization failed. Check the Neon connection and schema permissions.');
  process.exit(1);
}
