import crypto from 'crypto';
import { getFullDatabase, mutateLocalDb } from './db/store';
import { readRecord, updateRecord } from './db/backend';
import { addDays, getColomboToday, isValidIsoDate } from './dates';
import type { AvailabilityBlock } from './types';

type Channel = 'Airbnb' | 'Booking.com';
export interface ChannelSyncState { at: string; ok: boolean; message: string }
interface CalendarState { feed_token: string; last_attempt: number; status: Partial<Record<Channel, ChannelSyncState>> }

const KEY = 'calendar_sync';
const blank = (): CalendarState => ({ feed_token: crypto.randomBytes(18).toString('hex'), last_attempt: 0, status: {} });
const same = (s: CalendarState) => ({ ...blank(), ...s });

export async function getCalendarState(): Promise<CalendarState> {
  const rec = await readRecord<CalendarState>(KEY);
  if (rec?.data.feed_token) return rec.data;
  return updateRecord<CalendarState, CalendarState>(KEY, blank, same, (d) => ({ result: d }));
}

/** Reads the busy date ranges from an iCal file. End dates are the checkout day. */
export function parseIcal(text: string): { uid: string; start: string; end: string; summary: string }[] {
  if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('The link did not return a calendar (.ics) file.');
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const out: { uid: string; start: string; end: string; summary: string }[] = [];
  let ev: Record<string, string> | null = null;
  const day = (v = '') => {
    const m = v.match(/^(\d{4})(\d{2})(\d{2})(T(\d{2})(\d{2})(\d{2})Z)?/);
    if (!m) return '';
    // UTC times are moved to the villa's day (+05:30).
    if (m[4]) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[5], +m[6]) + 330 * 60_000).toISOString().slice(0, 10);
    return `${m[1]}-${m[2]}-${m[3]}`;
  };
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') ev = {};
    else if (line === 'END:VEVENT') {
      if (ev && ev.STATUS !== 'CANCELLED') {
        const start = day(ev.DTSTART);
        let end = day(ev.DTEND) || (isValidIsoDate(start) ? addDays(start, 1) : '');
        if (isValidIsoDate(start) && end <= start) end = addDays(start, 1);
        if (isValidIsoDate(start) && isValidIsoDate(end)) out.push({ uid: ev.UID || `${start}-${end}`, start, end, summary: ev.SUMMARY || '' });
      }
      ev = null;
    } else if (ev) {
      const i = line.indexOf(':');
      if (i > 0) ev[line.slice(0, i).split(';')[0].toUpperCase()] = line.slice(i + 1).trim();
    }
  }
  return out;
}

export function isCalendarUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /\.[a-z]{2,}$/i.test(u.hostname) && !u.username;
  } catch {
    return false;
  }
}

async function fetchCalendar(url: string) {
  if (!isCalendarUrl(url)) throw new Error('The calendar link must start with https://');
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store', headers: { accept: 'text/calendar' } });
  if (!res.ok) throw new Error(`The calendar link answered with an error (${res.status}).`);
  return parseIcal((await res.text()).slice(0, 2_000_000));
}

/** Pulls Airbnb and Booking.com calendars and mirrors them as holds. A failed channel keeps its previous holds. */
export async function syncCalendars(): Promise<Partial<Record<Channel, ChannelSyncState>>> {
  const { property_settings: s, bookings } = await getFullDatabase();
  // Our own stays can come back through the other calendar; they are not a second reservation.
  const own = new Set(bookings.filter((b) => ['Confirmed', 'Checked In'].includes(b.status)).map((b) => `${b.checkin_date}|${b.checkout_date}`));
  const feeds = ([['Airbnb', s.airbnb_ical_url], ['Booking.com', s.bookingcom_ical_url]] as [Channel, string][]);
  const status: Partial<Record<Channel, ChannelSyncState>> = {};
  const fresh = new Map<Channel, AvailabilityBlock[]>();
  await Promise.all(feeds.map(async ([channel, url]) => {
    if (!url) { fresh.set(channel, []); return; }
    try {
      const today = getColomboToday();
      const events = (await fetchCalendar(url)).filter((e) => e.end > today && !e.uid.endsWith('@alamivillas') && !own.has(`${e.start}|${e.end}`));
      fresh.set(channel, events.map((e) => ({
        id: `ical-${crypto.createHash('sha1').update(`${channel}|${e.uid}|${e.start}`).digest('hex').slice(0, 20)}`,
        start_date: e.start, end_date: e.end, reason: `${channel} calendar`, source: channel, notes: e.summary.slice(0, 200), external: true, created_at: new Date().toISOString(),
      })));
      status[channel] = { at: new Date().toISOString(), ok: true, message: `${events.length} upcoming busy period(s)` };
    } catch (e) {
      status[channel] = { at: new Date().toISOString(), ok: false, message: e instanceof Error && e.name !== 'TimeoutError' ? e.message : 'The calendar link did not answer in time.' };
    }
  }));

  const signature = (list: AvailabilityBlock[]) => list.filter((b) => b.external && fresh.has(b.source as Channel)).map((b) => `${b.id}${b.end_date}`).sort().join();
  const wanted = [...fresh.values()].flat();
  if (signature((await getFullDatabase()).availability_blocks) !== signature(wanted)) {
    await mutateLocalDb('calendar-sync', 'channel_calendar_synced', 'availability_block', (db) => {
      db.availability_blocks = [...db.availability_blocks.filter((b) => !(b.external && fresh.has(b.source as Channel))), ...wanted];
    });
  }
  await updateRecord<CalendarState, void>(KEY, blank, same, (d) => { d.status = status; d.last_attempt = Date.now(); return { result: undefined }; });
  return status;
}

/** Called before showing or accepting dates: refreshes the holds when they are older than `minutes`. Never blocks a guest on errors. */
export async function syncIfStale(minutes: number): Promise<void> {
  try {
    const { property_settings: s } = await getFullDatabase();
    if (!s.airbnb_ical_url && !s.bookingcom_ical_url) return;
    if (Date.now() - (await getCalendarState()).last_attempt > minutes * 60_000) await syncCalendars();
  } catch (e) {
    console.error('calendar sync', e);
  }
}

/** The villa's own busy dates, for Airbnb / Booking.com to import. No guest details are included. */
export async function buildFeed(): Promise<string> {
  const db = await getFullDatabase();
  const today = getColomboToday();
  const ranges = [
    ...db.bookings.filter((b) => ['Confirmed', 'Checked In'].includes(b.status)).map((b) => ({ id: b.id, start: b.checkin_date, end: b.checkout_date })),
    ...db.availability_blocks.filter((b) => !b.external).map((b) => ({ id: b.id, start: b.start_date, end: b.end_date })),
  ].filter((r) => r.end > today);
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ALAMI Villas//Availability//EN', 'CALSCALE:GREGORIAN',
    ...ranges.flatMap((r) => ['BEGIN:VEVENT', `UID:${r.id}@alamivillas`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${r.start.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${r.end.replace(/-/g, '')}`, 'SUMMARY:Not available', 'END:VEVENT']),
    'END:VCALENDAR', '',
  ].join('\r\n');
}
