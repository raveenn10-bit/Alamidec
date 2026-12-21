import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createInitialSeed } from './seed';
import { hashPassword } from '../auth';
import {
  calculateServerPrice,
  datesOverlap,
  diffNights,
  generateBookingRef,
  getColomboToday,
  isValidIsoDate,
  sanitizeText,
} from '../dates';
import type {
  AlamiDatabase,
  Amenity,
  AvailabilityBlock,
  Booking,
  BookingSource,
  BookingStatus,
  CurrencyCode,
  Experience,
  GalleryAsset,
  Guest,
  Inquiry,
  InquiryStatus,
  Payment,
  PaymentStatus,
  PricingRule,
  PropertySettings,
  WebsiteContent,
} from '../types';

// Vercel's filesystem is read-only except /tmp. Without Supabase the site still renders
// from a seeded /tmp copy, but data there is NOT durable — configure Supabase for production.
const DB_DIR = process.env.VERCEL ? path.join('/tmp', 'alami-data') : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'alami.db.json');

// Process-wide async mutex to serialize atomic writes and prevent concurrent double bookings
let lockQueue: Promise<void> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = lockQueue.then(fn, fn);
  lockQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('http')
  );
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

function readLocalDb(): AlamiDatabase {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    const initEmail = process.env.ADMIN_DEFAULT_EMAIL || 'owner@alamivillas.com';
    const initPass = process.env.ADMIN_INITIAL_PASSWORD;
    if (initPass && initPass.length >= 8) {
      const now = new Date().toISOString();
      seed.admin_users.push({
        id: crypto.randomUUID(),
        email: initEmail.toLowerCase(),
        full_name: 'Villa Owner',
        role: 'owner',
        password_hash: hashPassword(initPass),
        is_active: true,
        last_login_at: null,
        created_at: now,
        updated_at: now,
      });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw) as AlamiDatabase;
}

function writeLocalDb(db: AlamiDatabase): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

/** Overlay social links managed in Marketing & SEO onto the property settings. */
async function overlaySocial<T extends { settings: PropertySettings }>(data: T): Promise<T> {
  try {
    const { getDoc } = await import('../platform/store');
    const m = await getDoc('marketing');
    const s = { ...data.settings };
    if (m.social.instagram) s.instagram_url = m.social.instagram;
    if (m.social.google_maps) s.google_maps_url = m.social.google_maps;
    if (m.social.whatsapp) s.whatsapp_number = m.social.whatsapp.replace(/[^\d]/g, '');
    return { ...data, settings: s };
  } catch {
    return data;
  }
}

export async function getPublicSiteData() {
  return overlaySocial(await loadPublicSiteData());
}

async function loadPublicSiteData() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const [settingsRes, contentRes, amenitiesRes, expRes, galleryRes] = await Promise.all([
      sb.from('property_settings').select('*').eq('id', 1).single(),
      sb.from('website_content').select('*').eq('id', 1).single(),
      sb.from('amenities').select('*').eq('is_active', true).order('sort_order'),
      sb.from('experiences').select('*').eq('is_active', true).order('sort_order'),
      sb.from('gallery_assets').select('*').order('sort_order'),
    ]);
    const seed = createInitialSeed();
    return {
      settings: (settingsRes.data as PropertySettings) || seed.property_settings,
      content: (contentRes.data as WebsiteContent) || seed.website_content,
      amenities: (amenitiesRes.data as Amenity[])?.length ? (amenitiesRes.data as Amenity[]) : seed.amenities,
      experiences: (expRes.data as Experience[])?.length ? (expRes.data as Experience[]) : seed.experiences,
      gallery: (galleryRes.data as GalleryAsset[])?.length ? (galleryRes.data as GalleryAsset[]) : seed.gallery_assets,
    };
  }

  const db = readLocalDb();
  return {
    settings: db.property_settings,
    content: db.website_content,
    amenities: db.amenities.filter((a) => a.is_active).sort((a, b) => a.sort_order - b.sort_order),
    experiences: db.experiences.filter((e) => e.is_active).sort((a, b) => a.sort_order - b.sort_order),
    gallery: [...db.gallery_assets].sort((a, b) => a.sort_order - b.sort_order),
  };
}

export async function getFullDatabase(): Promise<AlamiDatabase> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const [
      adminUsers,
      settings,
      content,
      amenities,
      experiences,
      guests,
      bookings,
      blocks,
      rules,
      payments,
      gallery,
      inquiries,
      notifLogs,
      auditLogs,
    ] = await Promise.all([
      sb.from('admin_users').select('*'),
      sb.from('property_settings').select('*').eq('id', 1).single(),
      sb.from('website_content').select('*').eq('id', 1).single(),
      sb.from('amenities').select('*').order('sort_order'),
      sb.from('experiences').select('*').order('sort_order'),
      sb.from('guests').select('*').order('created_at', { ascending: false }),
      sb.from('bookings').select('*').order('created_at', { ascending: false }),
      sb.from('availability_blocks').select('*').order('start_date'),
      sb.from('pricing_rules').select('*').order('start_date'),
      sb.from('payments').select('*').order('payment_date', { ascending: false }),
      sb.from('gallery_assets').select('*').order('sort_order'),
      sb.from('inquiries').select('*').order('created_at', { ascending: false }),
      sb.from('notification_logs').select('*').order('created_at', { ascending: false }).limit(100),
      sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);
    const seed = createInitialSeed();
    return {
      admin_users: (adminUsers.data as AlamiDatabase['admin_users']) || [],
      property_settings: (settings.data as PropertySettings) || seed.property_settings,
      website_content: (content.data as WebsiteContent) || seed.website_content,
      amenities: (amenities.data as Amenity[]) || seed.amenities,
      experiences: (experiences.data as Experience[]) || seed.experiences,
      guests: (guests.data as Guest[]) || [],
      bookings: (bookings.data as Booking[]) || [],
      availability_blocks: (blocks.data as AvailabilityBlock[]) || [],
      pricing_rules: (rules.data as PricingRule[]) || [],
      payments: (payments.data as Payment[]) || [],
      gallery_assets: (gallery.data as GalleryAsset[]) || seed.gallery_assets,
      inquiries: (inquiries.data as Inquiry[]) || [],
      notification_logs: (notifLogs.data as AlamiDatabase['notification_logs']) || [],
      audit_logs: (auditLogs.data as AlamiDatabase['audit_logs']) || [],
    };
  }
  return readLocalDb();
}

export async function getUnavailableRanges(): Promise<
  Array<{ start_date: string; end_date: string; kind: 'booking' | 'block' }>
> {
  const db = await getFullDatabase();
  const occupiedStatuses: BookingStatus[] = ['Confirmed', 'Checked In'];
  const bookingRanges = db.bookings
    .filter((b) => occupiedStatuses.includes(b.status))
    .map((b) => ({
      start_date: b.checkin_date,
      end_date: b.checkout_date,
      kind: 'booking' as const,
    }));
  const blockRanges = db.availability_blocks.map((bl) => ({
    start_date: bl.start_date,
    end_date: bl.end_date,
    kind: 'block' as const,
  }));
  return [...bookingRanges, ...blockRanges];
}

export const MAX_VILLA_GUESTS = 4;

export async function checkAvailabilityInDb(
  checkin: string,
  checkout: string,
  excludeBookingId?: string,
  allowPast = false
): Promise<{ available: boolean; reason?: string }> {
  const today = getColomboToday();
  if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) {
    return { available: false, reason: 'Invalid date format.' };
  }
  if (checkin < today && !allowPast) {
    return { available: false, reason: 'Check-in date cannot be in the past.' };
  }
  if (checkout <= checkin) {
    return { available: false, reason: 'Check-out date must be after check-in date.' };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data, error } = await sb.rpc('check_villa_availability', {
      p_checkin: checkin,
      p_checkout: checkout,
      p_exclude_booking_id: excludeBookingId || null,
    });
    if (error) {
      return { available: false, reason: error.message };
    }
    return data
      ? { available: true }
      : { available: false, reason: 'Selected dates overlap with an existing confirmed reservation or blocked period.' };
  }

  const db = readLocalDb();
  const occupied: BookingStatus[] = ['Confirmed', 'Checked In'];
  const conflictBooking = db.bookings.find(
    (b) =>
      occupied.includes(b.status) &&
      b.id !== excludeBookingId &&
      datesOverlap(checkin, checkout, b.checkin_date, b.checkout_date)
  );
  if (conflictBooking) {
    return {
      available: false,
      reason: 'Selected dates overlap with an existing confirmed reservation.',
    };
  }
  const conflictBlock = db.availability_blocks.find((bl) =>
    datesOverlap(checkin, checkout, bl.start_date, bl.end_date)
  );
  if (conflictBlock) {
    return {
      available: false,
      reason: 'Selected dates are currently blocked on the villa calendar.',
    };
  }
  return { available: true };
}

export interface CreateBookingInput {
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_country: string;
  checkin_date: string;
  checkout_date: string;
  guests_count: number;
  currency?: CurrencyCode;
  special_requests?: string;
  internal_notes?: string;
  policy_accepted?: boolean;
  source?: BookingSource;
  status?: BookingStatus;
  actor_email?: string;
}

export async function createBookingAtomic(
  input: CreateBookingInput
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string; status: number }> {
  return withLock(async () => {
    const db = await getFullDatabase();
    const settings = db.property_settings;

    const checkin = input.checkin_date;
    const checkout = input.checkout_date;
    const guestsCount = Number(input.guests_count);
    const today = getColomboToday();

    if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) {
      return { ok: false, error: 'Please provide valid check-in and check-out dates.', status: 400 };
    }
    if (checkin < today) {
      return { ok: false, error: 'Check-in date cannot be in the past.', status: 400 };
    }
    if (checkout <= checkin) {
      return { ok: false, error: 'Check-out date must be after check-in date.', status: 400 };
    }
    if (!Number.isInteger(guestsCount) || guestsCount < 1 || guestsCount > Math.min(settings.max_guests, MAX_VILLA_GUESTS)) {
      return {
        ok: false,
        error: `Guest count must be between 1 and ${settings.max_guests}.`,
        status: 400,
      };
    }

    const guestName = sanitizeText(input.guest_name, 120);
    const guestEmail = sanitizeText(input.guest_email, 160).toLowerCase();
    const guestPhone = sanitizeText(input.guest_phone, 40);
    const guestCountry = sanitizeText(input.guest_country, 80);

    if (!guestName || !guestEmail || !guestEmail.includes('@') || !guestPhone) {
      return {
        ok: false,
        error: 'Guest name, valid email address, and telephone/WhatsApp number are required.',
        status: 400,
      };
    }

    if (input.source !== 'Manual' && !input.policy_accepted) {
      return { ok: false, error: 'Please accept the villa booking policy to continue.', status: 400 };
    }

    const nights = diffNights(checkin, checkout);
    const currency: CurrencyCode = input.currency || settings.default_currency || 'USD';
    const pricing = calculateServerPrice(checkin, checkout, currency, settings, db.pricing_rules);

    if (nights < pricing.minStayRequired && input.source !== 'Manual') {
      return {
        ok: false,
        error: `Minimum stay for the selected dates is ${pricing.minStayRequired} night(s).`,
        status: 400,
      };
    }

    const avail = await checkAvailabilityInDb(checkin, checkout);
    if (!avail.available) {
      return { ok: false, error: avail.reason || 'Dates unavailable.', status: 409 };
    }

    const now = new Date().toISOString();
    const desiredStatus: BookingStatus = input.status || 'Pending';

    // Upsert guest profile
    let guestId: string | null = null;
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const existingGuest = db.guests.find((g) => g.email.toLowerCase() === guestEmail);
      if (existingGuest) {
        guestId = existingGuest.id;
      } else {
        const { data: gData } = await sb
          .from('guests')
          .insert({
            full_name: guestName,
            email: guestEmail,
            phone: guestPhone,
            whatsapp: guestPhone,
            country: guestCountry,
            notes: '',
          })
          .select('id')
          .single();
        guestId = gData?.id || null;
      }

      const { data: bData, error: bErr } = await sb
        .from('bookings')
        .insert({
          booking_ref: generateBookingRef(),
          guest_id: guestId,
          guest_name: guestName,
          guest_email: guestEmail,
          guest_phone: guestPhone,
          guest_country: guestCountry,
          checkin_date: checkin,
          checkout_date: checkout,
          nights,
          guests_count: guestsCount,
          status: desiredStatus,
          source: input.source || 'Website',
          currency,
          total_amount: pricing.inquiryOnly ? null : pricing.totalAmount,
          advance_amount: 0,
          payment_status: 'Unpaid',
          special_requests: sanitizeText(input.special_requests, 1000),
          internal_notes: sanitizeText(input.internal_notes, 1000),
          policy_accepted: Boolean(input.policy_accepted ?? true),
        })
        .select('*')
        .single();

      if (bErr || !bData) {
        return { ok: false, error: bErr?.message || 'Failed to create booking.', status: 500 };
      }
      return { ok: true, booking: bData as Booking };
    }

    // Local atomic write
    const localDb = readLocalDb();
    let guest = localDb.guests.find((g) => g.email.toLowerCase() === guestEmail);
    if (!guest) {
      guest = {
        id: crypto.randomUUID(),
        full_name: guestName,
        email: guestEmail,
        phone: guestPhone,
        whatsapp: guestPhone,
        country: guestCountry,
        notes: '',
        created_at: now,
        updated_at: now,
      };
      localDb.guests.unshift(guest);
    } else {
      guest.full_name = guestName;
      guest.phone = guestPhone;
      guest.country = guestCountry || guest.country;
      guest.updated_at = now;
    }

    const booking: Booking = {
      id: crypto.randomUUID(),
      booking_ref: generateBookingRef(),
      guest_id: guest.id,
      guest_name: guestName,
      guest_email: guestEmail,
      guest_phone: guestPhone,
      guest_country: guestCountry,
      checkin_date: checkin,
      checkout_date: checkout,
      nights,
      guests_count: guestsCount,
      status: desiredStatus,
      source: input.source || 'Website',
      currency,
      total_amount: pricing.inquiryOnly ? null : pricing.totalAmount,
      advance_amount: 0,
      payment_status: 'Unpaid',
      special_requests: sanitizeText(input.special_requests, 1000),
      internal_notes: sanitizeText(input.internal_notes, 1000),
      policy_accepted: Boolean(input.policy_accepted ?? true),
      created_at: now,
      updated_at: now,
    };

    localDb.bookings.unshift(booking);
    if (input.actor_email) {
      localDb.audit_logs.unshift({
        id: crypto.randomUUID(),
        actor_email: input.actor_email,
        action: 'booking_created',
        entity_type: 'booking',
        entity_id: booking.id,
        details: { booking_ref: booking.booking_ref, status: booking.status },
        created_at: now,
      });
    }
    writeLocalDb(localDb);
    return { ok: true, booking };
  });
}

export async function updateBookingAtomic(
  id: string,
  updates: Partial<Booking>,
  actorEmail: string
): Promise<{ ok: true; booking: Booking } | { ok: false; error: string; status: number }> {
  return withLock(async () => {
    const db = await getFullDatabase();
    const existing = db.bookings.find((b) => b.id === id);
    if (!existing) {
      return { ok: false, error: 'Booking not found.', status: 404 };
    }

    const nextStatus = updates.status || existing.status;
    const nextCheckin = updates.checkin_date || existing.checkin_date;
    const nextCheckout = updates.checkout_date || existing.checkout_date;
    const nextGuests = updates.guests_count ?? existing.guests_count;

    if (nextCheckout <= nextCheckin) {
      return { ok: false, error: 'Check-out date must be after check-in date.', status: 400 };
    }
    if (nextGuests < 1 || nextGuests > Math.min(db.property_settings.max_guests, MAX_VILLA_GUESTS)) {
      return {
        ok: false,
        error: `Guest count cannot exceed ${db.property_settings.max_guests}.`,
        status: 400,
      };
    }

    if (nextStatus === 'Confirmed' || nextStatus === 'Checked In') {
      const avail = await checkAvailabilityInDb(nextCheckin, nextCheckout, id, true);
      if (!avail.available) {
        return {
          ok: false,
          error: avail.reason || 'Cannot confirm: dates overlap with another confirmed reservation or block.',
          status: 409,
        };
      }
    }

    const now = new Date().toISOString();
    const nights = diffNights(nextCheckin, nextCheckout);

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const payload = {
        ...updates,
        checkin_date: nextCheckin,
        checkout_date: nextCheckout,
        nights,
        guests_count: nextGuests,
        status: nextStatus,
        updated_at: now,
      };
      const { data, error } = await sb
        .from('bookings')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) {
        return { ok: false, error: error?.message || 'Update failed.', status: 500 };
      }
      await sb.from('audit_logs').insert({
        actor_email: actorEmail,
        action: `booking_updated_${nextStatus.toLowerCase().replace(/\s+/g, '_')}`,
        entity_type: 'booking',
        entity_id: id,
        details: { booking_ref: existing.booking_ref, status: nextStatus },
      });
      return { ok: true, booking: data as Booking };
    }

    const localDb = readLocalDb();
    const idx = localDb.bookings.findIndex((b) => b.id === id);
    const updated: Booking = {
      ...localDb.bookings[idx],
      ...updates,
      checkin_date: nextCheckin,
      checkout_date: nextCheckout,
      nights,
      guests_count: nextGuests,
      status: nextStatus,
      updated_at: now,
    };
    localDb.bookings[idx] = updated;
    localDb.audit_logs.unshift({
      id: crypto.randomUUID(),
      actor_email: actorEmail,
      action: `booking_updated_${nextStatus.toLowerCase().replace(/\s+/g, '_')}`,
      entity_type: 'booking',
      entity_id: id,
      details: { booking_ref: updated.booking_ref, status: nextStatus },
      created_at: now,
    });
    writeLocalDb(localDb);
    return { ok: true, booking: updated };
  });
}

export async function mutateLocalDb<T>(
  actorEmail: string,
  action: string,
  entityType: string,
  mutator: (db: AlamiDatabase) => T
): Promise<T> {
  return withLock(async () => {
    const db = readLocalDb();
    const result = mutator(db);
    db.audit_logs.unshift({
      id: crypto.randomUUID(),
      actor_email: actorEmail,
      action,
      entity_type: entityType,
      entity_id: '',
      details: {},
      created_at: new Date().toISOString(),
    });
    if (db.audit_logs.length > 500) {
      db.audit_logs = db.audit_logs.slice(0, 500);
    }
    writeLocalDb(db);
    return result;
  });
}

export async function recordPaymentAtomic(
  input: {
    booking_id: string;
    amount: number;
    currency: CurrencyCode;
    payment_date: string;
    payment_method: string;
    payment_reference: string;
    notes: string;
  },
  actorEmail: string
): Promise<{ ok: true; payment: Payment; booking: Booking } | { ok: false; error: string }> {
  return withLock(async () => {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Payment amount must be greater than zero.' };
    }
    const now = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const { data: booking } = await sb
        .from('bookings')
        .select('*')
        .eq('id', input.booking_id)
        .single();
      if (!booking) return { ok: false, error: 'Booking not found.' };

      const { data: payment, error: pErr } = await sb
        .from('payments')
        .insert({
          booking_id: input.booking_id,
          amount,
          currency: input.currency,
          payment_date: input.payment_date || getColomboToday(),
          payment_method: sanitizeText(input.payment_method, 60) || 'Bank Transfer',
          payment_reference: sanitizeText(input.payment_reference, 100),
          notes: sanitizeText(input.notes, 500),
          recorded_by: actorEmail,
        })
        .select('*')
        .single();
      if (pErr || !payment) return { ok: false, error: pErr?.message || 'Failed to record payment.' };

      const newAdvance = Number(booking.advance_amount || 0) + amount;
      const total = Number(booking.total_amount || 0);
      let nextPayStatus: PaymentStatus = 'Partially Paid';
      if (total > 0 && newAdvance >= total) nextPayStatus = 'Paid';

      const { data: updatedBooking } = await sb
        .from('bookings')
        .update({ advance_amount: newAdvance, payment_status: nextPayStatus, updated_at: now })
        .eq('id', input.booking_id)
        .select('*')
        .single();

      return { ok: true, payment: payment as Payment, booking: updatedBooking as Booking };
    }

    const db = readLocalDb();
    const idx = db.bookings.findIndex((b) => b.id === input.booking_id);
    if (idx === -1) return { ok: false, error: 'Booking not found.' };

    const payment: Payment = {
      id: crypto.randomUUID(),
      booking_id: input.booking_id,
      amount,
      currency: input.currency,
      payment_date: input.payment_date || getColomboToday(),
      payment_method: sanitizeText(input.payment_method, 60) || 'Bank Transfer',
      payment_reference: sanitizeText(input.payment_reference, 100),
      notes: sanitizeText(input.notes, 500),
      recorded_by: actorEmail,
      created_at: now,
    };
    db.payments.unshift(payment);

    const b = db.bookings[idx];
    const newAdvance = Math.round(((b.advance_amount || 0) + amount) * 100) / 100;
    const total = b.total_amount || 0;
    let nextPayStatus: PaymentStatus = 'Partially Paid';
    if (total > 0 && newAdvance >= total) nextPayStatus = 'Paid';
    else if (total === 0 && newAdvance > 0) nextPayStatus = 'Partially Paid';

    const updatedBooking: Booking = {
      ...b,
      advance_amount: newAdvance,
      payment_status: nextPayStatus,
      updated_at: now,
    };
    db.bookings[idx] = updatedBooking;
    db.audit_logs.unshift({
      id: crypto.randomUUID(),
      actor_email: actorEmail,
      action: 'payment_recorded',
      entity_type: 'payment',
      entity_id: payment.id,
      details: { booking_ref: b.booking_ref, amount, currency: input.currency },
      created_at: now,
    });
    writeLocalDb(db);
    return { ok: true, payment, booking: updatedBooking };
  });
}

export async function logNotification(entry: {
  channel: string;
  recipient: string;
  subject: string;
  status: string;
  payload?: Record<string, unknown>;
}) {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    await sb.from('notification_logs').insert({
      channel: entry.channel,
      recipient: entry.recipient,
      subject: entry.subject,
      status: entry.status,
      payload: entry.payload || {},
    });
    return;
  }
  await withLock(async () => {
    const db = readLocalDb();
    db.notification_logs.unshift({
      id: crypto.randomUUID(),
      channel: entry.channel,
      recipient: entry.recipient,
      subject: entry.subject,
      status: entry.status,
      payload: entry.payload || {},
      created_at: now,
    });
    if (db.notification_logs.length > 200) {
      db.notification_logs = db.notification_logs.slice(0, 200);
    }
    writeLocalDb(db);
  });
}
