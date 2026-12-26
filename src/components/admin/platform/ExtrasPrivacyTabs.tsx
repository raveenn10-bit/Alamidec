'use client';

import { useState } from 'react';
import { type FeatureFlags, type Promotion, type Upsell } from '@/lib/platform/schema';
import { Badge, Btn, Card, Empty, Field, Loading, Select, SubTabs, Toggle, confirmAction, toast, uid, usePlatformDocs } from './ui';

/** Only modules that really work are listed. */
const FLAG_INFO: Partial<Record<keyof FeatureFlags, { label: string; hint: string }>> = {
  upsells: { label: 'Experiences & extras on the website', hint: 'Shows approved, active extras (with price or “on request”) on the Experiences page.' },
  loyalty: { label: 'Returning guest offers', hint: 'Keeps offer codes here for staff to apply by hand when confirming a booking. Codes are not entered on the website.' },
  ai_travel_planner: { label: 'AI travel planner', hint: 'Lets the website chat suggest honeymoon itineraries. Needs the AI Concierge to be switched on.' },
};

type Sub = 'flags' | 'upsells' | 'loyalty';

export function ExtrasTab({ role }: { role: string }) {
  const { docs, save, patch } = usePlatformDocs(['feature_flags', 'upsells', 'promotions']);
  const [sub, setSub] = useState<Sub>('flags');
  const canEdit = role === 'owner' || role === 'developer' || role === 'manager';
  if (!docs) return <Loading />;
  const f = docs.feature_flags;

  return (
    <div className="space-y-5">
      <SubTabs<Sub> value={sub} onChange={setSub} tabs={[
        { id: 'flags', label: 'Phase 2 features' },
        { id: 'upsells', label: `Experiences (${docs.upsells.length})` },
        { id: 'loyalty', label: `Loyalty & promotions (${docs.promotions.length})` },
      ]} />

      {sub === 'flags' && (
        <Card title="Feature flags" subtitle="All Phase 2 modules stay OFF until the villa owner approves them." actions={canEdit && <Btn onClick={() => save('feature_flags', f)}>Save flags</Btn>}>
          <div className="space-y-4">
            {(Object.keys(FLAG_INFO) as (keyof FeatureFlags)[]).map((k) => (
              <Toggle key={k} label={FLAG_INFO[k]!.label} hint={FLAG_INFO[k]!.hint} checked={f[k]} onChange={(v) => {
                if (v && !confirmAction(`Enable “${FLAG_INFO[k]!.label}”? Only do this with the owner’s approval.`)) return;
                patch('feature_flags', { ...f, [k]: v });
              }} />
            ))}
          </div>
        </Card>
      )}

      {sub === 'upsells' && (
        <Card title="Experiences & extras" subtitle="Unconfirmed experiences or prices are never shown to guests." actions={canEdit && <><Btn kind="ghost" onClick={() => patch('upsells', [...docs.upsells, { id: uid('up-'), title: '', description: '', image_url: '', price: null, currency: 'USD', availability: '', max_capacity: 2, advance_notice_hours: 24, confirmed: false, active: false }])}>Add experience</Btn><Btn onClick={() => save('upsells', docs.upsells)}>Save</Btn></>}>
          {docs.upsells.length === 0 ? <Empty title="No experiences yet">e.g. candlelight dinner, floating breakfast, honeymoon decoration, airport transfer, tours.</Empty> : docs.upsells.map((u, i) => {
            const set = (p: Partial<Upsell>) => patch('upsells', docs.upsells.map((x, j) => (j === i ? { ...x, ...p } : x)));
            return (
              <div key={u.id} className="border border-stone-200 p-4 space-y-3">
                <div className="flex items-center justify-between"><Badge>{u.confirmed && u.active ? 'Approved' : 'Pending'}</Badge><Btn kind="danger" onClick={() => confirmAction('Delete experience?') && patch('upsells', docs.upsells.filter((_, j) => j !== i))}>Delete</Btn></div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Title" value={u.title} onChange={(v) => set({ title: v })} />
                  <Field label="Price (blank = on request)" type="number" value={u.price ?? ''} onChange={(v) => set({ price: v === '' ? null : Number(v) })} />
                  <Select label="Currency" value={u.currency} options={['USD', 'LKR'] as const} onChange={(v) => set({ currency: v })} />
                  <Field label="Availability" value={u.availability} placeholder="Daily 6–9 pm" onChange={(v) => set({ availability: v })} />
                  <Field label="Max capacity" type="number" value={u.max_capacity} onChange={(v) => set({ max_capacity: Number(v) || 1 })} />
                  <Field label="Advance notice (hours)" type="number" value={u.advance_notice_hours} onChange={(v) => set({ advance_notice_hours: Number(v) || 0 })} />
                </div>
                <Field label="Image URL" value={u.image_url} onChange={(v) => set({ image_url: v })} />
                <Field label="Description" textarea rows={2} value={u.description} onChange={(v) => set({ description: v })} />
                <div className="flex flex-wrap gap-6">
                  <Toggle label="Price & details confirmed by owner" checked={u.confirmed} onChange={(v) => set({ confirmed: v })} />
                  <Toggle label="Active" checked={u.active} onChange={(v) => set({ active: v })} />
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {sub === 'loyalty' && (
        <Card title="Returning guests, referrals & offers" subtitle={f.loyalty ? 'Loyalty module enabled. Codes are validated by staff when confirming bookings.' : 'Loyalty module is disabled (Phase 2 features).'} actions={canEdit && <><Btn kind="ghost" onClick={() => patch('promotions', [...docs.promotions, { id: uid('pr-'), code: '', kind: 'returning_guest', percent: 5, active: false, notes: '' }])}>Add offer</Btn><Btn onClick={() => save('promotions', docs.promotions)}>Save</Btn></>}>
          {docs.promotions.length === 0 ? <Empty title="No offers yet" /> : docs.promotions.map((p, i) => {
            const set = (x: Partial<Promotion>) => patch('promotions', docs.promotions.map((y, j) => (j === i ? { ...y, ...x } : y)));
            return (
              <div key={p.id} className="grid gap-3 sm:grid-cols-[1fr_180px_100px_1fr_auto_auto] items-end">
                <Field label="Code" value={p.code} onChange={(v) => set({ code: v.toUpperCase().replace(/[^A-Z0-9-]/g, '') })} />
                <Select label="Type" value={p.kind} options={['returning_guest', 'referral', 'birthday', 'anniversary', 'seasonal'] as const} onChange={(v) => set({ kind: v })} />
                <Field label="% off" type="number" value={p.percent} onChange={(v) => set({ percent: Math.max(0, Math.min(50, Number(v) || 0)) })} />
                <Field label="Notes" value={p.notes} onChange={(v) => set({ notes: v })} />
                <Toggle label="Active" checked={p.active} onChange={(v) => set({ active: v })} />
                <Btn kind="danger" onClick={() => patch('promotions', docs.promotions.filter((_, j) => j !== i))}>Remove</Btn>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

export function PrivacyTab({ role }: { role: string }) {
  const { docs } = usePlatformDocs(['consent_log']);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  if (!docs) return <Loading />;
  const log = docs.consent_log;

  async function erase() {
    if (!email.includes('@')) return toast('Enter the guest email', 'error');
    if (!confirmAction(`Erase personal data for ${email}? Bookings are kept anonymised for accounting. This cannot be undone.`)) return;
    setBusy(true);
    const r = await fetch(`/api/admin/privacy?email=${encodeURIComponent(email)}`, { method: 'DELETE' });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    toast(r.ok ? 'Guest data erased' : j.error || 'Failed', r.ok ? 'ok' : 'error');
  }

  return (
    <div className="space-y-5">
      <Card title="Guest data requests" subtitle="Export or erase a guest’s personal data (bookings, inquiries, chat). Privacy policy text is edited under Policies & Brand.">
        <Field label="Guest email" type="email" value={email} onChange={setEmail} />
        <div className="flex gap-2">
          <Btn kind="ghost" disabled={role === 'staff' || !email.includes('@')} onClick={() => window.open(`/api/admin/privacy?email=${encodeURIComponent(email)}`, '_blank')}>Export data (JSON)</Btn>
          <Btn kind="danger" disabled={role !== 'owner' || busy} onClick={erase}>Erase data</Btn>
        </div>
        {role !== 'owner' && <p className="text-stone-500">Only the owner can erase data.</p>}
      </Card>
      <Card title="Cookie consent history" subtitle={`${log.length} records · analytics accepted ${log.filter((c) => c.analytics).length} · marketing accepted ${log.filter((c) => c.marketing).length}. Visitors are anonymous IDs.`}>
        {log.length === 0 ? <Empty title="No consent choices recorded yet">The banner only appears once an analytics or marketing ID is configured.</Empty> : (
          <table className="w-full text-xs">
            <thead><tr className="text-left text-[10px] uppercase text-stone-500"><th className="p-2">Time</th><th className="p-2">Visitor</th><th className="p-2">Analytics</th><th className="p-2">Marketing</th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {log.slice(0, 100).map((c) => <tr key={c.id}><td className="p-2">{new Date(c.at).toLocaleString()}</td><td className="p-2 font-mono">{c.visitor.slice(0, 8)}…</td><td className="p-2">{c.analytics ? 'Yes' : 'No'}</td><td className="p-2">{c.marketing ? 'Yes' : 'No'}</td></tr>)}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
