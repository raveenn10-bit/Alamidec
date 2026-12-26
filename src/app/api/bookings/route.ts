import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/auth';
import { syncIfStale } from '@/lib/ical';
import { createBookingAtomic, getFullDatabase } from '@/lib/db/store';
import { dispatchBookingNotifications } from '@/lib/notifications';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`book:${ip}`, 15, 60_000)) {
      return NextResponse.json(
        { error: 'Too many booking requests. Please wait a moment and try again.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    await syncIfStale(5);
    const result = await createBookingAtomic({
      guest_name: body.guest_name,
      guest_email: body.guest_email,
      guest_phone: body.guest_phone,
      guest_country: body.guest_country || '',
      checkin_date: body.checkin_date,
      checkout_date: body.checkout_date,
      guests_count: Number(body.guests_count),
      currency: body.currency === 'LKR' ? 'LKR' : 'USD',
      special_requests: body.special_requests || '',
      policy_accepted: Boolean(body.policy_accepted),
      source: 'Website',
      status: 'Pending',
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const db = await getFullDatabase();
    await dispatchBookingNotifications('created', result.booking, db.property_settings).catch((e) => console.error('booking email', e));

    return NextResponse.json({ booking: result.booking }, { status: 201 });
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    return NextResponse.json({ error: 'Unable to submit booking request.' }, { status: 500 });
  }
}
