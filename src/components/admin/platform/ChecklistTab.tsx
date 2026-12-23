'use client';

import { useState } from 'react';
import type { ChecklistItem, ChecklistStatus } from '@/lib/platform/schema';
import { Btn, Card, Loading, usePlatformDocs } from './ui';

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
