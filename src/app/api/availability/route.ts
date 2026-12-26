import { NextRequest, NextResponse } from 'next/server';
import { checkAvailabilityInDb, getFullDatabase, getUnavailableRanges } from '@/lib/db/store';
import { syncIfStale } from '@/lib/ical';
import { calculateServerPrice, isValidIsoDate } from '@/lib/dates';
import type { CurrencyCode } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const checkin = searchParams.get('checkin') || '';
    const checkout = searchParams.get('checkout') || '';
    const currencyParam = searchParams.get('currency');

    await syncIfStale(15);
    const [db, unavailableRanges] = await Promise.all([
      getFullDatabase(),
      getUnavailableRanges(),
    ]);

    const currency: CurrencyCode =
      currencyParam === 'LKR' || currencyParam === 'USD'
        ? currencyParam
        : db.property_settings.default_currency;

    let checkResult: { available: boolean; reason?: string } | null = null;
    let pricing = null;

    if (checkin && checkout) {
      if (!isValidIsoDate(checkin) || !isValidIsoDate(checkout)) {
        return NextResponse.json({ error: 'Invalid date format.' }, { status: 400 });
      }
      checkResult = await checkAvailabilityInDb(checkin, checkout);
      pricing = calculateServerPrice(
        checkin,
        checkout,
        currency,
        db.property_settings,
        db.pricing_rules
      );
    }

    return NextResponse.json({
      unavailableRanges,
      check: checkResult,
      pricing,
      settings: {
        max_guests: db.property_settings.max_guests,
        checkin_time: db.property_settings.checkin_time,
        checkout_time: db.property_settings.checkout_time,
        timezone: db.property_settings.timezone,
        default_currency: db.property_settings.default_currency,
        inquiry_only_pricing: db.property_settings.inquiry_only_pricing,
        min_stay_nights: db.property_settings.min_stay_nights,
        advance_payment_percent: db.property_settings.advance_payment_percent,
      },
    });
  } catch (err) {
    console.error('GET /api/availability error:', err);
    return NextResponse.json({ error: 'Failed to check availability.' }, { status: 500 });
  }
}
