# ALAMI Villas platform upgrade — delivery notes

## New admin modules
AI Inbox · AI Concierge (settings, knowledge base, channels, playground) · Marketing & SEO (analytics from real records, social links, per-page SEO, tracking IDs, indexing, redirects) · Policies & Brand (draft/preview/publish/revision pages + brand) · Integrations (real tests, no fake "Connected") · Onboarding Checklist · Phase 2 Features (flags OFF, experiences, loyalty, translations with approval) · Privacy & Consent (export/erase, consent log) · Project (owner/developer only; historical quotes, payments, PDF print).

## Public website
Cookie consent (trackers load only after consent) · GA4/GTM/Meta Pixel/Cloudflare beacon · conversion events (booking_inquiry, contact_form, whatsapp_click) · AI chat widget (only when AI enabled + GEMINI_API_KEY) · per-page SEO overrides · Search Console verification · dynamic robots/sitemap · structured data incl. social sameAs and amenities · /legal/* pages · admin redirects · social links from admin.

## Storage
Platform modules use Supabase table `app_documents` (run `supabase/migrations/010_platform_documents.sql`). Without Supabase, Vercel keeps data only in /tmp (NOT durable) — Integrations shows this.

## Environment variables
See `.env.example` (GEMINI_API_KEY, META_*, WHATSAPP_*, CLOUDFLARE_BACKEND_*, PAYHERE_*, BEDS24/SMOOBU).

## Needs client approval / external access
Gemini key + budget · Meta app review (Instagram/Messenger) and WhatsApp number · PayHere merchant · channel manager (Airbnb/Booking.com/Agoda messaging is only possible through one) · Cloudflare account · enabling any Phase 2 flag · publishing policy texts.

## Known limitations
Media library uses the existing Gallery upload (Supabase Storage); R2 upload is prepared in the Worker. Dynamic pricing beyond existing rules, loyalty code redemption at checkout and the public language switcher are flag-gated foundations. Turnstile not wired (rate limits + AI daily/monthly caps instead). Breadcrumb JSON-LD only on /legal pages.

## Estimated running costs
Vercel Hobby + Supabase free + Cloudflare free: LKR 0. Gemini 2.5 Flash for a single villa: typically under USD 2–5/month (capped by the monthly limit setting). WhatsApp Cloud API: service conversations free, others per Meta pricing.

## Rollback
`git revert` the platform commit (or redeploy the previous Vercel deployment). New tables are additive; nothing existing was removed.
