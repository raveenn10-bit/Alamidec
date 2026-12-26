import crypto from 'crypto';
import { getFullDatabase } from '../db/store';
import { storageMode, testStorage } from '../db/backend';
import { syncCalendars } from '../ical';
import { getDoc, updateDoc } from './store';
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
  { id: 'database', label: 'Database (bookings, settings, photos)', env: ['DATABASE_URL'], permissions: 'Any Postgres database. Neon through Vercel Storage is free.', setup: 'Vercel → project → Storage → Create Database → Neon → Connect, then redeploy. Tables are created automatically.', testable: true },
  { id: 'gemini', label: 'Google Gemini API', env: ['GEMINI_API_KEY'], permissions: 'API key from Google AI Studio (set billing/quota limits there).', setup: 'Create a key at aistudio.google.com and add GEMINI_API_KEY in Vercel.', testable: true },
  { id: 'whatsapp', label: 'WhatsApp Cloud API', env: ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'whatsapp_business_messaging, whatsapp_business_management.', setup: 'Meta Developer app → WhatsApp → set webhook to /api/webhooks/meta with META_VERIFY_TOKEN.', testable: true },
  { id: 'instagram', label: 'Instagram Messaging', env: ['META_PAGE_TOKEN', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'instagram_basic, instagram_manage_messages (App Review).', setup: 'Link the Instagram professional account to the Facebook Page; subscribe webhook to /api/webhooks/meta.', testable: true },
  { id: 'messenger', label: 'Facebook Messenger', env: ['META_PAGE_TOKEN', 'META_APP_SECRET', 'META_VERIFY_TOKEN'], permissions: 'pages_messaging (App Review).', setup: 'Subscribe the Page to the app webhook (/api/webhooks/meta).', testable: true },
  { id: 'airbnb', label: 'Airbnb calendar', env: [], permissions: 'The iCal export link of the listing.', setup: 'Airbnb → Calendar → Availability → Connect calendars. Paste the link in Settings & Security, and give Airbnb the villa calendar link shown in Availability.', testable: true },
  { id: 'bookingcom', label: 'Booking.com calendar', env: [], permissions: 'The iCal export link of the property.', setup: 'Booking.com extranet → Rates & Availability → Sync calendars. Paste the link in Settings & Security, and give Booking.com the villa calendar link shown in Availability.', testable: true },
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
  const [cfg, marketing, { property_settings: ps }] = await Promise.all([getDoc('integrations'), getDoc('marketing'), getFullDatabase()]);
  const a = marketing.analytics;
  const valueConfigured: Record<string, boolean> = {
    ga4: Boolean(a.ga4_id),
    gsc: Boolean(a.search_console_verification),
    metapixel: Boolean(a.meta_pixel_id),
    maps: Boolean(marketing.social.google_maps || ps.google_maps_url),
    airbnb: Boolean(ps.airbnb_ical_url),
    bookingcom: Boolean(ps.bookingcom_ical_url),
  };
  return INTEGRATIONS.map((def) => {
    const configured = def.id === 'database' ? storageMode() === 'postgres' : def.env.length ? envSet(def.env) : Boolean(valueConfigured[def.id]);
    const test = cfg.last_test[def.id];
    let status: IntegrationStatus = configured ? 'Configured (untested)' : 'Not Configured';
    if (configured && test) status = test.ok ? 'Connected' : /permission|scope|OAuth|190|10\b/i.test(test.message) ? 'Permission Required' : 'Error';
    if (!def.testable && configured) status = 'Connected';
    return {
      ...def,
      configured,
      status,
      last_test: test || null,
      missing_env: configured ? [] : def.env.filter((n) => !process.env[n]),
    };
  });
}

export async function testIntegration(id: string): Promise<{ ok: boolean; message: string }> {
  let result: { ok: boolean; message: string };
  try {
    switch (id) {
      case 'database':
        result = { ok: true, message: await testStorage() };
        break;
      case 'airbnb':
      case 'bookingcom': {
        const channel = id === 'airbnb' ? 'Airbnb' : 'Booking.com';
        const r = (await syncCalendars())[channel];
        if (!r) throw new Error(`No ${channel} calendar link saved in Settings & Security.`);
        result = { ok: r.ok, message: r.message };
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
