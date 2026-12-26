'use client';

import { useMemo, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { getColomboToday } from '@/lib/dates';
import type { Booking, CurrencyCode, Guest, Payment, PropertySettings } from '@/lib/types';
import { printDocument, send, toast } from './platform/ui';

export function GuestsTab({
  guests,
  bookings,
  onRefresh,
}: {
  guests: Guest[];
  bookings: Booking[];
  onRefresh: () => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [editingNotes, setEditingNotes] = useState<{ id: string; notes: string } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.full_name.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.country.toLowerCase().includes(q)
    );
  }, [guests, query]);

  async function saveGuestNotes() {
    if (!editingNotes) return;
    const ok = await send('/api/admin/settings', 'PATCH', { action: 'update_guest', guest_id: editingNotes.id, notes: editingNotes.notes }, 'Notes saved');
    if (!ok) return;
    setEditingNotes(null);
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guests by name, email, country..."
          className="w-full border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm"
        />
      </div>

      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase">
            <tr>
              <th className="p-3.5">Guest</th>
              <th className="p-3.5">Phone / WhatsApp</th>
              <th className="p-3.5">Country</th>
              <th className="p-3.5">Bookings</th>
              <th className="p-3.5">Internal Notes</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.map((g) => {
              const gBookings = bookings.filter((b) => b.guest_id === g.id || b.guest_email === g.email);
              return (
                <tr key={g.id}>
                  <td className="p-3.5">
                    <p className="font-semibold text-espresso">{g.full_name}</p>
                    <p className="text-stone-500">{g.email}</p>
                  </td>
                  <td className="p-3.5">{g.phone || '—'}</td>
                  <td className="p-3.5">{g.country || '—'}</td>
                  <td className="p-3.5">{gBookings.length}</td>
                  <td className="p-3.5 max-w-xs truncate">{g.notes || '—'}</td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => setEditingNotes({ id: g.id, notes: g.notes })}
                      className="px-2.5 py-1 border border-stone-300 hover:border-espresso"
                    >
                      Edit Notes
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-stone-400">
                  No guests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editingNotes && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 space-y-4">
            <h3 className="text-sm font-semibold">Edit Guest Notes</h3>
            <textarea
              rows={4}
              value={editingNotes.notes}
              onChange={(e) => setEditingNotes({ ...editingNotes, notes: e.target.value })}
              className="w-full border border-stone-300 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNotes(null)}
                className="border border-stone-300 px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveGuestNotes}
                className="bg-olive text-white px-4 py-2 text-xs font-semibold"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function printReceipt(p: Payment, b: Booking | undefined, s: PropertySettings) {
  printDocument(`Receipt ${b?.booking_ref || ''}`, 'Payment receipt', [
    ['Receipt no.', p.id.slice(0, 8).toUpperCase()],
    ['Date', p.payment_date],
    ['Received from', b?.guest_name],
    ['Booking', b?.booking_ref],
    ['Stay', b ? `${b.checkin_date} to ${b.checkout_date}` : ''],
    ['Amount', `${p.currency} ${p.amount.toLocaleString()}`],
    ['Method', p.payment_method],
    ['Reference', p.payment_reference],
    ['Balance', b?.total_amount ? `${b.currency} ${Math.max(0, Math.round((b.total_amount - b.advance_amount) * 100) / 100).toLocaleString()}` : ''],
  ], { name: s.brand_name, address: s.address }, 'Thank you.');
}

export function PaymentsTab({
  bookings,
  payments,
  settings,
  onRefresh,
}: {
  bookings: Booking[];
  payments: Payment[];
  settings: PropertySettings;
  onRefresh: () => Promise<void>;
}) {
  const [bookingId, setBookingId] = useState(bookings[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(bookings[0]?.currency || 'USD');
  const [paymentDate, setPaymentDate] = useState(() => getColomboToday());
  const [method, setMethod] = useState('Bank Transfer');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: bookingId,
          amount: Number(amount),
          currency,
          payment_date: paymentDate,
          payment_method: method,
          payment_reference: reference,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to record payment.');
        return;
      }
      setAmount('');
      setReference('');
      setNotes('');
      toast('Payment recorded');
      await onRefresh();
    } catch {
      setError('No connection. Nothing was saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={recordPayment} className="lg:col-span-4 bg-white border border-stone-200 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-espresso">Record Manual Payment</h3>
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span>Booking *</span>
            <select
              required
              value={bookingId}
              onChange={(e) => {
                setBookingId(e.target.value);
                setCurrency(bookings.find((b) => b.id === e.target.value)?.currency || 'USD');
              }}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="">Select booking...</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_ref} — {b.guest_name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span>Amount *</span>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span>Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="USD">USD</option>
                <option value="LKR">LKR</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span>Payment Date</span>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span>Method</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Online Link">Online Link</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span>Reference</span>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Receipt / Transfer ID"
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span>Notes</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>
        {error && <p className="text-xs text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy || !bookingId}
          className="w-full bg-olive text-white py-2.5 text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
        >
          {busy ? 'Recording...' : 'Record Payment'}
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-espresso">Payment History &amp; Receipts</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Booking</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Method</th>
                <th className="p-3">Reference</th>
                <th className="p-3">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payments.map((p) => {
                const bk = bookings.find((b) => b.id === p.booking_id);
                return (
                  <tr key={p.id}>
                    <td className="p-3">{p.payment_date}</td>
                    <td className="p-3">
                      <span className="font-mono font-semibold">{bk?.booking_ref || '—'}</span>
                      <span className="block text-stone-500">{bk?.guest_name}</span>
                    </td>
                    <td className="p-3 font-semibold">
                      {p.currency} {p.amount.toLocaleString()}
                    </td>
                    <td className="p-3">{p.payment_method}</td>
                    <td className="p-3">{p.payment_reference || '—'}</td>
                    <td className="p-3">
                      <button type="button" aria-label={`Print receipt for ${bk?.booking_ref || p.id}`} onClick={() => printReceipt(p, bk, settings)} className="p-1.5 border border-stone-300 hover:border-espresso">
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-stone-400">
                    No payments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
