# ALAMI Villas — Cloudflare backend (prepared, not deployed)

Nothing here is live. Vercel + the existing backend keep running until the owner approves.

## Create resources (free tier is enough for this villa)
```bash
cd cloudflare
npx wrangler login
npx wrangler d1 create alami-db              # copy database_id into wrangler.jsonc
npx wrangler r2 bucket create alami-media
npx wrangler d1 migrations apply alami-db --remote
npx wrangler secret put BACKEND_TOKEN        # long random string
npx wrangler deploy
```
Then in Vercel set `CLOUDFLARE_BACKEND_URL` (the workers.dev URL) and `CLOUDFLARE_BACKEND_TOKEN` (same token) and press **Test connection** in Admin → Integrations.

Permissions needed on the API token: Workers Scripts:Edit, D1:Edit, R2:Edit (account scope).

## Backup / restore
`npx wrangler d1 export alami-db --remote --output backup.sql` · restore with `npx wrangler d1 execute alami-db --remote --file backup.sql`. D1 Time Travel also allows point-in-time restore (30 days).

## Notes
- Bookings use one row per night with `UNIQUE(night)` inside a D1 batch → no double bookings. KV is never used for availability.
- Do not change DNS or move the domain without approval.
