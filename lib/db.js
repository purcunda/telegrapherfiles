import {neon} from '@neondatabase/serverless';
export function db(){if(!process.env.DATABASE_URL) throw new Error('Database not configured');return neon(process.env.DATABASE_URL)}
export function ready(){return !!(process.env.DATABASE_URL && process.env.BLOB_READ_WRITE_TOKEN && process.env.NEXTAUTH_SECRET && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.ADMIN_EMAILS)}
export const baseUrl=()=>process.env.PUBLIC_BASE_URL || 'https://files.telegrapher.com';
export const validSlug=s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(s) && !['admin','login','api','favicon','robots','privacy','q','qr','language','sitemap'].includes(s);
