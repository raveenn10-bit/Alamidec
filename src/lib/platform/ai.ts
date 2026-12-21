import { calculateServerPrice, diffNights, getColomboToday, isValidIsoDate, sanitizeText } from '../dates';
import { checkAvailabilityInDb, getFullDatabase, getSupabaseAdmin, isSupabaseConfigured, logNotification, mutateLocalDb } from '../db/store';
import { getDoc, getDocs, newId, updateDoc } from './store';
import { FACILITIES, NEARBY, roadEstimate } from '../nearby';
import type { AiSettings, ChannelId, Conversation, KbEntry } from './schema';

/* ---------------- Provider abstraction ---------------- */

interface ProviderPart {
  text?: string;
  functionCall?: { name: string; args: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
}
interface ProviderTurn {
  role: 'user' | 'model';
  parts: ProviderPart[];
}
interface ProviderTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}
interface AiProvider {
  id: string;
  generate(opts: {
    model: string;
    system: string;
    turns: ProviderTurn[];
    tools?: ProviderTool[];
    maxTokens: number;
  }): Promise<{ parts: ProviderPart[]; inputTokens: number; outputTokens: number }>;
}

export function aiKeyConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

const gemini: AiProvider = {
  id: 'gemini',
  async generate({ model, system, turns, tools, maxTokens }) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not configured on the server.');
    const safeModel = model.replace(/[^a-zA-Z0-9.\-_]/g, '') || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns,
          tools: tools?.length ? [{ functionDeclarations: tools }] : undefined,
          generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens },
        }),
        signal: AbortSignal.timeout(25_000),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || `Gemini error ${res.status}`);
    return {
      parts: json?.candidates?.[0]?.content?.parts || [],
      inputTokens: json?.usageMetadata?.promptTokenCount || 0,
      outputTokens: json?.usageMetadata?.candidatesTokenCount || 0,
    };
  },
};

const PROVIDERS: Record<string, AiProvider> = { gemini };

// Conservative cost estimate (USD per 1M tokens) for budget guarding only.
const COST_IN = 0.3;
const COST_OUT = 2.5;

/* ---------------- Knowledge & tools ---------------- */

async function buildKnowledge(): Promise<string> {
  const [kb, db] = await Promise.all([getDoc('knowledge_base'), getFullDatabase()]);
  const s = db.property_settings;
  const facts = [
    `Villa: ${s.brand_name}, ${s.address}. ${s.bedrooms} bedrooms, ${s.bathrooms} bathrooms, maximum ${s.max_guests} guests.`,
    `Check-in ${s.checkin_time}, check-out ${s.checkout_time} (timezone ${s.timezone}).`,
    `Minimum stay: ${s.min_stay_nights} night(s).`,
    s.google_maps_url ? `Google Maps: ${s.google_maps_url}` : '',
    `Booking page: /book. Contact page: /contact.`,
    db.website_content.booking_policy ? `Booking policy: ${db.website_content.booking_policy}` : '',
    db.website_content.cancellation_policy ? `Cancellation policy: ${db.website_content.cancellation_policy}` : '',
    ...db.amenities.filter((a) => a.is_active && a.is_verified).map((a) => `Amenity: ${a.title} — ${a.description}`),
    ...db.website_content.faqs.map((f) => `FAQ: ${f.question} → ${f.answer}`),
    `Facilities & experiences: ${FACILITIES.map((f) => f.label).join(', ')} (extras arranged on request; prices on request).`,
    ...NEARBY.map((p) => { const e = roadEstimate(p); return `Nearby (${p.category}): ${p.name} — ${p.note}, approx ${e.km} km / ${e.minutes} min drive. Map: ${p.maps}`; }),
  ].filter(Boolean);
  const approved = (kb as KbEntry[]).filter((e) => e.status === 'published');
  const kbText = approved.map((e) => `[${e.category}] ${e.title}: ${e.content}`).join('\n');
  return `${facts.join('\n')}\n${kbText}`.slice(0, 24_000);
}

const TOOLS: ProviderTool[] = [
  {
    name: 'check_availability',
    description: 'Check real villa availability and the approved price estimate for dates. Dates are YYYY-MM-DD.',
    parameters: {
      type: 'object',
      properties: {
        checkin: { type: 'string' },
        checkout: { type: 'string' },
        guests: { type: 'integer' },
        currency: { type: 'string', enum: ['USD', 'LKR'] },
      },
      required: ['checkin', 'checkout'],
    },
  },
  {
    name: 'create_booking_inquiry',
    description: 'Create a booking inquiry for the host to review. Use only after the guest has given name and email. This never confirms a booking.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        checkin: { type: 'string' },
        checkout: { type: 'string' },
        guests: { type: 'integer' },
        message: { type: 'string' },
      },
      required: ['name', 'email'],
    },
  },
];

async function runTool(name: string, args: Record<string, unknown>, conv: Conversation): Promise<Record<string, unknown>> {
  if (name === 'check_availability') {
    const checkin = String(args.checkin || '');
    const checkout = String(args.checkout || '');
    if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) return { error: 'Dates must be YYYY-MM-DD.' };
    const guests = Number(args.guests) || 2;
    conv.booking_interest = { checkin, checkout, guests };
    const db = await getFullDatabase();
    if (guests > db.property_settings.max_guests) return { available: false, reason: `Maximum ${db.property_settings.max_guests} guests.` };
    const avail = await checkAvailabilityInDb(checkin, checkout);
    const currency = args.currency === 'LKR' ? 'LKR' : 'USD';
    const price = calculateServerPrice(checkin, checkout, currency, db.property_settings, db.pricing_rules);
    return {
      available: avail.available,
      reason: avail.reason || null,
      nights: diffNights(checkin, checkout),
      price_estimate: price.inquiryOnly
        ? 'Rates are on request — the host will send an exact quote.'
        : { currency, total: price.totalAmount, nightly_average: price.nightlyAverage, advance: price.advanceAmount },
      booking_link: `/book?checkin=${checkin}&checkout=${checkout}&guests=${guests}`,
      note: 'Estimate only. Bookings are confirmed by the host after verification.',
    };
  }
  if (name === 'create_booking_inquiry') {
    const guestName = sanitizeText(args.name, 120);
    const email = sanitizeText(args.email, 160).toLowerCase();
    if (!guestName || !email.includes('@')) return { error: 'Need guest name and a valid email.' };
    const message = sanitizeText(
      `[AI concierge · ${conv.channel}] ${args.checkin || ''} → ${args.checkout || ''}, guests: ${args.guests || '?'}\n${args.message || ''}`,
      2000
    );
    const row = {
      inquiry_type: 'Booking Inquiry' as const,
      guest_name: guestName,
      guest_email: email,
      guest_phone: sanitizeText(args.phone, 40),
      subject: 'Booking inquiry via AI concierge',
      message,
      status: 'New' as const,
    };
    if (isSupabaseConfigured()) {
      await getSupabaseAdmin()!.from('inquiries').insert(row);
    } else {
      await mutateLocalDb('ai-concierge', 'inquiry_created', 'inquiry', (db) => {
        const now = new Date().toISOString();
        db.inquiries.unshift({ id: newId('inq-'), ...row, internal_notes: `Conversation ${conv.id}`, created_at: now, updated_at: now });
      });
    }
    conv.guest_name = conv.guest_name || guestName;
    conv.guest_contact = conv.guest_contact || email;
    await logNotification({ channel: 'admin', recipient: 'host', subject: `AI booking inquiry from ${guestName}`, status: 'logged', payload: { conversation: conv.id } }).catch(() => undefined);
    return { ok: true, message: 'Inquiry sent to the host. They will reply to confirm availability and price.' };
  }
  return { error: 'Unknown tool' };
}

/* ---------------- Engine ---------------- */

function inBusinessHours(s: AiSettings): boolean {
  const now = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return now >= s.business_hours_start && now <= s.business_hours_end;
}

export function detectEscalation(text: string, s: AiSettings): string | null {
  const t = text.toLowerCase();
  const hit = s.escalation_keywords.find((k) => k && t.includes(k.toLowerCase()));
  return hit ? `Guest message mentions “${hit}”` : null;
}

export interface ConciergeResult {
  reply: string | null;
  escalated: boolean;
  error?: string;
}

/**
 * Generate an AI reply for a conversation. Mutates `conv` (adds messages, flags).
 * Never throws: on failure it returns a safe handoff message.
 */
export async function generateConciergeReply(conv: Conversation, opts: { playground?: boolean; planner?: boolean } = {}): Promise<ConciergeResult> {
  const { ai_settings: s, feature_flags: flags } = await getDocs(['ai_settings', 'feature_flags']);
  const lastGuest = [...conv.messages].reverse().find((m) => m.role === 'guest');
  if (!lastGuest) return { reply: null, escalated: false };

  if (!opts.playground) {
    if (!s.enabled || !s.channels[conv.channel] || conv.ai_paused) return { reply: null, escalated: false };
    if (!inBusinessHours(s) && s.night_mode === 'off') return { reply: null, escalated: false };
  }

  const escalation = detectEscalation(lastGuest.text, s);
  if (escalation) {
    conv.escalated = true;
    conv.escalation_reason = escalation;
    conv.status = 'Needs human';
    conv.ai_paused = true;
    const reply = 'Thank you for letting us know. I have passed this to our host personally, and they will reply to you shortly.';
    if (!opts.playground) {
      await logNotification({ channel: 'admin', recipient: 'host', subject: `Escalation: ${conv.guest_name || conv.channel}`, status: 'logged', payload: { conversation: conv.id, reason: escalation } }).catch(() => undefined);
    }
    return { reply, escalated: true };
  }

  // Usage & budget guard
  const today = getColomboToday();
  const usage = await getDoc('ai_usage');
  const month = today.slice(0, 7);
  const dayCount = usage.day === today ? usage.day_count : 0;
  const monthCost = usage.month === month ? usage.month_cost_usd : 0;
  if (dayCount >= s.daily_message_limit || monthCost >= s.monthly_budget_usd) {
    return { reply: 'Thank you for your message — our host will reply to you personally very soon.', escalated: false, error: 'AI usage limit reached' };
  }

  const provider = PROVIDERS[s.provider] || gemini;
  const knowledge = await buildKnowledge();
  const planner = opts.planner && flags.ai_travel_planner
    ? 'You may also help plan honeymoon itineraries around Galle. Clearly label any travel times or prices as estimates and recommend confirming locally.'
    : '';
  const after = !inBusinessHours(s) && s.night_mode === 'ai_with_followup'
    ? 'It is outside business hours: mention the host will follow up in the morning for anything you cannot answer.'
    : '';
  const system = [
    `You are ${s.assistant_name}, the concierge of ALAMI Villas. Personality: ${s.personality}. Tone: ${s.tone}.`,
    s.system_instructions,
    `Reply in the guest's language when it is one of: ${s.languages.join(', ')}; otherwise English.`,
    `Keep replies under ${s.max_response_words} words. Today is ${today} (Asia/Colombo).`,
    'Use check_availability for any date or price question. Never state availability or prices without it. Never approve bookings, refunds, discounts or payments.',
    planner,
    after,
    '--- APPROVED VILLA KNOWLEDGE ---',
    knowledge,
  ].filter(Boolean).join('\n');

  const turns: ProviderTurn[] = conv.messages
    .filter((m) => m.role === 'guest' || m.role === 'ai' || m.role === 'staff')
    .slice(-Math.max(2, s.history_messages))
    .map((m) => ({ role: m.role === 'guest' ? 'user' : 'model', parts: [{ text: m.text }] }));
  while (turns.length && turns[0].role !== 'user') turns.shift();

  let inTok = 0;
  let outTok = 0;
  try {
    for (let step = 0; step < 4; step += 1) {
      const out = await provider.generate({ model: s.model, system, turns, tools: TOOLS, maxTokens: Math.max(256, s.max_response_words * 4) });
      inTok += out.inputTokens;
      outTok += out.outputTokens;
      const calls = out.parts.filter((p) => p.functionCall);
      if (!calls.length) {
        const text = out.parts.map((p) => p.text || '').join('').trim();
        await recordUsage(today, inTok, outTok, '');
        return { reply: text || 'Our host will reply to you shortly.', escalated: false };
      }
      turns.push({ role: 'model', parts: out.parts });
      const responses: ProviderPart[] = [];
      for (const c of calls) {
        const res = opts.playground && c.functionCall!.name === 'create_booking_inquiry'
          ? { ok: true, message: '(Playground) Inquiry NOT created.' }
          : await runTool(c.functionCall!.name, c.functionCall!.args || {}, conv);
        responses.push({ functionResponse: { name: c.functionCall!.name, response: res } });
      }
      turns.push({ role: 'user', parts: responses });
    }
    await recordUsage(today, inTok, outTok, '');
    return { reply: 'Our host will reply to you shortly.', escalated: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI error';
    await recordUsage(today, inTok, outTok, msg);
    return { reply: opts.playground ? null : 'Thank you — our host will reply to you personally very soon.', escalated: false, error: msg };
  }
}

async function recordUsage(today: string, inTok: number, outTok: number, error: string) {
  const month = today.slice(0, 7);
  await updateDoc('ai_usage', (u) => {
    if (u.day !== today) { u.day = today; u.day_count = 0; }
    if (u.month !== month) { u.month = month; u.month_count = 0; u.month_cost_usd = 0; }
    u.day_count += 1;
    u.month_count += 1;
    u.month_cost_usd = Math.round((u.month_cost_usd + (inTok * COST_IN + outTok * COST_OUT) / 1_000_000) * 10000) / 10000;
    u.last_error = error;
  });
}

/* ---------------- Conversation helpers ---------------- */

export function blankConversation(channel: ChannelId, externalId: string, name = '', contact = ''): Conversation {
  const now = new Date().toISOString();
  return {
    id: newId('cv-'),
    channel,
    external_id: externalId,
    guest_name: name,
    guest_contact: contact,
    language: '',
    status: 'Open',
    ai_paused: false,
    escalated: false,
    escalation_reason: '',
    assigned_to: '',
    internal_notes: '',
    unread: 0,
    booking_interest: null,
    messages: [],
    created_at: now,
    last_activity: now,
  };
}

const MAX_MESSAGES = 200;
const MAX_CONVERSATIONS = 500;

/** Append a guest message, run AI, persist. Returns AI reply text (if any). */
export async function handleInboundMessage(input: {
  channel: ChannelId;
  externalId: string;
  text: string;
  name?: string;
  contact?: string;
  planner?: boolean;
}): Promise<{ conversation: Conversation; reply: string | null }> {
  const text = sanitizeText(input.text, 2000);
  const existing = (await getDoc('conversations')).find((c) => c.channel === input.channel && c.external_id === input.externalId);
  const conv = existing ? { ...existing, messages: [...existing.messages] } : blankConversation(input.channel, input.externalId, input.name, input.contact);
  const now = new Date().toISOString();
  conv.messages.push({ id: newId('m-'), role: 'guest', text, at: now });
  conv.unread += 1;
  conv.last_activity = now;
  if (conv.status === 'Closed' || conv.status === 'Waiting guest') conv.status = 'Open';
  if (input.name && !conv.guest_name) conv.guest_name = input.name;

  const result = await generateConciergeReply(conv, { planner: input.planner });
  if (result.reply) {
    conv.messages.push({ id: newId('m-'), role: 'ai', text: result.reply, at: new Date().toISOString() });
  }
  if (result.error) conv.messages.push({ id: newId('m-'), role: 'system', text: `AI: ${result.error}`, at: new Date().toISOString() });
  conv.messages = conv.messages.slice(-MAX_MESSAGES);

  await updateDoc('conversations', (list) => {
    const idx = list.findIndex((c) => c.id === conv.id);
    if (idx >= 0) list[idx] = conv;
    else list.unshift(conv);
    list.sort((a, b) => b.last_activity.localeCompare(a.last_activity));
    list.splice(MAX_CONVERSATIONS);
  });
  return { conversation: conv, reply: result.reply };
}
