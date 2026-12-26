import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { addDays, getColomboToday } from '@/lib/dates';
import { getFullDatabase } from '@/lib/db/store';
import { storageMode } from '@/lib/db/backend';
import { syncIfStale } from '@/lib/ical';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await syncIfStale(30);
  const db = await getFullDatabase();
  const today = getColomboToday();
  const monthPrefix = today.slice(0, 7); // YYYY-MM
  const nextWeek = addDays(today, 7);

  const totalBookings = db.bookings.length;
  const pendingBookings = db.bookings.filter((b) => b.status === 'Pending').length;
  const confirmedBookings = db.bookings.filter((b) => b.status === 'Confirmed').length;
  const upcomingArrivals = db.bookings.filter(
    (b) => b.status === 'Confirmed' && b.checkin_date >= today && b.checkin_date <= nextWeek
  ).length;
  const upcomingDepartures = db.bookings.filter(
    (b) =>
      (b.status === 'Confirmed' || b.status === 'Checked In') &&
      b.checkout_date >= today &&
      b.checkout_date <= nextWeek
  ).length;
  const currentGuests = db.bookings
    .filter((b) => b.status === 'Checked In')
    .reduce((sum, b) => sum + b.guests_count, 0);

  const monthlyPayments = db.payments.filter((p) => p.payment_date.startsWith(monthPrefix));
  const monthlyRevenueUSD = monthlyPayments.reduce((sum, p) => {
    if (p.currency === 'USD') return sum + p.amount;
    return sum + p.amount / (db.property_settings.lkr_per_usd || 300);
  }, 0);

  // Compute current month occupancy rate (30-day rolling or current calendar month)
  const [yr, mo] = monthPrefix.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
  const occupiedDaysSet = new Set<string>();
  const activeStatuses = new Set(['Confirmed', 'Checked In', 'Checked Out']);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dayStr = `${monthPrefix}-${String(d).padStart(2, '0')}`;
    const isBooked = db.bookings.some(
      (b) => activeStatuses.has(b.status) && b.checkin_date <= dayStr && b.checkout_date > dayStr
    );
    const isBlocked = db.availability_blocks.some(
      (bl) => bl.start_date <= dayStr && bl.end_date > dayStr
    );
    if (isBooked || isBlocked) occupiedDaysSet.add(dayStr);
  }
  const occupancyRate = Math.round((occupiedDaysSet.size / daysInMonth) * 100);
  const availableDatesThisMonth = daysInMonth - occupiedDaysSet.size;

  const outstandingPaymentsUSD = db.bookings
    .filter((b) => b.status !== 'Cancelled' && b.status !== 'No Show' && b.total_amount)
    .reduce((sum, b) => {
      const rem = Math.max(0, (b.total_amount || 0) - (b.advance_amount || 0));
      const inUsd = b.currency === 'USD' ? rem : rem / (db.property_settings.lkr_per_usd || 300);
      return sum + inUsd;
    }, 0);

  const sanitizedAdmins = db.admin_users.map(({ password_hash: _ph, ...rest }) => rest);

  return NextResponse.json({
    session,
    storage: storageMode(),
    integrations: {
      database: storageMode() === 'postgres',
      email: Boolean(process.env.RESEND_API_KEY),
      whatsapp: Boolean(db.property_settings.whatsapp_number),
      airbnbIcal: Boolean(db.property_settings.airbnb_ical_url),
      bookingComIcal: Boolean(db.property_settings.bookingcom_ical_url),
    },
    metrics: {
      totalBookings,
      pendingBookings,
      confirmedBookings,
      upcomingArrivals,
      upcomingDepartures,
      currentGuests,
      monthlyRevenueUSD: Math.round(monthlyRevenueUSD * 100) / 100,
      occupancyRate,
      availableDatesThisMonth,
      outstandingPaymentsUSD: Math.round(outstandingPaymentsUSD * 100) / 100,
      newInquiriesCount: db.inquiries.filter((i) => i.status === 'New').length,
    },
    data: {
      ...db,
      admin_users: sanitizedAdmins,
    },
  });
}
