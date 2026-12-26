# ALAMI Villas: how the admin panel works

## Storage
Everything (bookings, guests, settings, uploaded photos) goes through `src/lib/db/backend.ts`.
- `DATABASE_URL` or `POSTGRES_URL` set: Postgres. Two tables (`alami_records`, `alami_media`) are created automatically.
- Not set on Vercel: temporary files in /tmp. **Data is lost.** The admin panel shows a red warning.

Set up: Vercel → project → Storage → Create Database → Neon → Connect → Redeploy. Check `/api/health`: `durable` must be `true`.
Backup: Admin → Settings & Security → Download Database Backup.

## Airbnb / Booking.com
Two-way iCal. Their links go in Settings & Security; the villa's own link is in Availability.
Holds refresh when the admin panel or booking page is used (at most every 15–30 minutes, 5 before a booking is accepted) and with "Sync now".

## Services that need an account
Gemini (`GEMINI_API_KEY`) for AI replies · Resend (`RESEND_API_KEY`, `EMAIL_FROM`) for e-mail · Meta (`META_*`, `WHATSAPP_*`) for WhatsApp, Instagram, Messenger.
Online card payment is not built; payments are recorded by hand.

## Photos
Repo photos are resized at build (`scripts/resize-images.mjs`). Uploaded photos are resized on upload and stored in the database.
