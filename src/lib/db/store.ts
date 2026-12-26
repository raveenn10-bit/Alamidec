import crypto from 'crypto';
import { createInitialSeed } from './seed';
import { readRecord, updateRecord } from './backend';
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
  Booking,
  BookingSource,
  BookingStatus,
  CurrencyCode,
  Payment,
  PaymentStatus,
  PropertySettings,
} from '../types';

const MAIN = 'main';

/** Fields added in later versions always exist, even in data saved earlier. */
function normalise(stored: AlamiDatabase): AlamiDatabase {
  const seed = createInitialSeed();
  return {
    ...seed,
    ...stored,
    property_settings: { ...seed.property_settings, ...stored.property_settings },
    website_content: { ...seed.website_content, ...stored.website_content },
  };
}

export async function getFullDatabase(): Promise<AlamiDatabase> {
  const rec = await readRecord<AlamiDatabase>(MAIN);
  return rec ? normalise(rec.data) : createInitialSeed();
}

/** Atomic change to the main data. `fn` may run again if another server saved first. */
function changeDb<R>(fn: (db: AlamiDatabase) => { result: R; skip?: boolean }): Promise<R> {
  return updateRecord<AlamiDatabase, R>(MAIN, createInitialSeed, normalise, fn);
}

function addAudit(db: AlamiDatabase, actor: string, action: string, entityType: string, entityId = '', details: Record<string, unknown> = {}) {
  db.audit_logs.unshift({
    id: crypto.randomUUID(),
    actor_email: actor,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  });
  db.audit_logs = db.audit_logs.slice(0, 500);
}

export async function mutateLocalDb<T>(
  actorEmail: string,
  action: string,
  entityType: string,
  mutator: (db: AlamiDatabase) => T
): Promise<T> {
  return changeDb((db) => {
    const result = mutator(db);
    addAudit(db, actorEmail, action, entityType);
    return { result };
  });
}

/* ---------------- Public site ---------------- */

/** Overlay social links managed in Marketing & SEO onto the property settings. */
async function overlaySocial<T extends { settings: PropertySettings }>(data: T): Promise<T> {
  const { getDoc } = await import('../platform/store');
  const m = await getDoc('marketing');
  const s = { ...data.settings };
  if (m.social.instagram) s.instagram_url = m.social.instagram;
  if (m.social.google_maps) s.google_maps_url = m.social.google_maps;
  if (m.social.whatsapp) s.whatsapp_number = m.social.whatsapp.replace(/[^\d]/g, '');
  return { ...data, settings: s };
}

export async function getPublicSiteData() {
  let db: AlamiDatabase;
  try {
    db = await getFullDatabase();
  } catch (err) {
    // A database hiccup must not fail a deployment; pages refresh from the database afterwards.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err;
    db = createInitialSeed();
  }
  return overlaySocial({
    settings: db.property_settings,
    content: db.website_content,
    amenities: db.amenities.filter((a) => a.is_active).sort((a, b) => a.sort_order - b.sort_order),
    experiences: db.experiences.filter((e) => e.is_active).sort((a, b) => a.sort_order - b.sort_order),
    gallery: [...db.gallery_assets].sort((a, b) => a.sort_order - b.sort_order),
  });
}

/* ---------------- Availability ---------------- */

const OCCUPIED: BookingStatus[] = ['Confirmed', 'Checked In'];
const ALL_STATUSES: BookingStatus[] = ['Pending', 'Confirmed', 'Checked In', 'Checked Out', 'Cancelled', 'No Show'];
const ALL_SOURCES: BookingSource[] = ['Website', 'WhatsApp', 'Airbnb', 'Booking.com', 'Manual'];

export async function getUnavailableRanges(): Promise<
  Array<{ start_date: string; end_date: string; kind: 'booking' | 'block' }>
> {
  const db = await getFullDatabase();
  return [
    ...db.bookings
      .filter((b) => OCCUPIED.includes(b.status))
      .map((b) => ({ start_date: b.checkin_date, end_date: b.checkout_date, kind: 'booking' as const })),
    ...db.availability_blocks.map((b) => ({ start_date: b.start_date, end_date: b.end_date, kind: 'block' as const })),
  ];
}

export const MAX_VILLA_GUESTS = 4;

/** `ignoreSource`: an Airbnb booking typed in by hand must not clash with the hold Airbnb itself sent for it. */
function findConflict(db: AlamiDatabase, checkin: string, checkout: string, excludeBookingId?: string, ignoreSource?: BookingSource): string | null {
  if (db.bookings.some((b) => OCCUPIED.includes(b.status) && b.id !== excludeBookingId && datesOverlap(checkin, checkout, b.checkin_date, b.checkout_date))) {
    return 'Selected dates overlap with an existing confirmed reservation.';
  }
  if (db.availability_blocks.some((b) => b.source !== ignoreSource && datesOverlap(checkin, checkout, b.start_date, b.end_date))) {
    return 'Selected dates are currently blocked on the villa calendar.';
  }
  return null;
}

export async function checkAvailabilityInDb(checkin: string, checkout: string): Promise<{ available: boolean; reason?: string }> {
  if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) return { available: false, reason: 'Invalid date format.' };
  if (checkin < getColomboToday()) return { available: false, reason: 'Check-in date cannot be in the past.' };
  if (checkout <= checkin) return { available: false, reason: 'Check-out date must be after check-in date.' };
  const conflict = findConflict(await getFullDatabase(), checkin, checkout);
  return conflict ? { available: false, reason: conflict } : { available: true };
}

/* ---------------- Bookings ---------------- */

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
  /** Agreed price typed in by staff; otherwise the price comes from Pricing. */
  total_amount?: number;
  /** Set when a signed-in admin creates the booking. */
  actor_email?: string;
}

type BookingResult = { ok: true; booking: Booking } | { ok: false; error: string; status: number };
const fail = (error: string, status = 400): { result: BookingResult; skip: true } => ({ result: { ok: false, error, status }, skip: true });

export async function createBookingAtomic(input: CreateBookingInput): Promise<BookingResult> {
  const byAdmin = Boolean(input.actor_email);
  return changeDb<BookingResult>((db) => {
    const settings = db.property_settings;
    const checkin = input.checkin_date;
    const checkout = input.checkout_date;
    const guestsCount = Number(input.guests_count);
    const source: BookingSource = ALL_SOURCES.includes(input.source as BookingSource) ? input.source! : 'Website';
    const status: BookingStatus = ALL_STATUSES.includes(input.status as BookingStatus) ? input.status! : 'Pending';

    if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) return fail('Please provide valid check-in and check-out dates.');
    // Staff may record a stay that has already started or finished.
    if (checkin < getColomboToday() && !byAdmin) return fail('Check-in date cannot be in the past.');
    if (checkout <= checkin) return fail('Check-out date must be after check-in date.');
    if (!Number.isInteger(guestsCount) || guestsCount < 1 || guestsCount > Math.min(settings.max_guests, MAX_VILLA_GUESTS)) {
      return fail(`Guest count must be between 1 and ${Math.min(settings.max_guests, MAX_VILLA_GUESTS)}.`);
    }

    const guestName = sanitizeText(input.guest_name, 120);
    const guestEmail = sanitizeText(input.guest_email, 160).toLowerCase();
    const guestPhone = sanitizeText(input.guest_phone, 40);
    const guestCountry = sanitizeText(input.guest_country, 80);
    if (!guestName || !guestEmail.includes('@') || !guestPhone) {
      return fail('Guest name, valid email address, and telephone/WhatsApp number are required.');
    }
    if (!byAdmin && !input.policy_accepted) return fail('Please accept the villa booking policy to continue.');

    const currency: CurrencyCode = input.currency || settings.default_currency || 'USD';
    const pricing = calculateServerPrice(checkin, checkout, currency, settings, db.pricing_rules);
    const nights = diffNights(checkin, checkout);
    if (!byAdmin && nights < pricing.minStayRequired) return fail(`Minimum stay for the selected dates is ${pricing.minStayRequired} night(s).`);

    if (!byAdmin || OCCUPIED.includes(status)) {
      const conflict = findConflict(db, checkin, checkout, undefined, byAdmin ? source : undefined);
      if (conflict) return fail(conflict, 409);
    }

    const now = new Date().toISOString();
    let guest = db.guests.find((g) => g.email.toLowerCase() === guestEmail);
    if (!guest) {
      guest = { id: crypto.randomUUID(), full_name: guestName, email: guestEmail, phone: guestPhone, whatsapp: guestPhone, country: guestCountry, notes: '', created_at: now, updated_at: now };
      db.guests.unshift(guest);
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
      status,
      source,
      currency,
      total_amount: byAdmin && input.total_amount !== undefined && input.total_amount >= 0 ? input.total_amount : pricing.inquiryOnly ? null : pricing.totalAmount,
      advance_amount: 0,
      payment_status: 'Unpaid',
      special_requests: sanitizeText(input.special_requests, 1000),
      internal_notes: sanitizeText(input.internal_notes, 1000),
      policy_accepted: Boolean(input.policy_accepted ?? true),
      created_at: now,
      updated_at: now,
    };
    db.bookings.unshift(booking);
    if (input.actor_email) addAudit(db, input.actor_email, 'booking_created', 'booking', booking.id, { booking_ref: booking.booking_ref, status });
    return { result: { ok: true, booking } };
  });
}

function paymentStatusFor(total: number | null, paid: number): PaymentStatus {
  if (paid <= 0) return 'Unpaid';
  return total && total > 0 && paid + 0.01 >= total ? 'Paid' : 'Partially Paid';
}

export async function updateBookingAtomic(id: string, updates: Partial<Booking>, actorEmail: string): Promise<BookingResult> {
  return changeDb<BookingResult>((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (!b) return fail('Booking not found.', 404);

    const status = updates.status || b.status;
    const checkin = updates.checkin_date || b.checkin_date;
    const checkout = updates.checkout_date || b.checkout_date;
    const guests = updates.guests_count ?? b.guests_count;
    const maxGuests = Math.min(db.property_settings.max_guests, MAX_VILLA_GUESTS);

    if (!ALL_STATUSES.includes(status)) return fail('Unknown booking status.');
    if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) return fail('Please provide valid check-in and check-out dates.');
    if (checkout <= checkin) return fail('Check-out date must be after check-in date.');
    if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) return fail(`Guest count cannot exceed ${maxGuests}.`);
    if (updates.total_amount !== undefined && updates.total_amount !== null && !(updates.total_amount >= 0)) return fail('Total amount is not a valid number.');

    // Only a new claim on the calendar needs checking: checking in a confirmed guest does not.
    const datesChanged = checkin !== b.checkin_date || checkout !== b.checkout_date;
    if (OCCUPIED.includes(status) && (datesChanged || !OCCUPIED.includes(b.status))) {
      const conflict = findConflict(db, checkin, checkout, id, b.source);
      if (conflict) return fail(conflict, 409);
    }

    Object.assign(b, updates, { status, checkin_date: checkin, checkout_date: checkout, guests_count: guests, nights: diffNights(checkin, checkout), updated_at: new Date().toISOString() });
    if (updates.total_amount !== undefined && !updates.payment_status && b.payment_status !== 'Refunded') {
      b.payment_status = paymentStatusFor(b.total_amount, b.advance_amount);
    }
    addAudit(db, actorEmail, `booking_updated_${status.toLowerCase().replace(/\s+/g, '_')}`, 'booking', id, { booking_ref: b.booking_ref, status });
    return { result: { ok: true, booking: { ...b } } };
  });
}

/* ---------------- Payments ---------------- */

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function recordPaymentAtomic(
  input: { booking_id: string; amount: number; currency: CurrencyCode; payment_date: string; payment_method: string; payment_reference: string; notes: string },
  actorEmail: string
): Promise<{ ok: true; payment: Payment; booking: Booking } | { ok: false; error: string }> {
  type R = { ok: true; payment: Payment; booking: Booking } | { ok: false; error: string };
  return changeDb<R>((db) => {
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) return { result: { ok: false, error: 'Payment amount must be greater than zero.' }, skip: true };
    const b = db.bookings.find((x) => x.id === input.booking_id);
    if (!b) return { result: { ok: false, error: 'Booking not found.' }, skip: true };

    const payment: Payment = {
      id: crypto.randomUUID(),
      booking_id: b.id,
      amount: round2(amount),
      currency: input.currency,
      payment_date: isValidIsoDate(input.payment_date) ? input.payment_date : getColomboToday(),
      payment_method: sanitizeText(input.payment_method, 60) || 'Bank Transfer',
      payment_reference: sanitizeText(input.payment_reference, 100),
      notes: sanitizeText(input.notes, 500),
      recorded_by: actorEmail,
      created_at: new Date().toISOString(),
    };
    db.payments.unshift(payment);

    // The booking total is kept in one currency, so a payment in the other one is converted.
    const rate = db.property_settings.lkr_per_usd || 300;
    const inBookingCurrency = input.currency === b.currency ? amount : b.currency === 'USD' ? amount / rate : amount * rate;
    b.advance_amount = round2((b.advance_amount || 0) + inBookingCurrency);
    b.payment_status = paymentStatusFor(b.total_amount, b.advance_amount);
    b.updated_at = new Date().toISOString();
    addAudit(db, actorEmail, 'payment_recorded', 'payment', payment.id, { booking_ref: b.booking_ref, amount: payment.amount, currency: input.currency });
    return { result: { ok: true, payment, booking: { ...b } } };
  });
}

export async function logNotification(entry: { channel: string; recipient: string; subject: string; status: string; payload?: Record<string, unknown> }) {
  await changeDb<void>((db) => {
    db.notification_logs.unshift({ id: crypto.randomUUID(), ...entry, payload: entry.payload || {}, created_at: new Date().toISOString() });
    db.notification_logs = db.notification_logs.slice(0, 200);
    return { result: undefined };
  });
}
