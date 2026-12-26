import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { createBookingAtomic, getFullDatabase } from '@/lib/db/store';
import { dispatchBookingNotifications } from '@/lib/notifications';

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await createBookingAtomic({
      guest_name: body.guest_name,
      guest_email: body.guest_email,
      guest_phone: body.guest_phone,
      guest_country: body.guest_country || '',
      checkin_date: body.checkin_date,
      checkout_date: body.checkout_date,
      guests_count: Number(body.guests_count),
      currency: body.currency === 'LKR' || body.currency === 'USD' ? body.currency : undefined,
      total_amount: body.total_amount === undefined || body.total_amount === null ? undefined : Number(body.total_amount),
      special_requests: body.special_requests || '',
      internal_notes: body.internal_notes || '',
      policy_accepted: true,
      source: body.source || 'Manual',
      status: body.status || 'Confirmed',
      actor_email: session.email,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const db = await getFullDatabase();
    if (result.booking.status === 'Confirmed') {
      await dispatchBookingNotifications('confirmed', result.booking, db.property_settings).catch((e) => console.error('booking email', e));
    }

    return NextResponse.json({ booking: result.booking }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/bookings error:', err);
    return NextResponse.json({ error: 'Failed to create manual booking.' }, { status: 500 });
  }
}
