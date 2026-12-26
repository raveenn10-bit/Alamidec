import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getFullDatabase, updateBookingAtomic } from '@/lib/db/store';
import { dispatchBookingNotifications } from '@/lib/notifications';
import { sanitizeText } from '@/lib/dates';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const allowedUpdates: Record<string, unknown> = {};
    if (body.status) allowedUpdates.status = body.status;
    if (body.checkin_date) allowedUpdates.checkin_date = body.checkin_date;
    if (body.checkout_date) allowedUpdates.checkout_date = body.checkout_date;
    if (body.guests_count !== undefined) allowedUpdates.guests_count = Number(body.guests_count);
    if (body.total_amount !== undefined) {
      allowedUpdates.total_amount =
        body.total_amount === null || body.total_amount === '' ? null : Number(body.total_amount);
    }
    if (body.payment_status) allowedUpdates.payment_status = body.payment_status;
    if (body.special_requests !== undefined) {
      allowedUpdates.special_requests = sanitizeText(body.special_requests, 1000);
    }
    if (body.internal_notes !== undefined) {
      allowedUpdates.internal_notes = sanitizeText(body.internal_notes, 1000);
    }
    if (body.guest_name) allowedUpdates.guest_name = sanitizeText(body.guest_name, 120);
    if (body.guest_phone) allowedUpdates.guest_phone = sanitizeText(body.guest_phone, 40);

    const result = await updateBookingAtomic(id, allowedUpdates, session.email);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const db = await getFullDatabase();
    if (body.status === 'Confirmed') {
      await dispatchBookingNotifications('confirmed', result.booking, db.property_settings).catch((e) => console.error('booking email', e));
    } else if (body.status === 'Cancelled') {
      await dispatchBookingNotifications('cancelled', result.booking, db.property_settings).catch((e) => console.error('booking email', e));
    }

    return NextResponse.json({ booking: result.booking });
  } catch (err) {
    console.error('PATCH /api/admin/bookings/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update booking.' }, { status: 500 });
  }
}
