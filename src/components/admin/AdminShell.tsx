'use client';

import { BrandLockup, BrandName, withBrand } from '@/components/public/Brand';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3,
  Bot,
  Calendar,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Megaphone,
  MessagesSquare,
  Plug,
  ShieldCheck,
  CalendarCheck,
  CreditCard,
  ExternalLink,
  FileEdit,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { AlamiDatabase } from '@/lib/types';
import OverviewTab from './OverviewTab';
import BookingsTab from './BookingsTab';
import CalendarTab from './CalendarTab';
import PricingTab from './PricingTab';
import { GuestsTab, PaymentsTab } from './GuestsPaymentsTab';
import { ContentTab, GalleryTab } from './ContentGalleryTab';
import { InquiriesTab, ReportsTab, SettingsTab } from './InquiriesReportsSettingsTab';
import AiConciergeTab from './platform/AiConciergeTab';
import InboxTab from './platform/InboxTab';
import MarketingSeoTab from './platform/MarketingSeoTab';
import IntegrationsTab from './platform/IntegrationsTab';
import PagesBrandTab from './platform/PagesBrandTab';
import { ChecklistTab } from './platform/ChecklistTab';
import { ExtrasTab, PrivacyTab } from './platform/ExtrasPrivacyTabs';
import { Toaster, toast } from './platform/ui';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'calendar', label: 'Availability', icon: Calendar },
  { id: 'pricing', label: 'Pricing', icon: Tag },
  { id: 'guests', label: 'Guests', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'content', label: 'Website CMS', icon: FileEdit },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'inquiries', label: 'Inquiries', icon: Inbox },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'inbox', label: 'AI Inbox', icon: MessagesSquare },
  { id: 'ai', label: 'AI Concierge', icon: Bot },
  { id: 'marketing', label: 'Marketing & SEO', icon: Megaphone },
  { id: 'pages', label: 'Policies & Brand', icon: FileText },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'checklist', label: 'Onboarding Checklist', icon: ClipboardCheck },
  { id: 'extras', label: 'Phase 2 Features', icon: FlaskConical },
  { id: 'privacy', label: 'Privacy & Consent', icon: ShieldCheck },
  { id: 'settings', label: 'Settings & Security', icon: Settings },
];

interface DashboardPayload {
  session: { sub: string; email: string; fullName: string; role: string };
  storage: 'postgres' | 'local-file' | 'ephemeral';
  integrations: Record<string, boolean>;
  metrics: {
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
  };
  data: Omit<AlamiDatabase, 'admin_users'> & { admin_users: Array<Record<string, unknown>> };
}

export default function AdminShell() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (!res.ok) throw new Error();
      setPayload(await res.json());
    } catch {
      setFailed(true);
      toast('Could not load the latest data. Please try Refresh Data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    router.replace('/admin/login');
    router.refresh();
  }

  if (!payload && !loading && failed) {
    return (
      <div className="min-h-screen bg-[#F4F3EF] flex flex-col items-center justify-center gap-4 text-sm text-espresso">
        <p>The admin data could not be loaded.</p>
        <button type="button" onClick={loadDashboard} className="bg-espresso text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider">Try again</button>
      </div>
    );
  }

  if (loading || !payload) {
    return (
      <div className="min-h-screen bg-[#F4F3EF] flex items-center justify-center text-xs uppercase tracking-[0.26em] text-stone-500">
        Loading <BrandName villas={false} /> Management System...
      </div>
    );
  }

  const role = payload.session.role;
  const visibleTabs = TABS;
  const currentTabMeta = visibleTabs.find((t) => t.id === activeTab) || visibleTabs[0];

  return (
    <div data-admin className="min-h-screen bg-[#F4F3EF] text-espresso flex">
      <Toaster />
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-espresso text-ivory shrink-0 no-print">
        <div className="p-6 border-b border-ivory/10">
          <BrandLockup className="text-4xl text-ivory" />
          <p className="text-[10px] uppercase tracking-[0.3em] text-champagne mt-3">
            Villa Management
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium rounded-sm transition text-left ${
                  active
                    ? 'bg-champagne text-espresso font-semibold'
                    : 'text-sand/85 hover:bg-ivory/10 hover:text-ivory'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-ivory/10 space-y-3 text-xs">
          <div className="text-sand/75">
            <p className="font-semibold text-ivory truncate">{payload.session.fullName}</p>
            <p className="text-[11px] uppercase tracking-wider text-champagne">
              {payload.session.role}
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 text-sand/85 hover:text-ivory transition"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-300 hover:text-red-200 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[80vw] h-[100dvh] bg-espresso text-ivory flex flex-col p-4">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between pb-4 border-b border-ivory/10">
                <BrandLockup className="text-3xl" />
                <button type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} className="p-2">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pb-3">
                {visibleTabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13px] text-left rounded-sm ${
                        activeTab === tab.id
                          ? 'bg-champagne text-espresso font-semibold'
                          : 'text-sand/85'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 text-xs text-red-300 pt-4 border-t border-ivory/10"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-stone-200 px-5 sm:px-8 py-4 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 border border-stone-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-espresso">{currentTabMeta.label}</h1>
              <p className="text-[11px] text-stone-500">
                {withBrand(payload.data.property_settings.brand_name)} · Timezone:{' '}
                {payload.data.property_settings.timezone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="border border-stone-300 px-3 py-1.5 text-xs hover:border-espresso transition"
          >
            Refresh Data
          </button>
        </header>

        {payload.storage === 'ephemeral' && (
          <p role="alert" className="bg-red-700 text-white px-5 sm:px-8 py-3 text-xs leading-relaxed no-print">
            <strong>No database is connected.</strong> Bookings, messages and changes disappear after a short time. Connect one in Vercel → Storage (see Integrations) before using this panel.
          </p>
        )}
        <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
          {activeTab === 'overview' && (
            <OverviewTab
              metrics={payload.metrics}
              data={payload.data}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'bookings' && (
            <BookingsTab
              bookings={payload.data.bookings}
              maxGuests={payload.data.property_settings.max_guests}
              settings={payload.data.property_settings}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarTab
              bookings={payload.data.bookings}
              blocks={payload.data.availability_blocks}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'pricing' && (
            <PricingTab
              settings={payload.data.property_settings}
              rules={payload.data.pricing_rules}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'guests' && (
            <GuestsTab
              guests={payload.data.guests}
              bookings={payload.data.bookings}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'payments' && (
            <PaymentsTab
              bookings={payload.data.bookings}
              payments={payload.data.payments}
              settings={payload.data.property_settings}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'content' && (
            <ContentTab
              content={payload.data.website_content}
              amenities={payload.data.amenities}
              experiences={payload.data.experiences}
              onRefresh={loadDashboard}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryTab assets={payload.data.gallery_assets} onRefresh={loadDashboard} />
          )}
          {activeTab === 'inquiries' && (
            <InquiriesTab inquiries={payload.data.inquiries} onRefresh={loadDashboard} />
          )}
          {activeTab === 'reports' && (
            <ReportsTab
              bookings={payload.data.bookings}
              payments={payload.data.payments}
              settings={payload.data.property_settings}
            />
          )}
          {activeTab === 'inbox' && <InboxTab />}
          {activeTab === 'ai' && <AiConciergeTab role={role} />}
          {activeTab === 'marketing' && <MarketingSeoTab role={role} bookings={payload.data.bookings} inquiries={payload.data.inquiries} />}
          {activeTab === 'pages' && <PagesBrandTab role={role} />}
          {activeTab === 'integrations' && <IntegrationsTab role={role} />}
          {activeTab === 'checklist' && <ChecklistTab role={role} />}
          {activeTab === 'extras' && <ExtrasTab role={role} />}
          {activeTab === 'privacy' && <PrivacyTab role={role} />}
          {activeTab === 'settings' && (
            <SettingsTab
              settings={payload.data.property_settings}
              integrations={payload.integrations}
              auditLogs={payload.data.audit_logs}
              staff={payload.data.admin_users as unknown as { id: string; full_name: string; email: string; role: string; last_login_at: string | null }[]}
              userRole={payload.session.role}
              onRefresh={loadDashboard}
            />
          )}
        </main>
      </div>
    </div>
  );
}
