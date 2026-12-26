import crypto from 'crypto';
import { buildFeed, getCalendarState } from '@/lib/ical';

export const dynamic = 'force-dynamic';

/** Private calendar link that Airbnb / Booking.com import. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const given = Buffer.from((await params).token.replace(/\.ics$/, ''));
  const real = Buffer.from((await getCalendarState()).feed_token);
  if (given.length !== real.length || !crypto.timingSafeEqual(given, real)) return new Response('Not found', { status: 404 });
  return new Response(await buildFeed(), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' } });
}
