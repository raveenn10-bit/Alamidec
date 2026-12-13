'use client';

import type { AlamiDatabase } from '@/lib/types';
import {
  CalendarCheck,
  Clock,
  CreditCard,
  Inbox,
  TrendingUp,
  Users,
} from 'lucide-react';

interface Metrics {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  upcomingArrivals: number;
  upcomingDepartures: number;
  currentGuests: number;
  monthlyRevenueUSD: number;
  occupancyRate: number;
  availableDatesThisMonth: number;
  outstandingPaymentsUSD: number;
  newInquiriesCount: number;
}

export default function OverviewTab({
  metrics,
  data,
  onNavigate,
}: {
  metrics: Metrics;
  data: Omit<AlamiDatabase, 'admin_users'> & { admin_users: Array<Record<string, unknown>> };
  onNavigate: (tab: string) => void;
}) {
  const kpis = [
    { label: 'Total Bookings', value: metrics.totalBookings, icon: CalendarCheck },
    { label: 'Pending Requests', value: metrics.pendingBookings, icon: Clock },
    { label: 'Confirmed Stays', value: metrics.confirmedBookings, icon: CalendarCheck },
    { label: 'Upcoming Arrivals (7d)', value: metrics.upcomingArrivals, icon: Users },
    { label: 'Upcoming Departures (7d)', value: metrics.upcomingDepartures, icon: Users },
    { label: 'Current Guests In-House', value: metrics.currentGuests, icon: Users },
    {
      label: 'Monthly Revenue (USD)',
      value: `$${metrics.monthlyRevenueUSD.toLocaleString()}`,
      icon: TrendingUp,
    },
    { label: 'Month Occupancy Rate', value: `${metrics.occupancyRate}%`, icon: TrendingUp },
    {
      label: 'Available Days This Month',
      value: metrics.availableDatesThisMonth,
      icon: CalendarCheck,
    },
    {
      label: 'Outstanding Balances',
      value: `$${metrics.outstandingPaymentsUSD.toLocaleString()}`,
      icon: CreditCard,
    },
    { label: 'New Inquiries', value: metrics.newInquiriesCount, icon: Inbox },
  ];

  // Build 6-month revenue bar data from actual payments
  const monthBuckets: Array<{ label: string; total: number }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const total = data.payments
      .filter((p) => p.payment_date.startsWith(key))
      .reduce((sum, p) => {
        if (p.currency === 'USD') return sum + p.amount;
        return sum + p.amount / (data.property_settings.lkr_per_usd || 300);
      }, 0);
    monthBuckets.push({ label, total: Math.round(total) });
  }
  const maxRev = Math.max(100, ...monthBuckets.map((b) => b.total));

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-stone-200 p-4 rounded-sm space-y-2"
            >
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-[11px] uppercase tracking-wider font-medium">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-champagne" />
              </div>
              <p className="text-2xl font-semibold text-espresso">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Trend Chart */}
        <div className="lg:col-span-7 bg-white border border-stone-200 p-6 rounded-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-espresso">6-Month Collected Revenue (USD Eq.)</h3>
              <p className="text-xs text-stone-500">Calculated directly from recorded payments</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-olive hover:underline"
            >
              Full Reports →
            </button>
          </div>
          <div className="h-48 flex items-end gap-4 pt-4">
            {monthBuckets.map((b) => {
              const pct = Math.max(4, Math.round((b.total / maxRev) * 100));
              return (
                <div key={b.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] text-stone-500">${b.total}</span>
                  <div
                    className="w-full bg-olive/85 rounded-t-sm transition-all"
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-xs font-medium text-stone-600">{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Bookings & Inquiries */}
        <div className="lg:col-span-5 bg-white border border-stone-200 p-6 rounded-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-espresso">Recent Reservations</h3>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-medium text-olive hover:underline"
            >
              Manage All →
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {data.bookings.slice(0, 5).map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-espresso">{b.guest_name}</p>
                  <p className="text-stone-500">
                    {b.checkin_date} → {b.checkout_date} · {b.booking_ref}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-sm bg-stone-100 text-stone-700 font-medium">
                  {b.status}
                </span>
              </div>
            ))}
            {data.bookings.length === 0 && (
              <p className="text-xs text-stone-400 py-6 text-center">
                No reservations recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
