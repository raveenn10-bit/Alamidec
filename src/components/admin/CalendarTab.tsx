'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Trash2 } from 'lucide-react';
import { addDays, getColomboToday } from '@/lib/dates';
import type { AvailabilityBlock, Booking } from '@/lib/types';
import { confirmAction, send, toast } from './platform/ui';

export default function CalendarTab({
  bookings,
  blocks,
  onRefresh,
}: {
  bookings: Booking[];
  blocks: AvailabilityBlock[];
  onRefresh: () => Promise<void>;
}) {
  const today = getColomboToday();
  const [view, setView] = useState<'month' | 'week'>('month');
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [weekStart, setWeekStart] = useState(today);

  // Block form
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 2));
  const [reason, setReason] = useState('Owner Block');
  const [source, setSource] = useState<'Manual' | 'Airbnb' | 'Booking.com' | 'Maintenance'>('Manual');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const daysList = useMemo(() => {
    if (view === 'week') {
      return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    }
    const [y, m] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const pad = first.getUTCDay();
    const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const arr: Array<string | null> = Array(pad).fill(null);
    for (let d = 1; d <= total; d += 1) {
      arr.push(`${month}-${String(d).padStart(2, '0')}`);
    }
    return arr;
  }, [view, month, weekStart]);

  function shiftPeriod(delta: number) {
    if (view === 'week') {
      setWeekStart(addDays(weekStart, delta * 7));
      return;
    }
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }

  async function handleBlock(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
          reason,
          source,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not block dates.');
        return;
      }
      toast('Dates blocked');
      await onRefresh();
    } catch {
      setError('No connection. Nothing was saved.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUnblock(id: string) {
    if (!confirmAction('Open these dates again for booking?')) return;
    setBusy(true);
    try {
      if (await send(`/api/admin/blocks?id=${encodeURIComponent(id)}`, 'DELETE', undefined, 'Dates opened')) await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('month')}
              className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${
                view === 'month' ? 'bg-olive text-white border-olive' : 'border-stone-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setView('week')}
              className={`px-3 py-1.5 text-xs uppercase tracking-wider border ${
                view === 'week' ? 'bg-olive text-white border-olive' : 'border-stone-300'
              }`}
            >
              Weekly
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="border border-stone-300 p-1.5 hover:border-espresso"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold uppercase tracking-wider min-w-[120px] text-center">
              {view === 'month'
                ? new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })
                : `Week of ${weekStart}`}
            </span>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="border border-stone-300 p-1.5 hover:border-espresso"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-wider text-stone-500">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {daysList.map((dayStr, i) => {
            if (!dayStr) return <div key={`e-${i}`} className="min-h-[82px] bg-stone-50/40" />;
            const dayBookings = bookings.filter(
              (b) =>
                b.status !== 'Cancelled' &&
                b.status !== 'No Show' &&
                b.checkin_date <= dayStr &&
                b.checkout_date > dayStr
            );
            const dayBlock = blocks.find(
              (bl) => bl.start_date <= dayStr && bl.end_date > dayStr
            );

            return (
              <div
                key={dayStr}
                onClick={() => {
                  setStartDate(dayStr);
                  setEndDate(addDays(dayStr, 1));
                }}
                className={`min-h-[82px] border p-1.5 cursor-pointer transition text-left ${
                  dayStr === today ? 'border-champagne bg-amber-50/30' : 'border-stone-200 hover:border-olive'
                }`}
              >
                <p className="text-[11px] font-semibold text-stone-700">{dayStr.slice(8)}</p>
                <div className="mt-1 space-y-1">
                  {dayBookings.map((b) => (
                    <div
                      key={b.id}
                      title={`${b.guest_name} (${b.status})`}
                      className={`px-1 py-0.5 text-[10px] truncate rounded-sm ${
                        b.status === 'Confirmed' || b.status === 'Checked In'
                          ? 'bg-emerald-100 text-emerald-900'
                          : b.status === 'Pending'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {b.guest_name}
                    </div>
                  ))}
                  {dayBlock && (
                    <div className="px-1 py-0.5 text-[10px] truncate rounded-sm bg-stone-800 text-white">
                      {dayBlock.reason}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Block / Unblock Dates */}
      <div className="lg:col-span-4 space-y-6">
        <form onSubmit={handleBlock} className="bg-white border border-stone-200 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-espresso flex items-center gap-2">
            <Lock className="h-4 w-4 text-champagne" /> Block Unavailable Dates
          </h3>
          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span>Start Date</span>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span>End Date (Checkout / Reopen)</span>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span>Source / Channel</span>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as typeof source)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="Manual">Manual Owner Block</option>
                <option value="Airbnb">Airbnb Hold</option>
                <option value="Booking.com">Booking.com Hold</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span>Reason</span>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-espresso text-white py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-olive transition"
          >
            {busy ? 'Blocking...' : 'Block Dates'}
          </button>
        </form>

        <ChannelSync onRefresh={onRefresh} />

        <div className="bg-white border border-stone-200 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-espresso">Active Date Blocks</h3>
          <div className="divide-y divide-stone-100 text-xs">
            {blocks.map((bl) => (
              <div key={bl.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-espresso">
                    {bl.start_date} → {bl.end_date}
                  </p>
                  <p className="text-stone-500">
                    {bl.reason} · {bl.source}
                  </p>
                </div>
                {bl.external ? (
                  <span className="text-stone-400 text-[11px]">synced</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUnblock(bl.id)}
                    title="Unblock dates"
                    aria-label={`Unblock ${bl.start_date}`}
                    className="p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {blocks.length === 0 && (
              <p className="text-stone-400 py-4 text-center">No blocked date ranges.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type SyncStatus = Record<string, { at: string; ok: boolean; message: string }>;

/** Two-way calendar link with Airbnb and Booking.com. */
function ChannelSync({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const [data, setData] = useState<{ feed_path: string; status: SyncStatus } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch('/api/admin/calendar', { cache: 'no-store' }).catch(() => null);
    if (r?.ok) setData(await r.json());
  }, []);
  useEffect(() => { load(); }, [load]);

  async function sync() {
    setBusy(true);
    const r = await send<{ status: SyncStatus }>('/api/admin/calendar', 'POST', {});
    setBusy(false);
    if (!r) return;
    const bad = Object.entries(r.status).filter(([, v]) => !v.ok);
    if (bad.length) toast(bad.map(([k, v]) => `${k}: ${v.message}`).join(' · '), 'error');
    else toast(Object.keys(r.status).length ? 'Calendars synced' : 'No Airbnb or Booking.com link saved yet (Settings & Security).');
    await Promise.all([load(), onRefresh()]);
  }

  const link = data ? `${window.location.origin}${data.feed_path}` : '';
  return (
    <div className="bg-white border border-stone-200 p-5 space-y-3 text-xs">
      <h3 className="text-sm font-semibold text-espresso">Airbnb &amp; Booking.com calendars</h3>
      {data && Object.entries(data.status).map(([k, v]) => (
        <p key={k} className={v.ok ? 'text-emerald-800' : 'text-red-700'}>{k}: {v.message} · {new Date(v.at).toLocaleString()}</p>
      ))}
      {data && Object.keys(data.status).length === 0 && <p className="text-stone-500">Paste the Airbnb / Booking.com calendar links in Settings &amp; Security to bring their dates here.</p>}
      <button type="button" onClick={sync} disabled={busy} className="w-full border border-stone-300 py-2 uppercase tracking-wider hover:border-espresso disabled:opacity-50">{busy ? 'Syncing…' : 'Sync now'}</button>
      <label className="block space-y-1">
        <span>Villa calendar link (paste into Airbnb and Booking.com)</span>
        <input readOnly value={link} onFocus={(e) => e.target.select()} className="w-full border border-stone-300 px-3 py-2 bg-stone-50" />
      </label>
      <p className="text-stone-500">Airbnb and Booking.com re-read this link only every few hours, so confirm bookings promptly.</p>
    </div>
  );
}
