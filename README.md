# Telegrapher Digital Asset Portal

English responsive PDF resource portal and admin. Target: https://files.telegrapher.com.

## Setup
1. Import this repository in Vercel (Next.js). Configure public Vercel Blob and Neon PostgreSQL for this project.
2. Set DATABASE_URL, BLOB_READ_WRITE_TOKEN, NEXTAUTH_SECRET (strong random secret), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_EMAILS (comma separated approved addresses), EDITOR_EMAILS, NEXTAUTH_URL and PUBLIC_BASE_URL in production. Never commit secrets.
3. In Google Cloud OAuth configure the exact callback https://files.telegrapher.com/api/auth/callback/google and approved users. Initialize db/schema.sql using the Neon SQL editor or npm run db:setup with DATABASE_URL.
4. Attach files.telegrapher.com to the existing Vercel project; set only the recommended CNAME in GoDaddy.
5. Deploy and verify: anonymous /admin denies access, allowlisted Google account can sign in, upload a PDF, publish version, scan QR, replace version, unpublish, verify stable URL and direct URL caveat.

## Scope and limits
MVP supports public PDFs up to 50 MB, server-authorized direct Blob uploads, allowlisted Google sign-in, permanent slug, version history/publish/rollback, QR PNG/SVG, total link visits, audit records. Admin/editor roles both manage files; user provisioning is via env allowlist. Link visits are not confirmed downloads. Public blob files are accessible by their direct URL even when unpublished; never upload confidential material. File-type validation is not malware scanning. Configure security monitoring, storage cleanup, backups, rate limits and review dependencies before production use. No production services or credentials are assumed.

Local: npm install; npm run dev; npm run build. 
