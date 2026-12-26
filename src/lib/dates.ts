import crypto from 'crypto';
import type { CurrencyCode, PricingRule, PropertySettings } from './types';

export const COLOMBO_TZ = 'Asia/Colombo';

/** Returns YYYY-MM-DD in Asia/Colombo timezone */
export function getColomboToday(): string {
  // Asia/Colombo is fixed at UTC+05:30 with no DST
  const colomboMs = Date.now() + 330 * 60_000;
  return new Date(colomboMs).toISOString().slice(0, 10);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function diffNights(checkin: string, checkout: string): number {
  const a = Date.parse(`${checkin}T00:00:00Z`);
  const b = Date.parse(`${checkout}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/**
 * Overlap check where checkout date is available for a subsequent arrival:
 * [startA, endA) overlaps [startB, endB) iff startA < endB && endA > startB
 */
export function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return getColomboToday();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function enumerateStayNights(checkin: string, checkout: string): string[] {
  const nights = diffNights(checkin, checkout);
  const result: string[] = [];
  for (let i = 0; i < nights; i += 1) {
    result.push(addDays(checkin, i));
  }
  return result;
}

export function isWeekendColombo(dateStr: string): boolean {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay(); // 5 = Fri, 6 = Sat
  return day === 5 || day === 6;
}

export function generateBookingRef(): string {
  const year = getColomboToday().slice(0, 4);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ALM-${year}-${rand}`;
}

/** "14:00" → "2:00 PM" */
export function time12(t: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
  if (!m) return t;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

export function sanitizeText(input: unknown, maxLen = 1000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>\u0000]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

export interface PriceCalculation {
  inquiryOnly: boolean;
  currency: CurrencyCode;
  nights: number;
  nightlyAverage: number | null;
  accommodationSubtotal: number | null;
  cleaningFee: number;
  serviceCharge: number;
  discountAmount: number;
  totalAmount: number | null;
  advanceAmount: number;
  minStayRequired: number;
  breakdown: Array<{ date: string; rate: number; ruleName?: string }>;
}

export function calculateServerPrice(
  checkin: string,
  checkout: string,
  currency: CurrencyCode,
  settings: PropertySettings,
  rules: PricingRule[]
): PriceCalculation {
  const nights = diffNights(checkin, checkout);
  if (nights <= 0) {
    return {
      inquiryOnly: true,
      currency,
      nights: 0,
      nightlyAverage: null,
      accommodationSubtotal: null,
      cleaningFee: 0,
      serviceCharge: 0,
      discountAmount: 0,
      totalAmount: null,
      advanceAmount: 0,
      minStayRequired: settings.min_stay_nights,
      breakdown: [],
    };
  }

  const baseRate =
    currency === 'USD' ? settings.base_nightly_usd : settings.base_nightly_lkr;
  const weekendRate =
    currency === 'USD' ? settings.weekend_nightly_usd : settings.weekend_nightly_lkr;

  if (settings.inquiry_only_pricing || !baseRate || baseRate <= 0) {
    return {
      inquiryOnly: true,
      currency,
      nights,
      nightlyAverage: null,
      accommodationSubtotal: null,
      cleaningFee: 0,
      serviceCharge: 0,
      discountAmount: 0,
      totalAmount: null,
      advanceAmount: 0,
      minStayRequired: settings.min_stay_nights,
      breakdown: [],
    };
  }

  const stayNights = enumerateStayNights(checkin, checkout);
  let minStayRequired = settings.min_stay_nights || 1;
  let subtotal = 0;
  let discountAmount = 0;
  const breakdown: Array<{ date: string; rate: number; ruleName?: string }> = [];

  for (const night of stayNights) {
    const activeRules = rules
      .filter((r) => r.is_active && night >= r.start_date && night <= r.end_date)
      .sort((a, b) => diffNights(a.start_date, a.end_date) - diffNights(b.start_date, b.end_date));
    const specialRule = activeRules.find((r) => r.rule_type === 'special_date');
    const seasonalRule = activeRules.find((r) => r.rule_type === 'seasonal');
    const discountRule = activeRules.find((r) => r.rule_type === 'discount');

    for (const r of activeRules) {
      if (r.min_stay_nights && r.min_stay_nights > minStayRequired) {
        minStayRequired = r.min_stay_nights;
      }
    }

    let rate = isWeekendColombo(night) && weekendRate && weekendRate > 0 ? weekendRate : baseRate;
    let ruleName: string | undefined;

    if (specialRule) {
      const rVal = currency === 'USD' ? specialRule.nightly_usd : specialRule.nightly_lkr;
      if (rVal && rVal > 0) {
        rate = rVal;
        ruleName = specialRule.name;
      }
    } else if (seasonalRule) {
      const rVal = currency === 'USD' ? seasonalRule.nightly_usd : seasonalRule.nightly_lkr;
      if (rVal && rVal > 0) {
        rate = rVal;
        ruleName = seasonalRule.name;
      }
    }

    if (discountRule && discountRule.discount_percent > 0) {
      const disc = (rate * discountRule.discount_percent) / 100;
      discountAmount += disc;
    }

    subtotal += rate;
    breakdown.push({ date: night, rate, ruleName });
  }

  const rateMultiplier = currency === 'LKR' ? settings.lkr_per_usd : 1;
  const cleaningFee = Math.round((settings.cleaning_fee_usd || 0) * rateMultiplier * 100) / 100;
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const serviceCharge =
    Math.round(taxableBase * ((settings.service_charge_percent || 0) / 100) * 100) / 100;
  const totalAmount = Math.round((taxableBase + cleaningFee + serviceCharge) * 100) / 100;
  const advanceAmount =
    Math.round(totalAmount * ((settings.advance_payment_percent ?? 50) / 100) * 100) / 100;

  return {
    inquiryOnly: false,
    currency,
    nights,
    nightlyAverage: Math.round((subtotal / nights) * 100) / 100,
    accommodationSubtotal: Math.round(subtotal * 100) / 100,
    cleaningFee,
    serviceCharge,
    discountAmount: Math.round(discountAmount * 100) / 100,
    totalAmount,
    advanceAmount,
    minStayRequired,
    breakdown,
  };
}
