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
  const queries = statements.map(statement => sql.query(statement));
  // Match only the original crops and seeded portrait so later admin uploads take precedence.
  for (const [slug, portrait, originalHash] of [
    ['name', 'ozlem', '43d88bebbe72e57f9a6f7a0e56bfbcda'],
    ['erce', 'erce', 'e5e821c338c5abc2662ee5354344cee6'],
  ]) {
    const file = new URL(`../db/portraits/${portrait}.webp`, import.meta.url);
    const photo = 'data:image/webp;base64,' + await readFile(file, 'base64');
    queries.push(sql`UPDATE contact_cards SET photo=${photo}
      WHERE slug=${slug} AND (md5(photo)=${originalHash} OR (slug='erce' AND photo='/erce.webp'))`);
  }
  await sql.transaction(queries);
  console.log('Database schema ready: assets, versions, audit_log, visit_events, analytics, campaigns, approvals, document index and managed editors.');
} catch {
  console.error('Database initialization failed. Check the Neon connection and schema permissions.');
  process.exit(1);
}
