'use client';

import { useMemo, useState } from 'react';
import type { Booking, Inquiry } from '@/lib/types';
import type { Marketing, SeoPage } from '@/lib/platform/schema';
import { Btn, Card, Empty, Field, Loading, SubTabs, Toggle, usePlatformDocs } from './ui';

type Sub = 'analytics' | 'social' | 'seo' | 'tracking' | 'redirects';

export default function MarketingSeoTab({ bookings, inquiries, role }: { bookings: Booking[]; inquiries: Inquiry[]; role: string }) {
  const { docs, save, patch } = usePlatformDocs(['marketing', 'conversations', 'consent_log']);
  const [sub, setSub] = useState<Sub>('analytics');
  if (!docs) return <Loading />;
  const m = docs.marketing;
  const set = (p: Partial<Marketing>) => patch('marketing', { ...m, ...p });
  const canEdit = role !== 'staff';
  const saveBtn = canEdit ? <Btn onClick={() => save('marketing', m)}>Save</Btn> : null;

  return (
    <div className="space-y-5">
      <SubTabs<Sub> value={sub} onChange={setSub} tabs={[
        { id: 'analytics', label: 'Marketing analytics' },
        { id: 'social', label: 'Social & listings' },
        { id: 'seo', label: 'Page SEO' },
        { id: 'tracking', label: 'Tracking & indexing' },
        { id: 'redirects', label: 'Redirects' },
      ]} />

      {sub === 'analytics' && <Analytics m={m} bookings={bookings} inquiries={inquiries} chats={docs.conversations.length} chatByChannel={docs.conversations.reduce<Record<string, number>>((a, c) => ({ ...a, [c.channel]: (a[c.channel] || 0) + 1 }), {})} consents={docs.consent_log} />}

      {sub === 'social' && (
        <Card title="Social media & listing links" subtitle="These update the public footer, link-in-bio page and structured data automatically." actions={saveBtn}>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(m.social) as (keyof Marketing['social'])[]).map((k) => (
              <Field key={k} label={k.replace('_', ' ')} value={m.social[k]} placeholder={k === 'whatsapp' ? '94771234567' : 'https://…'} onChange={(v) => set({ social: { ...m.social, [k]: v.trim() } })} />
            ))}
          </div>
          <Field label="Approved Instagram / TikTok post URLs to embed (one per line)" textarea rows={3} value={m.instagram_embed_urls.join('\n')} onChange={(v) => set({ instagram_embed_urls: v.split('\n').map((x) => x.trim()).filter((x) => /^https:\/\/(www\.)?(instagram\.com|tiktok\.com)\//.test(x)) })} hint="Official embeds only — no scraping or fake feeds." />
        </Card>
      )}

      {sub === 'seo' && (
        <div className="space-y-4">
          <p className="text-xs text-stone-500">Leave a field empty to keep the page’s built-in default.</p>
          {m.seo_pages.map((p, i) => (
            <SeoEditor key={p.path} page={p} onChange={(np) => set({ seo_pages: m.seo_pages.map((x, j) => (j === i ? np : x)) })} />
          ))}
          {saveBtn}
        </div>
      )}

      {sub === 'tracking' && (
        <Card title="Analytics, verification & indexing" subtitle="Trackers load only after the visitor accepts the cookie banner. IDs only — no secrets here." actions={saveBtn}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Google Analytics 4 measurement ID" placeholder="G-XXXXXXX" value={m.analytics.ga4_id} onChange={(v) => set({ analytics: { ...m.analytics, ga4_id: v.trim() } })} />
            <Field label="Google Tag Manager ID" placeholder="GTM-XXXXXX" value={m.analytics.gtm_id} onChange={(v) => set({ analytics: { ...m.analytics, gtm_id: v.trim() } })} />
            <Field label="Meta Pixel ID" value={m.analytics.meta_pixel_id} onChange={(v) => set({ analytics: { ...m.analytics, meta_pixel_id: v.trim() } })} />
            <Field label="Cloudflare Web Analytics token" value={m.analytics.cf_beacon_token} onChange={(v) => set({ analytics: { ...m.analytics, cf_beacon_token: v.trim() } })} />
            <Field label="Google Search Console verification token" value={m.analytics.search_console_verification} onChange={(v) => set({ analytics: { ...m.analytics, search_console_verification: v.trim() } })} hint="The content value of the google-site-verification meta tag." />
          </div>
          <p className="text-stone-500">Conversions sent to connected trackers: booking_inquiry, contact_form, whatsapp_click. Confirmed bookings are tracked inside Reports (server data).</p>
          <Toggle label="Allow search engines to index the website" checked={m.indexing_enabled} onChange={(v) => set({ indexing_enabled: v })} />
          <Toggle label="Output structured data (LodgingBusiness, breadcrumbs)" checked={m.structured_data_enabled} onChange={(v) => set({ structured_data_enabled: v })} />
          <Field label="Extra robots.txt disallow paths (one per line)" textarea rows={3} value={m.robots_disallow.join('\n')} onChange={(v) => set({ robots_disallow: v.split('\n').map((x) => x.trim()).filter((x) => x.startsWith('/')) })} />
          <p className="text-stone-500">Sitemap: <a className="underline" href="/sitemap.xml" target="_blank">/sitemap.xml</a> · Robots: <a className="underline" href="/robots.txt" target="_blank">/robots.txt</a>. Google Vacation Rentals requires a separate partner/feed approval — not claimed here.</p>
        </Card>
      )}

      {sub === 'redirects' && (
        <Card title="Redirects" subtitle="Applied to URLs that don’t exist on the site (e.g. old links)." actions={<>{canEdit && <Btn kind="ghost" onClick={() => set({ redirects: [...m.redirects, { from: '/', to: '/', permanent: true }] })}>Add redirect</Btn>}{saveBtn}</>}>
          {m.redirects.length === 0 ? <Empty title="No redirects" /> : m.redirects.map((r, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] items-end">
              <Field label="From path" value={r.from} onChange={(v) => set({ redirects: m.redirects.map((x, j) => (j === i ? { ...x, from: v.startsWith('/') ? v : `/${v}` } : x)) })} />
              <Field label="To (path or https URL)" value={r.to} onChange={(v) => set({ redirects: m.redirects.map((x, j) => (j === i ? { ...x, to: v } : x)) })} />
              <Toggle label="301" checked={r.permanent} onChange={(v) => set({ redirects: m.redirects.map((x, j) => (j === i ? { ...x, permanent: v } : x)) })} />
              <Btn kind="danger" onClick={() => set({ redirects: m.redirects.filter((_, j) => j !== i) })}>Remove</Btn>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function SeoEditor({ page, onChange }: { page: SeoPage; onChange: (p: SeoPage) => void }) {
  const [open, setOpen] = useState(false);
  const set = (p: Partial<SeoPage>) => onChange({ ...page, ...p });
  const title = page.og_title || page.title || 'ALAMI Villas';
  return (
    <Card title={page.path} subtitle={page.title || 'Default title'} actions={<Btn kind="ghost" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Edit'}</Btn>}>
      {open && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Meta title (${page.title.length}/60)`} value={page.title} onChange={(v) => set({ title: v })} />
            <Field label="Canonical URL" value={page.canonical} placeholder={page.path} onChange={(v) => set({ canonical: v })} />
            <Field label={`Meta description (${page.description.length}/160)`} textarea rows={2} value={page.description} onChange={(v) => set({ description: v })} />
            <Field label="Open Graph description" textarea rows={2} value={page.og_description} onChange={(v) => set({ og_description: v })} />
            <Field label="Open Graph title" value={page.og_title} onChange={(v) => set({ og_title: v })} />
            <Field label="Open Graph image URL" value={page.og_image} placeholder="/images/villa/…webp" onChange={(v) => set({ og_image: v })} />
          </div>
          <Toggle label="Hide this page from search engines (noindex)" checked={page.noindex} onChange={(v) => set({ noindex: v })} />
          <div className="border border-stone-200 max-w-md">
            {page.og_image && /^(\/|https:\/\/)/.test(page.og_image) && <img src={page.og_image} alt="" className="w-full h-40 object-cover" />}
            <div className="p-3 bg-stone-50">
              <p className="text-[10px] uppercase text-stone-500">Social preview</p>
              <p className="font-semibold text-espresso">{title}</p>
              <p className="text-stone-600 line-clamp-2">{page.og_description || page.description || 'Default description'}</p>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

function Analytics({ m, bookings, inquiries, chats, chatByChannel, consents }: { m: Marketing; bookings: Booking[]; inquiries: Inquiry[]; chats: number; chatByChannel: Record<string, number>; consents: { analytics: boolean; marketing: boolean }[] }) {
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const recentB = bookings.filter((b) => b.created_at >= since);
  const recentI = inquiries.filter((i) => i.created_at >= since);
  const confirmed = recentB.filter((b) => ['Confirmed', 'Checked In', 'Checked Out'].includes(b.status)).length;
  const leads = recentB.length + recentI.length;
  const bySource = useMemo(() => recentB.reduce<Record<string, number>>((a, b) => ({ ...a, [b.source]: (a[b.source] || 0) + 1 }), {}), [recentB]);
  const max = Math.max(1, ...Object.values(bySource));
  const accepted = consents.filter((c) => c.analytics).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ['Booking requests (30d)', recentB.length],
          ['Inquiries (30d)', recentI.length],
          ['Confirmed bookings (30d)', confirmed],
          ['Lead → confirmed', leads ? `${Math.round((confirmed / leads) * 100)}%` : '—'],
        ].map(([l, v]) => (
          <div key={l as string} className="bg-white border border-stone-200 p-4 text-xs">
            <p className="text-[10px] uppercase tracking-wider text-stone-500">{l}</p>
            <p className="text-xl font-semibold text-espresso mt-1">{v}</p>
          </div>
        ))}
      </div>
      <Card title="Booking requests by source (30 days)" subtitle="From your own booking records.">
        {Object.keys(bySource).length === 0 ? <Empty title="No booking requests in the last 30 days" /> : (
          <div className="space-y-2" role="list">
            {Object.entries(bySource).map(([k, v]) => (
              <div key={k} role="listitem" className="flex items-center gap-3">
                <span className="w-28 text-stone-600">{k}</span>
                <div className="flex-1 bg-stone-100 h-3"><div className="h-3 bg-[#5C6B4E]" style={{ width: `${(v / max) * 100}%` }} /></div>
                <span className="w-8 text-right font-semibold">{v}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="Conversations & consent">
        <p>AI/chat conversations: <b>{chats}</b> {Object.entries(chatByChannel).map(([k, v]) => `· ${k}: ${v}`).join(' ')}</p>
        <p>Cookie choices recorded: <b>{consents.length}</b> (analytics accepted: {accepted})</p>
      </Card>
      <Card title="Website visitors, traffic sources, pages, devices, countries" subtitle="These come from your analytics provider — no numbers are estimated here.">
        <ul className="space-y-1.5">
          <li>Google Analytics 4: {m.analytics.ga4_id ? <a className="underline" href="https://analytics.google.com/" target="_blank" rel="noreferrer">Connected ID {m.analytics.ga4_id} — open GA4 reports</a> : <span className="text-amber-700">Configuration required (add GA4 ID in Tracking)</span>}</li>
          <li>Cloudflare Web Analytics: {m.analytics.cf_beacon_token ? <a className="underline" href="https://dash.cloudflare.com/?to=/:account/web-analytics" target="_blank" rel="noreferrer">Open Cloudflare dashboard</a> : <span className="text-amber-700">Configuration required</span>}</li>
          <li>Search Console: {m.analytics.search_console_verification ? <a className="underline" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Open Search Console</a> : <span className="text-amber-700">Configuration required</span>}</li>
          <li>Meta Pixel / campaigns: {m.analytics.meta_pixel_id ? <a className="underline" href="https://business.facebook.com/events_manager" target="_blank" rel="noreferrer">Open Events Manager</a> : <span className="text-amber-700">Configuration required</span>}</li>
        </ul>
      </Card>
    </div>
  );
}
