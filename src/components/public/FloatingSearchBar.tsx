'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Users, ArrowRight } from 'lucide-react';
import { addDays, getColomboToday } from '@/lib/dates';

export default function FloatingSearchBar({ maxGuests = 4 }: { maxGuests?: number }) {
  const router = useRouter();
  const today = getColomboToday();
  const [checkin, setCheckin] = useState(addDays(today, 7));
  const [checkout, setCheckout] = useState(addDays(today, 10));
  const [guests, setGuests] = useState(2);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({
      checkin,
      checkout,
      guests: String(guests),
    });
    router.push(`/book?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl bg-ivory/95 text-espresso backdrop-blur-md shadow-2xl border border-sand/70 p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
    >
      <label className="flex flex-col px-3 py-1.5 border-b sm:border-b-0 sm:border-r border-sand/60">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-olive font-semibold">
          <Calendar className="h-3 w-3 text-champagne" />
          Check-in
        </span>
        <input
          type="date"
          min={today}
          value={checkin}
          onChange={(e) => {
            const val = e.target.value;
            setCheckin(val);
            if (checkout <= val) {
              setCheckout(addDays(val, 1));
            }
          }}
          className="mt-1 bg-transparent text-sm font-medium text-espresso focus:outline-none"
          required
        />
      </label>

      <label className="flex flex-col px-3 py-1.5 border-b sm:border-b-0 sm:border-r border-sand/60">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-olive font-semibold">
          <Calendar className="h-3 w-3 text-champagne" />
          Check-out
        </span>
        <input
          type="date"
          min={addDays(checkin, 1)}
          value={checkout}
          onChange={(e) => setCheckout(e.target.value)}
          className="mt-1 bg-transparent text-sm font-medium text-espresso focus:outline-none"
          required
        />
      </label>

      <label className="flex flex-col px-3 py-1.5">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-olive font-semibold">
          <Users className="h-3 w-3 text-champagne" />
          Guests
        </span>
        <select
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
          className="mt-1 bg-transparent text-sm font-medium text-espresso focus:outline-none"
        >
          {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'Guest' : 'Guests'}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="group flex items-center justify-center gap-2 bg-olive text-ivory px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] transition-all duration-300 hover:bg-espresso"
      >
        Check Availability
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </button>
    </form>
  );
}
