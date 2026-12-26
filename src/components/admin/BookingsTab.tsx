'use client';

import { useMemo, useState } from 'react';
import { Plus, Printer, Search } from 'lucide-react';
import type { Booking, BookingSource, BookingStatus, CurrencyCode, PropertySettings } from '@/lib/types';
import { printDocument } from './platform/ui';

/** Confirmation sheet for one booking. */
function printBooking(b: Booking, s: PropertySettings) {
  const money = (n: number) => `${b.currency} ${n.toLocaleString()}`;
  printDocument(`${b.booking_ref} ${b.guest_name}`, b.status === 'Confirmed' ? 'Booking confirmation' : 'Booking details', [
    ['Reference', b.booking_ref],
    ['Status', b.status],
    ['Guest', b.guest_name],
    ['Email', b.guest_email],
    ['Phone', b.guest_phone],
    ['Check-in', `${b.checkin_date}, from ${s.checkin_time}`],
    ['Check-out', `${b.checkout_date}, by ${s.checkout_time}`],
    ['Nights', b.nights],
    ['Guests', b.guests_count],
    ['Total', b.total_amount ? money(b.total_amount) : 'To be confirmed'],
    ['Paid', b.advance_amount ? money(b.advance_amount) : ''],
    ['Balance', b.total_amount ? money(Math.max(0, Math.round((b.total_amount - b.advance_amount) * 100) / 100)) : ''],
    ['Special requests', b.special_requests],
  ], { name: s.brand_name, address: s.address }, [s.contact_phone, s.contact_email].filter(Boolean).join(' · '));
}

const STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Checked In',
  'Checked Out',
  'Cancelled',
  'No Show',
];

export default function BookingsTab({
  bookings,
  maxGuests,
  settings,
  onRefresh,
}: {
  bookings: Booking[];
  maxGuests: number;
  settings: PropertySettings;
  onRefresh: () => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // New manual booking fields
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [checkin, setCheckin] = useState('');
  const [checkout, setCheckout] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [source, setSource] = useState<BookingSource>('Manual');
  const [status, setStatus] = useState<BookingStatus>('Confirmed');
  const [internalNotes, setInternalNotes] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(settings.default_currency);
  const [total, setTotal] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.booking_ref.toLowerCase().includes(q) ||
        b.guest_name.toLowerCase().includes(q) ||
        b.guest_email.toLowerCase().includes(q) ||
        b.guest_phone.toLowerCase().includes(q)
      );
    });
  }, [bookings, query, statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest_name: guestName,
          guest_email: guestEmail,
          guest_phone: guestPhone,
          guest_country: guestCountry,
          checkin_date: checkin,
          checkout_date: checkout,
          guests_count: guestsCount,
          source,
          status,
          currency,
          total_amount: total === '' ? undefined : Number(total),
          internal_notes: internalNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create booking.');
        return;
      }
      setShowCreate(false);
      setGuestName('');
      setGuestEmail('');
      setGuestPhone('');
      setInternalNotes('');
      setGuestCountry('');
      setCheckin('');
      setCheckout('');
      setTotal('');
      await onRefresh();
    } catch {
      setError('No connection. Nothing was saved.');
    } finally {
      setBusy(false);
    }
  }

  async function updateBooking(id: string, patch: Record<string, unknown>) {
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Update failed.');
        return;
      }
      setEditing(null);
      await onRefresh();
    } catch {
      setError('No connection. Nothing was saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, guest, email..."
              className="border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm w-64 focus:border-olive focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-stone-300 bg-white px-3 py-2 text-sm focus:border-olive focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 bg-olive text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-espresso transition"
        >
          <Plus className="h-4 w-4" />
          New Manual Booking
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-xs">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-stone-200 p-6 space-y-4 rounded-sm"
        >
          <h3 className="text-sm font-semibold text-espresso">Create Manual / Channel Booking</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span>Guest Name *</span>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Guest Email *</span>
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Phone / WhatsApp *</span>
              <input
                type="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Check-in *</span>
              <input
                type="date"
                required
                value={checkin}
                onChange={(e) => setCheckin(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Check-out *</span>
              <input
                type="date"
                required
                value={checkout}
                onChange={(e) => setCheckout(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Guests (Max {maxGuests})</span>
              <select
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span>Source</span>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookingSource)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                {(['Manual', 'WhatsApp', 'Airbnb', 'Booking.com', 'Website'] as BookingSource[]).map(
                  (src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  )
                )}
              </select>
            </label>
            <label className="space-y-1">
              <span>Initial Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span>Total price (blank = use Pricing)</span>
              <span className="flex">
                <select aria-label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="border border-r-0 border-stone-300 px-2 py-2 text-sm">
                  <option>USD</option>
                  <option>LKR</option>
                </select>
                <input type="number" min={0} step="0.01" value={total} onChange={(e) => setTotal(e.target.value)} className="w-full border border-stone-300 px-3 py-2 text-sm" />
              </span>
            </label>
            <label className="space-y-1">
              <span>Country</span>
              <input
                type="text"
                value={guestCountry}
                onChange={(e) => setGuestCountry(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <label className="block text-xs space-y-1">
            <span>Internal Notes</span>
            <input
              type="text"
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className="bg-olive text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider"
            >
              {busy ? 'Saving...' : 'Save Booking'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="border border-stone-300 px-5 py-2 text-xs uppercase tracking-wider"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Bookings Table */}
      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Ref</th>
              <th className="p-3.5">Guest</th>
              <th className="p-3.5">Dates</th>
              <th className="p-3.5">Party</th>
              <th className="p-3.5">Source</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.map((b) => (
              <tr key={b.id} className="hover:bg-stone-50/60">
                <td className="p-3.5 font-mono font-semibold">{b.booking_ref}</td>
                <td className="p-3.5">
                  <p className="font-semibold text-espresso">{b.guest_name}</p>
                  <p className="text-stone-500">{b.guest_email}</p>
                </td>
                <td className="p-3.5">
                  <p>{b.checkin_date}</p>
                  <p className="text-stone-500">to {b.checkout_date} ({b.nights}n)</p>
                </td>
                <td className="p-3.5">{b.guests_count}</td>
                <td className="p-3.5">{b.source}</td>
                <td className="p-3.5">
                  <span
                    className={`px-2 py-0.5 rounded-sm font-medium ${
                      b.status === 'Confirmed' || b.status === 'Checked In'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : b.status === 'Pending'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : b.status === 'Cancelled' || b.status === 'No Show'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {b.status}
                  </span>
                </td>
                <td className="p-3.5">
                  <p>{b.payment_status}</p>
                  <p className="text-stone-500">
                    {b.total_amount ? `${b.currency} ${b.total_amount}` : 'Inquiry'}
                  </p>
                </td>
                <td className="p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {b.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateBooking(b.id, { status: 'Confirmed' })}
                        className="px-2 py-1 bg-olive text-white text-[11px] hover:bg-espresso"
                      >
                        Confirm
                      </button>
                    )}
                    {b.status === 'Confirmed' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateBooking(b.id, { status: 'Checked In' })}
                        className="px-2 py-1 bg-blue-700 text-white text-[11px]"
                      >
                        Check In
                      </button>
                    )}
                    {b.status === 'Checked In' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateBooking(b.id, { status: 'Checked Out' })}
                        className="px-2 py-1 bg-stone-700 text-white text-[11px]"
                      >
                        Check Out
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { setError(''); setEditing(b); }}
                      className="px-2 py-1 border border-stone-300 text-[11px] hover:border-espresso"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => printBooking(b, settings)}
                      title="Print confirmation"
                      className="p-1 border border-stone-300 hover:border-espresso"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-stone-400">
                  No bookings match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Booking Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-stone-200 shadow-xl">
            <h3 className="text-base font-semibold text-espresso">
              Edit Booking {editing.booking_ref}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span>Status</span>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as BookingStatus })
                  }
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span>Total Amount ({editing.currency})</span>
                <input
                  type="number"
                  value={editing.total_amount ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      total_amount: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Check-in</span>
                <input
                  type="date"
                  value={editing.checkin_date}
                  onChange={(e) => setEditing({ ...editing, checkin_date: e.target.value })}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span>Check-out</span>
                <input
                  type="date"
                  value={editing.checkout_date}
                  onChange={(e) => setEditing({ ...editing, checkout_date: e.target.value })}
                  className="w-full border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="block text-xs space-y-1">
              <span>Guests</span>
              <select value={editing.guests_count} onChange={(e) => setEditing({ ...editing, guests_count: Number(e.target.value) })} className="w-full border border-stone-300 px-3 py-2 text-sm">
                {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className="block text-xs space-y-1">
              <span>Special Requests</span>
              <textarea
                rows={2}
                value={editing.special_requests}
                onChange={(e) => setEditing({ ...editing, special_requests: e.target.value })}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span>Internal Admin Notes</span>
              <textarea
                rows={2}
                value={editing.internal_notes}
                onChange={(e) => setEditing({ ...editing, internal_notes: e.target.value })}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            {error && <p role="alert" className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="border border-stone-300 px-4 py-2 text-xs uppercase tracking-wider"
              >
                Close
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  updateBooking(editing.id, {
                    status: editing.status,
                    total_amount: editing.total_amount,
                    guests_count: editing.guests_count,
                    checkin_date: editing.checkin_date,
                    checkout_date: editing.checkout_date,
                    special_requests: editing.special_requests,
                    internal_notes: editing.internal_notes,
                  })
                }
                className="bg-olive text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
