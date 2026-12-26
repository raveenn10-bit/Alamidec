'use client';

import { useMemo, useState } from 'react';
import { Download, Mail, MessageCircle, Printer } from 'lucide-react';
import { send } from './platform/ui';
import type {
  AuditLog,
  Booking,
  Inquiry,
  InquiryStatus,
  Payment,
  PropertySettings,
} from '@/lib/types';

export function InquiriesTab({
  inquiries,
  onRefresh,
}: {
  inquiries: Inquiry[];
  onRefresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  async function updateInquiry(id: string, status: InquiryStatus, internal_notes: string) {
    setBusy(true);
    try {
      if (await send('/api/admin/inquiries', 'PATCH', { id, status, internal_notes }, 'Saved')) await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {inquiries.map((inq) => {
        const cleanPhone = inq.guest_phone.replace(/[^\d]/g, '');
        return (
          <div key={inq.id} className="bg-white border border-stone-200 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="px-2 py-0.5 bg-stone-100 text-stone-700 uppercase text-[10px] font-semibold">
                  {inq.inquiry_type}
                </span>
                <h4 className="text-sm font-semibold text-espresso mt-1.5">
                  {inq.subject || 'Villa Inquiry'} — {inq.guest_name}
                </h4>
                <p className="text-stone-500">
                  {inq.guest_email} · {inq.guest_phone || 'No phone'} ·{' '}
                  {inq.created_at.slice(0, 10)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${inq.guest_email}?subject=${encodeURIComponent(`Re: ${inq.subject || 'ALAMI Villas Inquiry'}`)}`}
                  className="inline-flex items-center gap-1 border border-stone-300 px-3 py-1.5 hover:border-espresso"
                >
                  <Mail className="h-3.5 w-3.5" /> Email
                </a>
                {cleanPhone && (
                  <a
                    href={`https://wa.me/${cleanPhone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-stone-300 px-3 py-1.5 hover:border-espresso"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                )}
                <select
                  disabled={busy}
                  value={inq.status}
                  onChange={(e) =>
                    updateInquiry(inq.id, e.target.value as InquiryStatus, inq.internal_notes)
                  }
                  className="border border-stone-300 px-2.5 py-1.5 font-medium"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
            <p className="text-sm text-espresso/85 bg-stone-50 p-3 whitespace-pre-line">{inq.message}</p>
            <NoteEditor key={inq.updated_at} value={inq.internal_notes} busy={busy} onSave={(n) => updateInquiry(inq.id, inq.status, n)} />
          </div>
        );
      })}
      {inquiries.length === 0 && (
        <div className="bg-white border border-stone-200 p-10 text-center text-xs text-stone-400">
          No inquiries received yet.
        </div>
      )}
    </div>
  );
}

function NoteEditor({ value, busy, onSave }: { value: string; busy: boolean; onSave: (v: string) => void }) {
  const [note, setNote] = useState(value);
  return (
    <div className="flex gap-2">
      <input aria-label="Internal note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note (not shown to the guest)" className="flex-1 border border-stone-300 px-3 py-2 text-xs" />
      <button type="button" disabled={busy || note === value} onClick={() => onSave(note)} className="border border-stone-300 px-3 py-2 text-xs hover:border-espresso disabled:opacity-40">Save note</button>
    </div>
  );
}

export function ReportsTab({
  bookings,
  payments,
  settings,
}: {
  bookings: Booking[];
  payments: Payment[];
  settings: PropertySettings;
}) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (fromDate && b.checkin_date < fromDate) return false;
      if (toDate && b.checkin_date > toDate) return false;
      return true;
    });
  }, [bookings, fromDate, toDate]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (fromDate && p.payment_date < fromDate) return false;
      if (toDate && p.payment_date > toDate) return false;
      return true;
    });
  }, [payments, fromDate, toDate]);

  const totalCollectedUSD = filteredPayments.reduce((sum, p) => {
    if (p.currency === 'USD') return sum + p.amount;
    return sum + p.amount / (settings.lkr_per_usd || 300);
  }, 0);

  const bySource = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of filteredBookings) {
      map[b.source] = (map[b.source] || 0) + 1;
    }
    return Object.entries(map);
  }, [filteredBookings]);

  function exportCsv() {
    const headers = [
      'Booking Ref',
      'Guest Name',
      'Email',
      'Check-in',
      'Check-out',
      'Nights',
      'Guests',
      'Source',
      'Status',
      'Currency',
      'Total Amount',
      'Advance Paid',
      'Payment Status',
    ];
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const rows = filteredBookings.map((b) => [
      b.booking_ref,
      cell(b.guest_name),
      cell(b.guest_email),
      b.checkin_date,
      b.checkout_date,
      b.nights,
      b.guests_count,
      b.source,
      b.status,
      b.currency,
      b.total_amount ?? '',
      b.advance_amount,
      b.payment_status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alami-bookings-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-end justify-between gap-4 no-print">
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="space-y-1">
            <span>From Date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="block border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>To Date</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="block border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 bg-olive text-white px-4 py-2 text-xs font-semibold uppercase tracking-wider"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 border border-stone-300 px-4 py-2 text-xs uppercase tracking-wider"
          >
            <Printer className="h-4 w-4" /> Print Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 p-5">
          <p className="text-xs uppercase text-stone-500">Filtered Bookings</p>
          <p className="text-2xl font-semibold text-espresso mt-1">{filteredBookings.length}</p>
        </div>
        <div className="bg-white border border-stone-200 p-5">
          <p className="text-xs uppercase text-stone-500">Collected Payments (USD Eq.)</p>
          <p className="text-2xl font-semibold text-espresso mt-1">
            ${Math.round(totalCollectedUSD).toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-stone-200 p-5">
          <p className="text-xs uppercase text-stone-500">Booking Sources</p>
          <div className="mt-1 text-xs space-y-1">
            {bySource.map(([src, cnt]) => (
              <p key={src} className="flex justify-between">
                <span>{src}</span>
                <span className="font-semibold">{cnt}</span>
              </p>
            ))}
            {bySource.length === 0 && <p className="text-stone-400">No data</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsTab({
  settings,
  integrations,
  auditLogs,
  staff,
  userRole,
  onRefresh,
}: {
  settings: PropertySettings;
  integrations: Record<string, boolean>;
  auditLogs: AuditLog[];
  staff: { id: string; full_name: string; email: string; role: string; last_login_at: string | null }[];
  userRole: string;
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState(settings);
  const [newPassword, setNewPassword] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'manager' | 'staff' | 'developer'>('staff');
  const [staffPass, setStaffPass] = useState('');
  const [msg, setMsg] = useState('');

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const r = await send<{ calendars?: Record<string, { ok: boolean; message: string }> }>('/api/admin/settings', 'PATCH', { settings: form });
    if (r) {
      const calendars = Object.entries(r.calendars || {}).map(([k, v]) => `${k}: ${v.ok ? v.message : `problem: ${v.message}`}`).join(' · ');
      setMsg(`Villa settings updated.${calendars ? ` ${calendars}` : ''}`);
      await onRefresh();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (await send('/api/admin/settings', 'PATCH', { action: 'change_password', new_password: newPassword })) {
      setNewPassword('');
      setMsg('Password updated securely.');
    }
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (await send('/api/admin/settings', 'PATCH', { action: 'add_staff', full_name: staffName, email: staffEmail, role: staffRole, password: staffPass })) {
      setStaffName('');
      setStaffEmail('');
      setStaffPass('');
      setMsg('Staff account created.');
      await onRefresh();
    }
  }

  return (
    <div className="space-y-8">
      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 text-xs font-medium">
          {msg}
        </div>
      )}

      {/* Property & Integrations Settings */}
      <form onSubmit={saveSettings} className="bg-white border border-stone-200 p-6 space-y-5">
        <h3 className="text-sm font-semibold text-espresso">Villa Configuration &amp; Channels</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span>Brand Name</span>
            <input
              type="text"
              value={form.brand_name}
              onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span>Address</span>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>WhatsApp Number (Digits Only, e.g. 9477...)</span>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Contact Email</span>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Contact Phone</span>
            <input
              type="text"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Airbnb iCal Sync URL (Optional)</span>
            <input
              type="url"
              value={form.airbnb_ical_url}
              onChange={(e) => setForm({ ...form, airbnb_ical_url: e.target.value })}
              placeholder="https://www.airbnb.com/calendar/ical/..."
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Booking.com iCal Sync URL (Optional)</span>
            <input
              type="url"
              value={form.bookingcom_ical_url}
              onChange={(e) => setForm({ ...form, bookingcom_ical_url: e.target.value })}
              placeholder="https://admin.booking.com/..."
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span>Check-in Time</span>
            <input type="time" value={form.checkin_time} onChange={(e) => setForm({ ...form, checkin_time: e.target.value })} className="w-full border border-stone-300 px-3 py-2 text-sm" />
          </label>
          <label className="space-y-1">
            <span>Check-out Time</span>
            <input type="time" value={form.checkout_time} onChange={(e) => setForm({ ...form, checkout_time: e.target.value })} className="w-full border border-stone-300 px-3 py-2 text-sm" />
          </label>
          <label className="space-y-1">
            <span>Max Guests</span>
            <input
              type="number"
              min={1}
              max={4}
              value={form.max_guests}
              onChange={(e) => setForm({ ...form, max_guests: Number(e.target.value) })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.notify_admin_email}
              onChange={(e) => setForm({ ...form, notify_admin_email: e.target.checked })}
            />
            Notify Admin on New Bookings
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.notify_guest_email}
              onChange={(e) => setForm({ ...form, notify_guest_email: e.target.checked })}
            />
            Send Guest Confirmation Emails
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            className="bg-olive text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider"
          >
            Save Settings
          </button>
          <a
            href="/api/admin/settings"
            className="inline-flex items-center gap-2 border border-stone-300 px-4 py-2 text-xs uppercase tracking-wider hover:border-espresso"
          >
            <Download className="h-3.5 w-3.5" /> Download Database Backup (JSON)
          </a>
        </div>
      </form>

      {/* Integration Status + Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-espresso">Integration Readiness</h3>
          <div className="divide-y divide-stone-100 text-xs">
            {[
              ['Database', integrations.database],
              ['Transactional Email (Resend)', integrations.email],
              ['WhatsApp Direct Inquiry', integrations.whatsapp],
              ['Airbnb iCal Feed', integrations.airbnbIcal],
              ['Booking.com iCal Feed', integrations.bookingComIcal],
            ].map(([name, active]) => (
              <div key={String(name)} className="py-2.5 flex justify-between">
                <span>{name}</span>
                <span
                  className={`font-semibold ${
                    active ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {active ? 'Configured' : 'Optional / Not Connected'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={changePassword} className="bg-white border border-stone-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-espresso">Change Your Password</h3>
          <label className="block text-xs space-y-1">
            <span>New Password (min. 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="bg-espresso text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider"
          >
            Update Password
          </button>
        </form>
      </div>

      {userRole === 'owner' && (
        <form onSubmit={addStaff} className="bg-white border border-stone-200 p-6 space-y-4">
          <h3 className="text-sm font-semibold text-espresso">Add Staff / Manager Account</h3>
          <ul className="divide-y divide-stone-100 text-xs">
            {staff.map((u) => (
              <li key={u.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span><strong className="text-espresso">{u.full_name}</strong> · {u.email}</span>
                <span className="text-stone-500">{u.role} · {u.last_login_at ? `last sign-in ${u.last_login_at.slice(0, 10)}` : 'never signed in'}</span>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              className="border border-stone-300 px-3 py-2 text-sm"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as 'manager' | 'staff' | 'developer')}
              className="border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option><option value="developer">Developer</option>
            </select>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Initial Password"
              value={staffPass}
              onChange={(e) => setStaffPass(e.target.value)}
              className="border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-olive text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider"
          >
            Create Staff Access
          </button>
        </form>
      )}

      {/* Audit Logs */}
      <div className="bg-white border border-stone-200 p-6 space-y-3">
        <h3 className="text-sm font-semibold text-espresso">Recent Audit Logs</h3>
        <div className="max-h-64 overflow-y-auto divide-y divide-stone-100 text-xs">
          {auditLogs.slice(0, 30).map((log) => (
            <div key={log.id} className="py-2 flex justify-between gap-4">
              <span>
                <strong className="text-espresso">{log.action}</strong> ({log.entity_type}) by{' '}
                {log.actor_email}
              </span>
              <span className="text-stone-400 shrink-0">{log.created_at.slice(0, 19)}</span>
            </div>
          ))}
          {auditLogs.length === 0 && (
            <p className="text-stone-400 py-4 text-center">No audit entries yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
