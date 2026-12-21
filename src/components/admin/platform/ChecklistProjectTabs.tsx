'use client';

import { useState } from 'react';
import type { ChecklistItem, ChecklistStatus, ProjectAdmin, ProjectQuote } from '@/lib/platform/schema';
import { Badge, Btn, Card, Field, Loading, Select, SubTabs, Toggle, confirmAction, uid, usePlatformDocs } from './ui';

const CL_STATUSES: ChecklistStatus[] = ['Pending', 'Submitted', 'Verified', 'Approved'];

export function ChecklistTab({ role }: { role: string }) {
  const { docs, save, patch } = usePlatformDocs(['checklist']);
  const [filter, setFilter] = useState('All');
  if (!docs) return <Loading />;
  const list = docs.checklist;
  const done = list.filter((i) => i.status === 'Approved').length;
  const pct = Math.round((done / Math.max(1, list.length)) * 100);
  const setItem = (id: string, p: Partial<ChecklistItem>) => patch('checklist', list.map((i) => {
    if (i.id !== id) return i;
    const next = { ...i, ...p };
    if (p.status) next.completed_at = p.status === 'Approved' ? new Date().toISOString().slice(0, 10) : null;
    return next;
  }));
  const canEdit = role !== 'staff';

  return (
    <div className="space-y-4">
      <Card title="Client onboarding & assets" subtitle={`${done} of ${list.length} items approved`} actions={canEdit && <Btn onClick={() => save('checklist', list)}>Save checklist</Btn>}>
        <div className="h-3 bg-stone-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-3 bg-[#5C6B4E] transition-all" style={{ width: `${pct}%` }} /></div>
        <p className="font-semibold">{pct}% complete</p>
        <div className="flex gap-2 flex-wrap">
          {['All', ...CL_STATUSES].map((s) => <Btn key={s} kind={filter === s ? 'primary' : 'ghost'} onClick={() => setFilter(s)}>{s} ({s === 'All' ? list.length : list.filter((i) => i.status === s).length})</Btn>)}
        </div>
      </Card>
      <div className="bg-white border border-stone-200 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-stone-50 text-left text-[10px] uppercase tracking-wider text-stone-500">
            <tr><th className="p-3">Item</th><th className="p-3">Status</th><th className="p-3">Attachment / link</th><th className="p-3">Notes</th><th className="p-3">Completed</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {list.filter((i) => filter === 'All' || i.status === filter).map((i) => (
              <tr key={i.id} className="align-top">
                <td className="p-3 font-medium text-espresso min-w-[180px]">{i.label}</td>
                <td className="p-3">
                  <select aria-label={`${i.label} status`} disabled={!canEdit} value={i.status} onChange={(e) => setItem(i.id, { status: e.target.value as ChecklistStatus })} className="border border-stone-300 px-2 py-1">
                    {CL_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="p-3 min-w-[180px]"><input aria-label={`${i.label} attachment`} disabled={!canEdit} value={i.attachment_url} onChange={(e) => setItem(i.id, { attachment_url: e.target.value })} placeholder="https://drive…" className="w-full border border-stone-300 px-2 py-1" /></td>
                <td className="p-3 min-w-[200px]"><input aria-label={`${i.label} notes`} disabled={!canEdit} value={i.notes} onChange={(e) => setItem(i.id, { notes: e.target.value })} className="w-full border border-stone-300 px-2 py-1" /></td>
                <td className="p-3 whitespace-nowrap">{i.completed_at || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- Restricted project administration ---------------- */

const lkr = (n: number) => `LKR ${n.toLocaleString('en-LK')}`;

export function ProjectTab() {
  const { docs, save, patch, error } = usePlatformDocs(['project']);
  const [sub, setSub] = useState<'quotes' | 'milestones' | 'payments' | 'costs'>('quotes');
  if (error) return <p className="text-xs text-red-700">{error}</p>;
  if (!docs?.project) return <Loading />;
  const p = docs.project;
  const set = (x: Partial<ProjectAdmin>) => patch('project', { ...p, ...x });
  const selected = p.quotes.find((q) => q.id === p.selected_quote_id);
  const paid = p.payments.reduce((s, x) => s + (Number(x.amount_lkr) || 0), 0);
  const approvedAddons = p.addons.filter((a) => a.status === 'Approved').reduce((s, a) => s + a.amount_lkr, 0);
  const outstanding = selected ? selected.total_lkr + approvedAddons - paid : null;
  const saveBtn = <Btn onClick={() => save('project', p)}>Save</Btn>;

  function printQuote(q: ProjectQuote, kind: 'Quotation' | 'Invoice') {
    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
    w.document.write(`<!doctype html><title>${kind} ${esc(q.version)}</title><style>body{font:14px system-ui;margin:48px;color:#2b2420}h1{font-weight:400;letter-spacing:.2em}td{padding:8px;border-bottom:1px solid #ddd}table{width:100%;border-collapse:collapse}</style>
      <h1>HARSH APEX DIGITAL SOLUTIONS</h1><p>Galle, Sri Lanka</p><h2>${kind} — ALAMI Villas</h2><p>${esc(q.name)} (${esc(q.version)}) · ${new Date().toISOString().slice(0, 10)}</p>
      <table><tr><td>Total</td><td>${lkr(q.total_lkr)}</td></tr>${kind === 'Invoice' ? `<tr><td>Approved additional features</td><td>${lkr(approvedAddons)}</td></tr><tr><td>Paid to date</td><td>${lkr(paid)}</td></tr><tr><td><b>Balance due</b></td><td><b>${lkr(q.total_lkr + approvedAddons - paid)}</b></td></tr>` : `<tr><td>Advance recorded</td><td>${lkr(q.advance_lkr)}</td></tr><tr><td>Estimated monthly running costs</td><td>${lkr(q.monthly_min_lkr)} – ${lkr(q.monthly_max_lkr)}</td></tr>`}</table>
      <p>${esc(q.notes)}</p><script>window.print()</script>`);
    w.document.close();
  }

  return (
    <div className="space-y-5">
      <p className="text-xs bg-amber-50 border border-amber-200 p-3">Restricted: visible only to owner / developer accounts. Figures below are historical proposals, not confirmed invoices. Nothing is charged or activated from here.</p>
      <div className="grid gap-3 sm:grid-cols-4 text-xs">
        <div className="bg-white border border-stone-200 p-4"><p className="text-[10px] uppercase text-stone-500">Selected package</p><p className="font-semibold mt-1">{selected?.name || 'None selected'}</p></div>
        <div className="bg-white border border-stone-200 p-4"><p className="text-[10px] uppercase text-stone-500">Client approval</p><p className="font-semibold mt-1">{p.client_approval}</p></div>
        <div className="bg-white border border-stone-200 p-4"><p className="text-[10px] uppercase text-stone-500">Payments recorded</p><p className="font-semibold mt-1">{lkr(paid)}</p></div>
        <div className="bg-white border border-stone-200 p-4"><p className="text-[10px] uppercase text-stone-500">Outstanding</p><p className="font-semibold mt-1">{outstanding === null ? 'Select a package' : lkr(outstanding)}</p></div>
      </div>
      <SubTabs value={sub} onChange={setSub} tabs={[{ id: 'quotes', label: 'Quotations' }, { id: 'milestones', label: 'Milestones' }, { id: 'payments', label: 'Payments & add-ons' }, { id: 'costs', label: 'Subscriptions' }]} />

      {sub === 'quotes' && (
        <Card title="Quotation versions" actions={<><Btn kind="ghost" onClick={() => set({ quotes: [...p.quotes, { id: uid('q-'), name: 'New quotation', version: `v${p.quotes.length + 1}`, total_lkr: 0, advance_lkr: 0, monthly_min_lkr: 0, monthly_max_lkr: 0, notes: '', historical: false }] })}>Add version</Btn>{saveBtn}</>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Selected package (only after client agrees)" value={p.selected_quote_id} options={[{ value: '', label: '— none —' }, ...p.quotes.map((q) => ({ value: q.id, label: `${q.name} (${q.version})` }))]} onChange={(v) => set({ selected_quote_id: v })} />
            <Select label="Client approval status" value={p.client_approval} options={['Not requested', 'Awaiting client', 'Approved', 'Declined'] as const} onChange={(v) => set({ client_approval: v })} />
          </div>
          {p.quotes.map((q, i) => (
            <div key={q.id} className="border border-stone-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{q.name} · {q.version} {q.historical && <Badge>Historical</Badge>}</p>
                <div className="flex gap-2"><Btn kind="ghost" onClick={() => printQuote(q, 'Quotation')}>Quotation PDF</Btn><Btn kind="ghost" onClick={() => printQuote(q, 'Invoice')}>Invoice PDF</Btn></div>
              </div>
              {!q.historical ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Name" value={q.name} onChange={(v) => set({ quotes: p.quotes.map((x, j) => (j === i ? { ...x, name: v } : x)) })} />
                  <Field label="Total LKR" type="number" value={q.total_lkr} onChange={(v) => set({ quotes: p.quotes.map((x, j) => (j === i ? { ...x, total_lkr: Number(v) || 0 } : x)) })} />
                  <Field label="Advance LKR" type="number" value={q.advance_lkr} onChange={(v) => set({ quotes: p.quotes.map((x, j) => (j === i ? { ...x, advance_lkr: Number(v) || 0 } : x)) })} />
                </div>
              ) : (
                <p>Total {lkr(q.total_lkr)} · Advance {lkr(q.advance_lkr)} · Quoted remaining {lkr(q.total_lkr - q.advance_lkr)} · Monthly {lkr(q.monthly_min_lkr)}–{lkr(q.monthly_max_lkr)}</p>
              )}
              <p className="text-stone-600">{q.notes}</p>
            </div>
          ))}
        </Card>
      )}

      {sub === 'milestones' && (
        <Card title="Development milestones" actions={<><Btn kind="ghost" onClick={() => set({ milestones: [...p.milestones, { id: uid('ms-'), title: '', done: false, due: '' }] })}>Add milestone</Btn>{saveBtn}</>}>
          {p.milestones.map((m, i) => (
            <div key={m.id} className="grid gap-3 sm:grid-cols-[1fr_160px_auto_auto] items-end">
              <Field label="Milestone" value={m.title} onChange={(v) => set({ milestones: p.milestones.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
              <Field label="Due" type="date" value={m.due} onChange={(v) => set({ milestones: p.milestones.map((x, j) => (j === i ? { ...x, due: v } : x)) })} />
              <Toggle label="Done" checked={m.done} onChange={(v) => set({ milestones: p.milestones.map((x, j) => (j === i ? { ...x, done: v } : x)) })} />
              <Btn kind="danger" onClick={() => set({ milestones: p.milestones.filter((_, j) => j !== i) })}>Remove</Btn>
            </div>
          ))}
        </Card>
      )}

      {sub === 'payments' && (
        <>
          <Card title="Payment records" actions={<><Btn kind="ghost" onClick={() => set({ payments: [...p.payments, { id: uid('pay-'), date: new Date().toISOString().slice(0, 10), amount_lkr: 0, note: '' }] })}>Add payment</Btn>{saveBtn}</>}>
            {p.payments.map((x, i) => (
              <div key={x.id} className="grid gap-3 sm:grid-cols-[160px_160px_1fr_auto] items-end">
                <Field label="Date" type="date" value={x.date} onChange={(v) => set({ payments: p.payments.map((y, j) => (j === i ? { ...y, date: v } : y)) })} />
                <Field label="Amount LKR" type="number" value={x.amount_lkr} onChange={(v) => set({ payments: p.payments.map((y, j) => (j === i ? { ...y, amount_lkr: Number(v) || 0 } : y)) })} />
                <Field label="Note" value={x.note} onChange={(v) => set({ payments: p.payments.map((y, j) => (j === i ? { ...y, note: v } : y)) })} />
                <Btn kind="danger" onClick={() => confirmAction('Remove payment record?') && set({ payments: p.payments.filter((_, j) => j !== i) })}>Remove</Btn>
              </div>
            ))}
          </Card>
          <Card title="Additional feature quotations" actions={<><Btn kind="ghost" onClick={() => set({ addons: [...p.addons, { id: uid('ad-'), title: '', amount_lkr: 0, status: 'Proposed' }] })}>Add</Btn>{saveBtn}</>}>
            {p.addons.map((a, i) => (
              <div key={a.id} className="grid gap-3 sm:grid-cols-[1fr_160px_160px_auto] items-end">
                <Field label="Feature" value={a.title} onChange={(v) => set({ addons: p.addons.map((y, j) => (j === i ? { ...y, title: v } : y)) })} />
                <Field label="Amount LKR" type="number" value={a.amount_lkr} onChange={(v) => set({ addons: p.addons.map((y, j) => (j === i ? { ...y, amount_lkr: Number(v) || 0 } : y)) })} />
                <Select label="Status" value={a.status} options={['Proposed', 'Approved', 'Declined'] as const} onChange={(v) => set({ addons: p.addons.map((y, j) => (j === i ? { ...y, status: v } : y)) })} />
                <Btn kind="danger" onClick={() => set({ addons: p.addons.filter((_, j) => j !== i) })}>Remove</Btn>
              </div>
            ))}
          </Card>
        </>
      )}

      {sub === 'costs' && (
        <Card title="Subscriptions & renewals" subtitle="Tracking only — nothing is purchased from here." actions={<><Btn kind="ghost" onClick={() => set({ subscriptions: [...p.subscriptions, { id: uid('sub-'), service: '', monthly_lkr: 0, renews_on: '', active: false }] })}>Add</Btn>{saveBtn}</>}>
          {p.subscriptions.map((x, i) => {
            const soon = x.active && x.renews_on && new Date(x.renews_on).getTime() - Date.now() < 14 * 86400000;
            return (
              <div key={x.id} className="grid gap-3 sm:grid-cols-[1fr_140px_160px_auto_auto] items-end">
                <Field label="Service" value={x.service} onChange={(v) => set({ subscriptions: p.subscriptions.map((y, j) => (j === i ? { ...y, service: v } : y)) })} />
                <Field label="Monthly LKR" type="number" value={x.monthly_lkr} onChange={(v) => set({ subscriptions: p.subscriptions.map((y, j) => (j === i ? { ...y, monthly_lkr: Number(v) || 0 } : y)) })} />
                <Field label={soon ? 'Renews (soon!)' : 'Renews on'} type="date" value={x.renews_on} onChange={(v) => set({ subscriptions: p.subscriptions.map((y, j) => (j === i ? { ...y, renews_on: v } : y)) })} />
                <Toggle label="Active" checked={x.active} onChange={(v) => set({ subscriptions: p.subscriptions.map((y, j) => (j === i ? { ...y, active: v } : y)) })} />
                <Btn kind="danger" onClick={() => set({ subscriptions: p.subscriptions.filter((_, j) => j !== i) })}>Remove</Btn>
              </div>
            );
          })}
          <p>Active monthly total: <b>{lkr(p.subscriptions.filter((s) => s.active).reduce((s, x) => s + x.monthly_lkr, 0))}</b></p>
        </Card>
      )}
    </div>
  );
}
