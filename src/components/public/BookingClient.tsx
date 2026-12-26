'use client';

import { time12 } from '@/lib/dates';
import { BrandName, withBrand } from '@/components/public/Brand';
import { trackConversion } from '@/components/platform/ConsentAnalytics';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Users,
} from 'lucide-react';
import { addDays, diffNights, getColomboToday } from '@/lib/dates';
import type { Booking, CurrencyCode, PropertySettings, WebsiteContent } from '@/lib/types';

interface UnavailableRange {
  start_date: string;
  end_date: string;
  kind: 'booking' | 'block';
}

interface PricingSummary {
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
}

interface BookingClientProps {
  settings: PropertySettings;
  content: WebsiteContent;
  initialCheckin?: string;
  initialCheckout?: string;
  initialGuests?: number;
}

export default function BookingClient({
  settings,
  content,
  initialCheckin,
  initialCheckout,
  initialGuests,
}: BookingClientProps) {
  const today = getColomboToday();
  const [checkin, setCheckin] = useState(
    initialCheckin && initialCheckin >= today ? initialCheckin : addDays(today, 7)
  );
  const [checkout, setCheckout] = useState(
    initialCheckout && initialCheckout > (initialCheckin || today)
      ? initialCheckout
      : addDays(initialCheckin && initialCheckin >= today ? initialCheckin : addDays(today, 7), 3)
  );
  const [guests, setGuests] = useState(
    initialGuests && initialGuests >= 1 && initialGuests <= settings.max_guests
      ? initialGuests
      : 2
  );
  const [currency, setCurrency] = useState<CurrencyCode>(settings.default_currency || 'USD');

  const [unavailableRanges, setUnavailableRanges] = useState<UnavailableRange[]>([]);
  const [availabilityCheck, setAvailabilityCheck] = useState<{
    available: boolean;
    reason?: string;
  } | null>(null);
  const [pricing, setPricing] = useState<PricingSummary | null>(null);
  const [checking, setChecking] = useState(false);

  // Calendar month view
  const [calMonth, setCalMonth] = useState(() => today.slice(0, 7));

  // Guest form state
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      setChecking(true);
      try {
        const params = new URLSearchParams({
          checkin,
          checkout,
          currency,
        });
        const res = await fetch(`/api/availability?${params.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.unavailableRanges)) {
          setUnavailableRanges(data.unavailableRanges);
        }
        if (data.check) setAvailabilityCheck(data.check);
        if (data.pricing) setPricing(data.pricing);
      } catch {
        // Ignore transient network errors
      } finally {
        if (active) setChecking(false);
      }
    }
    loadAvailability();
    return () => {
      active = false;
    };
  }, [checkin, checkout, currency]);

  const nights = diffNights(checkin, checkout);

  // Build calendar grid for calMonth (YYYY-MM)
  const calendarDays = useMemo(() => {
    const [y, m] = calMonth.split('-').map(Number);
    const firstDay = new Date(Date.UTC(y, m - 1, 1));
    const startWeekday = firstDay.getUTCDay();
    const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: Array<{ date: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ date: null, day: null });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({
        date: `${calMonth}-${String(d).padStart(2, '0')}`,
        day: d,
      });
    }
    return cells;
  }, [calMonth]);

  function isNightOccupied(dateStr: string): boolean {
    return unavailableRanges.some((r) => r.start_date <= dateStr && r.end_date > dateStr);
  }

  function shiftMonth(delta: number) {
    const [y, m] = calMonth.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setCalMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }

  function formatMoney(val: number | null | undefined, cur: CurrencyCode) {
    if (val === null || val === undefined) return 'Upon inquiry';
    return cur === 'USD'
      ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
      : `LKR ${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError('');
    if (!policyAccepted) {
      setSubmitError('Please accept the booking and cancellation policy to proceed.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest_name: guestName,
          guest_email: guestEmail,
          guest_phone: guestPhone,
          guest_country: guestCountry,
          checkin_date: checkin,
          checkout_date: checkout,
          guests_count: guests,
          currency,
          special_requests: specialRequests,
          policy_accepted: policyAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit reservation request.');
        return;
      }
      trackConversion('booking_inquiry', { nights: data.booking?.nights });
      setConfirmedBooking(data.booking);
    } catch {
      setSubmitError('Network error while submitting your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedBooking) {
    const waText = `Hello ALAMI Villas! I just submitted a booking request.\nReference: ${confirmedBooking.booking_ref}\nName: ${confirmedBooking.guest_name}\nCheck-in: ${confirmedBooking.checkin_date}\nCheck-out: ${confirmedBooking.checkout_date}\nGuests: ${confirmedBooking.guests_count}`;
    return (
      <div className="mx-auto max-w-2xl border border-sand bg-ivory p-8 sm:p-12 shadow-lg space-y-6">
        <div className="flex items-center gap-3 text-olive">
          <CheckCircle2 className="h-7 w-7 text-champagne" />
          <p className="text-xs uppercase tracking-[0.26em] font-semibold">
            Reservation Request Received
          </p>
        </div>

        <h2 className="font-editorial text-4xl text-espresso">
          Thank you, {confirmedBooking.guest_name}.
        </h2>
        <p className="text-sm sm:text-base text-espresso/80 leading-relaxed">
          Your request has been logged with our reservations team. Pending requests do not
          permanently lock dates until confirmed by the villa owner.
        </p>

        <div className="bg-ivory-dark/70 border border-sand p-6 space-y-3 text-sm">
          <div className="flex justify-between border-b border-sand/60 pb-2">
            <span className="text-espresso/70">Booking Reference</span>
            <span className="font-mono font-bold text-espresso">{confirmedBooking.booking_ref}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso/70">Check-in</span>
            <span className="font-medium text-espresso">
              {confirmedBooking.checkin_date} · {time12(settings.checkin_time)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso/70">Check-out</span>
            <span className="font-medium text-espresso">
              {confirmedBooking.checkout_date} · {time12(settings.checkout_time)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso/70">Duration &amp; Party</span>
            <span className="font-medium text-espresso">
              {confirmedBooking.nights} nights · {confirmedBooking.guests_count} guests
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso/70">Estimated Total</span>
            <span className="font-medium text-espresso">
              {formatMoney(confirmedBooking.total_amount, confirmedBooking.currency)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso/70">Status</span>
            <span className="uppercase text-xs tracking-[0.2em] font-semibold text-champagne">
              {confirmedBooking.status}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          {settings.whatsapp_number && (
            <a
              href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-olive text-ivory px-6 py-3.5 text-xs uppercase tracking-[0.22em] hover:bg-espresso transition"
            >
              <MessageCircle className="h-4 w-4" />
              Confirm via WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="border border-olive/35 px-6 py-3.5 text-xs uppercase tracking-[0.22em] text-olive hover:border-espresso transition"
          >
            Make Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left: Interactive Availability Calendar & Summary */}
      <div className="lg:col-span-5 space-y-6">
        <div className="border border-sand bg-ivory p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl text-espresso">Availability Calendar</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="border border-sand p-1.5 hover:border-espresso transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs uppercase tracking-[0.2em] font-semibold min-w-[110px] text-center">
                {new Date(`${calMonth}-01T00:00:00Z`).toLocaleDateString('en-US', {
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="border border-sand p-1.5 hover:border-espresso transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-espresso/60">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {calendarDays.map((cell, idx) => {
              if (!cell.date || !cell.day) {
                return <div key={`empty-${idx}`} className="h-9" />;
              }
              const isPast = cell.date < today;
              const occupied = isNightOccupied(cell.date);
              const inSelection = cell.date >= checkin && cell.date < checkout;
              const isEdge = cell.date === checkin || cell.date === checkout;

              return (
                <button
                  key={cell.date}
                  type="button"
                  disabled={isPast || occupied}
                  onClick={() => {
                    if (cell.date! < checkin || (checkin && checkout > checkin)) {
                      setCheckin(cell.date!);
                      setCheckout(addDays(cell.date!, 1));
                    } else {
                      setCheckout(cell.date!);
                    }
                  }}
                  className={`h-9 rounded-sm transition text-xs font-medium ${
                    isPast
                      ? 'text-espresso/25 cursor-not-allowed'
                      : occupied
                      ? 'bg-espresso/15 text-espresso/40 line-through cursor-not-allowed'
                      : isEdge
                      ? 'bg-olive text-ivory font-semibold'
                      : inSelection
                      ? 'bg-champagne/25 text-espresso'
                      : 'hover:bg-sand/50 text-espresso'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 pt-3 border-t border-sand/60 text-[11px] text-espresso/75">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-olive inline-block" /> Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-espresso/20 inline-block" /> Unavailable
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 border border-sand inline-block" /> Available
            </span>
          </div>
        </div>

        {/* Pricing & Stay Summary */}
        <div className="border border-sand bg-espresso text-ivory p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl">Stay Summary</h3>
            <div className="flex border border-ivory/25 text-[10px] uppercase tracking-wider">
              {(['USD', 'LKR'] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-2.5 py-1 transition ${
                    currency === c ? 'bg-champagne text-espresso font-semibold' : 'text-ivory/80'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-sm border-y border-ivory/15 py-4">
            <div className="flex justify-between">
              <span className="text-sand/80">Nights</span>
              <span>{nights > 0 ? `${nights} night${nights > 1 ? 's' : ''}` : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sand/80">Guests</span>
              <span>
                {guests} of {settings.max_guests} max
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sand/80">Check-in / Check-out</span>
              <span>{time12(settings.checkin_time)} / {time12(settings.checkout_time)}</span>
            </div>
          </div>

          {checking ? (
            <p className="text-xs text-sand/75">Checking live availability...</p>
          ) : availabilityCheck && !availabilityCheck.available ? (
            <div className="flex items-start gap-2 bg-red-950/60 border border-red-400/40 p-3 text-xs text-red-100">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{availabilityCheck.reason}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-champagne">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Selected dates are currently open for reservation requests.</span>
            </div>
          )}

          {pricing && !pricing.inquiryOnly ? (
            <div className="space-y-2 pt-2 text-sm">
              <div className="flex justify-between text-sand/85">
                <span>Accommodation ({pricing.nights} nights)</span>
                <span>{formatMoney(pricing.accommodationSubtotal, pricing.currency)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-champagne">
                  <span>Seasonal Discount</span>
                  <span>-{formatMoney(pricing.discountAmount, pricing.currency)}</span>
                </div>
              )}
              {pricing.cleaningFee > 0 && (
                <div className="flex justify-between text-sand/85">
                  <span>Cleaning Fee</span>
                  <span>{formatMoney(pricing.cleaningFee, pricing.currency)}</span>
                </div>
              )}
              {pricing.serviceCharge > 0 && (
                <div className="flex justify-between text-sand/85">
                  <span>Service Charge</span>
                  <span>{formatMoney(pricing.serviceCharge, pricing.currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-ivory/20 pt-3 font-semibold text-base text-ivory">
                <span>Total Estimate</span>
                <span>{formatMoney(pricing.totalAmount, pricing.currency)}</span>
              </div>
              <p className="text-[11px] text-sand/75">
                Advance deposit ({settings.advance_payment_percent}%):{' '}
                {formatMoney(pricing.advanceAmount, pricing.currency)} upon confirmation.
              </p>
            </div>
          ) : (
            <div className="bg-ivory/10 p-3.5 text-xs text-sand/90 leading-relaxed">
              Rates for your dates are confirmed personally upon inquiry. Submit your request and
              our team will respond with your exact quote and payment options.
            </div>
          )}
        </div>
      </div>

      {/* Right: Booking Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 border border-sand bg-ivory p-6 sm:p-10 space-y-6"
      >
        <div className="space-y-1 border-b border-sand/70 pb-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-champagne font-semibold">
            RESERVATION DETAILS
          </p>
          <h2 className="font-editorial text-3xl text-espresso">Guest Information</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 text-champagne" /> Check-in
            </span>
            <input
              type="date"
              min={today}
              value={checkin}
              onChange={(e) => {
                const v = e.target.value;
                setCheckin(v);
                if (checkout <= v) setCheckout(addDays(v, 1));
              }}
              required
              className="border border-sand bg-white/70 px-3 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 text-champagne" /> Check-out
            </span>
            <input
              type="date"
              min={addDays(checkin, 1)}
              value={checkout}
              onChange={(e) => setCheckout(e.target.value)}
              required
              className="border border-sand bg-white/70 px-3 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-champagne" /> Guests (Max {settings.max_guests})
            </span>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="border border-sand bg-white/70 px-3 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            >
              {Array.from({ length: settings.max_guests }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            Full Name *
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your full name"
              className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            Email Address *
            <input
              type="email"
              required
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="name@example.com"
              className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            Telephone / WhatsApp *
            <input
              type="tel"
              required
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="+94 77 000 0000"
              className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
            Country
            <input
              type="text"
              value={guestCountry}
              onChange={(e) => setGuestCountry(e.target.value)}
              placeholder="e.g. United Kingdom, Sri Lanka"
              className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-xs uppercase tracking-wider text-espresso/75">
          Special Requests &amp; Honeymoon Notes
          <textarea
            rows={3}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Share arrival time, honeymoon celebration details, or any special preferences..."
            className="border border-sand bg-white/70 px-3.5 py-2.5 text-sm text-espresso focus:border-olive focus:outline-none"
          />
        </label>

        <div className="bg-ivory-dark/60 border border-sand/80 p-4 text-xs text-espresso/80 space-y-2">
          <p className="flex items-center gap-1.5 font-semibold text-espresso">
            <Clock className="h-3.5 w-3.5 text-champagne" /> Villa Booking Policy
          </p>
          <p>{withBrand(content.booking_policy)}</p>
          <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={policyAccepted}
              onChange={(e) => setPolicyAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-olive"
              required
            />
            <span className="text-espresso">
              I accept the <BrandName /> booking and cancellation policies.
            </span>
          </label>
        </div>

        {submitError && (
          <div className="flex items-start gap-2 border border-red-300 bg-red-50 p-3.5 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || (availabilityCheck ? !availabilityCheck.available : false)}
          className="w-full bg-espresso text-ivory py-4 text-xs font-semibold uppercase tracking-[0.26em] transition hover:bg-olive disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Submitting Request...' : 'Submit Reservation Request'}
        </button>
      </form>
    </div>
  );
}
