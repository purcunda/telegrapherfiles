# Telegrapher Digital Asset Portal

Target domain: https://files.telegrapher.com

Initial Next.js application scaffold. This is not yet a production file manager.

## Local development

```sh
npm install
npm run dev
npm run build
```

## Implementation plan

- English responsive public portal and protected marketing admin.
- Vercel Blob client uploads authorized on the server; validate type, size and upload ownership.
- Neon PostgreSQL for assets, immutable versions, active publication pointers and audit records.
- Auth.js with approved identity provider and explicit admin/editor roles. Fail closed on missing credentials.
- Stable public slug links, temporary non-cacheable redirects, QR export PNG/SVG.
- Publication controls, version rollback and link-visit analytics (not verified downloads).
- Public storage only for intentionally public materials; use private storage if revocation or confidentiality is required.
- Configure secrets in Vercel only; never commit secrets.
- Add custom subdomain to the Vercel project, then configure only the required CNAME in external DNS.

No storage, authentication or live deployment has been configured yet.
