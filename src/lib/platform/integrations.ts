import crypto from 'crypto';
import { getSupabaseAdmin, isSupabaseConfigured } from '../db/store';
import { getDoc, platformStorageMode, updateDoc } from './store';
import type { ChannelId } from './schema';

export type IntegrationStatus = 'Connected' | 'Not Configured' | 'Configured (untested)' | 'Permission Required' | 'Disconnected' | 'Error';

export interface IntegrationDef {
  id: string;
  label: string;
  env: string[];
  permissions: string;
  setup: string;
  testable: boolean;
}

export const INTEGRATIONS: IntegrationDef[] = [
  { id: 'supabase', label: 'Supabase (current database)', env: ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'], permissions: 'Service role key (server only).', setup: 'Run supabase/migrations 001–010 in the Supabase SQL editor, then set the env vars in Vercel.', testable: true },
  { id: 'cloudflare', label: 'Cloudflare backend (Worker)', env: ['CLOUDFLARE_BACKEND_URL', 'CLOUDFLARE_BACKEND_TOKEN'], permissions: 'Worker deployed with D1 + R2 bindings.', setup: 'Follow cloudflare/README.md, deploy the Worker, then set its URL and shared token.', testable: true },
  { id: 'd1', label: 'Cloudflare D1 database', env: ['CLOUDFLARE_BACKEND_URL'], permissions: 'D1 binding "DB" on the Worker.', setup: 'npx wrangler d1 create alami-db, apply cloudflare/migrations.', testable: true },
  { id: 'r2', label: 'Cloudflare R2 storage', env: ['CLOUDFLARE_BACKEND_URL'], permissions: 'R2 binding "MEDIA" on the Worker.', setup: 'npx wrangler r2 bucket create alami-media.', testable: true },
  { id: 'gemini', label: 'Google Gemini API', env: ['GEMINI_API_KEY'], permissions: 'API key from Google AI Studio (set billing/quota limits there).', setup: 'Create a key at aistudio.google.com and add GEMINI_API_KEY in Vercel.', testable: true },
  { id: 'whatsapp', label: 'WhatsApp Cloud API', env: ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'whatsapp_business_messaging, whatsapp_business_management.', setup: 'Meta Developer app → WhatsApp → set webhook to /api/webhooks/meta with META_VERIFY_TOKEN.', testable: true },
  { id: 'instagram', label: 'Instagram Messaging', env: ['META_PAGE_TOKEN', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'instagram_basic, instagram_manage_messages (App Review).', setup: 'Link the Instagram professional account to the Facebook Page; subscribe webhook to /api/webhooks/meta.', testable: true },
  { id: 'messenger', label: 'Facebook Messenger', env: ['META_PAGE_TOKEN', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'pages_messaging (App Review).', setup: 'Subscribe the Page to the app webhook (/api/webhooks/meta).', testable: true },
  { id: 'payhere', label: 'PayHere', env: ['PAYHERE_MERCHANT_ID', 'PAYHERE_MERCHANT_SECRET'], permissions: 'Approved PayHere merchant account.', setup: 'Payment notifications must be verified server-side (md5sig). Not activated until approved.', testable: false },
  { id: 'airbnb', label: 'Airbnb', env: [], permissions: 'iCal export URL (Settings) or an approved channel manager.', setup: 'Add the Airbnb iCal URL in Settings → Channel sync.', testable: false },
  { id: 'bookingcom', label: 'Booking.com', env: [], permissions: 'iCal URL or connectivity partner.', setup: 'Add the Booking.com iCal URL in Settings → Channel sync.', testable: false },
  { id: 'agoda', label: 'Agoda', env: [], permissions: 'Agoda YCS iCal or channel manager.', setup: 'Use a channel manager (Beds24/Smoobu) for Agoda sync.', testable: false },
  { id: 'beds24', label: 'Beds24', env: ['BEDS24_API_KEY'], permissions: 'Beds24 API v2 token.', setup: 'Create an API token in Beds24 → Settings → Marketplace → API.', testable: false },
  { id: 'smoobu', label: 'Smoobu', env: ['SMOOBU_API_KEY'], permissions: 'Smoobu API key.', setup: 'Smoobu → Settings → API keys.', testable: false },
  { id: 'ga4', label: 'Google Analytics 4', env: [], permissions: 'GA4 Measurement ID.', setup: 'Add the G-XXXX ID in Marketing & SEO → Analytics.', testable: false },
  { id: 'gsc', label: 'Google Search Console', env: [], permissions: 'Site verification token.', setup: 'Add the verification token in Marketing & SEO → Analytics.', testable: false },
  { id: 'maps', label: 'Google Maps', env: [], permissions: 'Public Maps link.', setup: 'Add the Maps link in Settings or Marketing.', testable: false },
  { id: 'metapixel', label: 'Meta Pixel', env: [], permissions: 'Pixel ID.', setup: 'Add the Pixel ID in Marketing & SEO → Analytics.', testable: false },
  { id: 'email', label: 'Email provider (Resend)', env: ['RESEND_API_KEY', 'EMAIL_FROM'], permissions: 'Verified sending domain.', setup: 'Verify the domain in Resend and add RESEND_API_KEY.', testable: true },
];

function envSet(names: string[]): boolean {
  return names.length > 0 && names.every((n) => Boolean(process.env[n]));
}

export async function integrationStatuses() {
  const [cfg, marketing] = await Promise.all([getDoc('integrations'), getDoc('marketing')]);
  const a = marketing.analytics;
  const valueConfigured: Record<string, boolean> = {
    ga4: Boolean(a.ga4_id),
    gsc: Boolean(a.search_console_verification),
    metapixel: Boolean(a.meta_pixel_id),
    maps: Boolean(marketing.social.google_maps),
    airbnb: Boolean(marketing.social.airbnb),
    bookingcom: Boolean(marketing.social.bookingcom),
    agoda: Boolean(marketing.social.agoda),
  };
  return INTEGRATIONS.map((def) => {
    const configured = def.env.length ? envSet(def.env) : Boolean(valueConfigured[def.id]);
    const test = cfg.last_test[def.id];
    let status: IntegrationStatus = configured ? 'Configured (untested)' : 'Not Configured';
    if (configured && test) status = test.ok ? 'Connected' : /permission|scope|OAuth|190|10\b/i.test(test.message) ? 'Permission Required' : 'Error';
    if (!def.testable && configured) status = 'Configured (untested)';
    return {
      ...def,
      configured,
      status,
      enabled: cfg.enabled[def.id] ?? false,
      last_test: test || null,
      missing_env: def.env.filter((n) => !process.env[n]),
    };
  });
}

async function cfFetch(pathname: string) {
  const base = process.env.CLOUDFLARE_BACKEND_URL;
  if (!base) throw new Error('CLOUDFLARE_BACKEND_URL not set');
  const res = await fetch(`${base.replace(/\/$/, '')}${pathname}`, {
    headers: { authorization: `Bearer ${process.env.CLOUDFLARE_BACKEND_TOKEN || ''}` },
    signal: AbortSignal.timeout(8000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  return json as Record<string, unknown>;
}

export async function testIntegration(id: string): Promise<{ ok: boolean; message: string }> {
  let result: { ok: boolean; message: string };
  try {
    switch (id) {
      case 'supabase': {
        if (!isSupabaseConfigured()) throw new Error('Not configured');
        const sb = getSupabaseAdmin()!;
        const { error } = await sb.from('property_settings').select('id').limit(1);
        if (error) throw new Error(error.message);
        const docs = await sb.from('app_documents').select('key').limit(1);
        result = { ok: true, message: docs.error ? `Connected, but app_documents missing (run migration 010): ${docs.error.message}` : `Connected. Platform storage: ${platformStorageMode()}` };
        break;
      }
      case 'gemini': {
        const key = process.env.GEMINI_API_KEY;
        if (!key) throw new Error('GEMINI_API_KEY not set');
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(8000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
        result = { ok: true, message: 'API key accepted by Google.' };
        break;
      }
      case 'whatsapp': {
        const id2 = process.env.WHATSAPP_PHONE_NUMBER_ID;
        const res = await fetch(`https://graph.facebook.com/v21.0/${id2}?fields=display_phone_number,verified_name`, { headers: { authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` }, signal: AbortSignal.timeout(8000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
        result = { ok: true, message: `Number ${j.display_phone_number} (${j.verified_name})` };
        break;
      }
      case 'instagram':
      case 'messenger': {
        const res = await fetch('https://graph.facebook.com/v21.0/me?fields=id,name,instagram_business_account', { headers: { authorization: `Bearer ${process.env.META_PAGE_TOKEN}` }, signal: AbortSignal.timeout(8000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j?.error?.message || `HTTP ${res.status}`);
        if (id === 'instagram' && !j.instagram_business_account) throw new Error('Permission required: no Instagram business account linked to this Page token.');
        result = { ok: true, message: `Page: ${j.name}` };
        break;
      }
      case 'email': {
        const res = await fetch('https://api.resend.com/domains', { headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}` }, signal: AbortSignal.timeout(8000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j?.message || `HTTP ${res.status}`);
        result = { ok: true, message: 'Resend API key accepted.' };
        break;
      }
      case 'cloudflare':
      case 'd1':
      case 'r2': {
        const j = await cfFetch('/health');
        const part = id === 'cloudflare' ? true : Boolean((j as Record<string, unknown>)[id]);
        if (!part) throw new Error(`${id.toUpperCase()} binding not reported healthy by the Worker.`);
        result = { ok: true, message: `Worker healthy: ${JSON.stringify(j)}` };
        break;
      }
      default:
        throw new Error('This integration has no automatic test.');
    }
  } catch (err) {
    result = { ok: false, message: err instanceof Error ? err.message : 'Test failed' };
  }
  await updateDoc('integrations', (c) => {
    c.last_test[id] = { ...result, at: new Date().toISOString() };
  });
  return result;
}

/* ---------------- Outbound messaging ---------------- */

export async function sendChannelMessage(channel: ChannelId, to: string, text: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (channel === 'web') return { ok: true }; // delivered when the widget polls
    if (channel === 'whatsapp') {
      if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) return { ok: false, error: 'WhatsApp not configured' };
      const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text.slice(0, 4000) } }),
      });
      if (!res.ok) return { ok: false, error: (await res.json().catch(() => ({})))?.error?.message || `HTTP ${res.status}` };
      return { ok: true };
    }
    if (channel === 'instagram' || channel === 'messenger') {
      if (!process.env.META_PAGE_TOKEN) return { ok: false, error: 'Meta Page token not configured' };
      const res = await fetch('https://graph.facebook.com/v21.0/me/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authorization: `Bearer ${process.env.META_PAGE_TOKEN}` },
        body: JSON.stringify({ recipient: { id: to }, messaging_type: 'RESPONSE', message: { text: text.slice(0, 1000) } }),
      });
      if (!res.ok) return { ok: false, error: (await res.json().catch(() => ({})))?.error?.message || `HTTP ${res.status}` };
      return { ok: true };
    }
    return { ok: false, error: 'This channel can only be answered inside its own platform / channel manager.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Send failed' };
  }
}

export function verifyMetaSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !header?.startsWith('sha256=')) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const given = header.slice(7);
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(expected, 'hex'));
}
