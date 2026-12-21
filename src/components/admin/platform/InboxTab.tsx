'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHANNELS, type Conversation, type ConversationStatus } from '@/lib/platform/schema';
import { Badge, Btn, Card, Empty, Field, Loading, Select, confirmAction, toast } from './ui';

const STATUSES: ConversationStatus[] = ['Open', 'Needs human', 'Waiting guest', 'Closed'];
const channelLabel = (id: string) => CHANNELS.find((c) => c.id === id)?.label || id;

export default function InboxTab() {
  const [list, setList] = useState<Conversation[] | null>(null);
  const [activeId, setActiveId] = useState('');
  const [q, setQ] = useState('');
  const [channel, setChannel] = useState('all');
  const [status, setStatus] = useState('all');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/inbox', { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    setList(j.conversations || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => (list || []).filter((c) =>
    (channel === 'all' || c.channel === channel) &&
    (status === 'all' || c.status === status || (status === 'unread' && c.unread > 0)) &&
    `${c.guest_name} ${c.guest_contact} ${c.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(q.toLowerCase())
  ), [list, channel, status, q]);

  const active = list?.find((c) => c.id === activeId) || null;

  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (!active) return;
    setBusy(true);
    const r = await fetch('/api/admin/inbox', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: active.id, action, ...extra }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (j.conversations) setList(j.conversations);
    if (j.error) toast(j.error, 'error');
    else if (action !== 'read') toast('Updated');
  }

  function open(c: Conversation) {
    setActiveId(c.id);
    if (c.unread) fetch('/api/admin/inbox', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: c.id, action: 'read' }) }).then(() => setList((l) => l?.map((x) => (x.id === c.id ? { ...x, unread: 0 } : x)) || null));
  }

  if (!list) return <Loading />;
  const needsHuman = list.filter((c) => c.status === 'Needs human').length;

  return (
    <div className="space-y-4">
      {needsHuman > 0 && <p className="bg-red-50 border border-red-200 text-red-800 text-xs p-3">{needsHuman} conversation(s) escalated and waiting for a human reply.</p>}
      <div className="flex flex-wrap gap-2 text-xs">
        <input aria-label="Search conversations" placeholder="Search name, contact or message…" value={q} onChange={(e) => setQ(e.target.value)} className="border border-stone-300 px-2.5 py-2 flex-1 min-w-[180px]" />
        <select aria-label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="border border-stone-300 px-2.5 py-2">
          <option value="all">All channels</option>
          {CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="border border-stone-300 px-2.5 py-2">
          <option value="all">All statuses</option>
          <option value="unread">Unread</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <Btn kind="ghost" onClick={load}>Refresh</Btn>
      </div>

      {list.length === 0 ? (
        <Empty title="No conversations yet">Website chat, WhatsApp, Instagram and Messenger conversations appear here once those channels are enabled and connected.</Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <ul className="bg-white border border-stone-200 divide-y divide-stone-100 max-h-[70vh] overflow-y-auto text-xs">
            {filtered.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => open(c)} className={`w-full text-left p-3 hover:bg-stone-50 ${activeId === c.id ? 'bg-stone-100' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-espresso truncate">{c.guest_name || c.guest_contact || 'Website visitor'}</span>
                    {c.unread > 0 && <span className="bg-espresso text-ivory rounded-full px-1.5 text-[10px]">{c.unread}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-1"><Badge>{c.status}</Badge><span className="text-stone-500">{channelLabel(c.channel)}</span>{c.ai_paused && <span className="text-stone-400">· AI paused</span>}</div>
                  <p className="text-stone-500 mt-1 truncate">{c.messages[c.messages.length - 1]?.text}</p>
                  <p className="text-stone-400 mt-0.5">{new Date(c.last_activity).toLocaleString()}</p>
                </button>
              </li>
            ))}
          </ul>

          {active ? (
            <div className="space-y-4">
              <Card title={active.guest_name || 'Website visitor'} subtitle={`${channelLabel(active.channel)} · ${active.guest_contact || 'no contact'}${active.language ? ` · ${active.language}` : ''}`}
                actions={<>
                  {active.ai_paused ? <Btn kind="ghost" onClick={() => act('resume')} disabled={busy}>Resume AI</Btn> : <Btn kind="ghost" onClick={() => act('pause')} disabled={busy}>Pause AI (take over)</Btn>}
                  <Btn kind="danger" onClick={() => confirmAction('Delete this conversation permanently?') && act('delete').then(() => setActiveId(''))}>Delete</Btn>
                </>}>
                {active.escalated && <p className="bg-red-50 border border-red-200 text-red-800 p-2">Escalated: {active.escalation_reason}</p>}
                {active.booking_interest && <p className="bg-stone-50 border border-stone-200 p-2">Booking interest: {active.booking_interest.checkin} → {active.booking_interest.checkout} · {active.booking_interest.guests} guests</p>}
                <div className="space-y-2 max-h-[45vh] overflow-y-auto">
                  {active.messages.map((m) => (
                    <div key={m.id} className={`max-w-[85%] px-3 py-2 whitespace-pre-wrap ${m.role === 'guest' ? 'bg-stone-100' : m.role === 'system' ? 'mx-auto text-center text-stone-500 italic' : 'ml-auto bg-espresso text-ivory'}`}>
                      <span className="block text-[10px] uppercase tracking-wider opacity-70 mb-0.5">{m.role === 'ai' ? 'AI' : m.role === 'staff' ? m.author || 'Staff' : m.role === 'guest' ? 'Guest' : ''} {m.at && new Date(m.at).toLocaleTimeString()}</span>
                      {m.text}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <textarea aria-label="Reply" rows={2} value={reply} onChange={(e) => setReply(e.target.value)} className="flex-1 border border-stone-300 px-2.5 py-2 text-xs" placeholder={active.channel === 'web' ? 'Reply (shown in the website chat)…' : 'Reply (sent through the channel)…'} />
                  <Btn disabled={busy || !reply.trim()} onClick={async () => { await act('reply', { text: reply }); setReply(''); }}>Send</Btn>
                </div>
              </Card>
              <ConversationMeta conv={active} onSave={(p) => act('update', p)} />
            </div>
          ) : (
            <Empty title="Select a conversation" />
          )}
        </div>
      )}
    </div>
  );
}

function ConversationMeta({ conv, onSave }: { conv: Conversation; onSave: (p: Record<string, unknown>) => void }) {
  const [form, setForm] = useState({ status: conv.status, assigned_to: conv.assigned_to, internal_notes: conv.internal_notes, guest_name: conv.guest_name, language: conv.language });
  useEffect(() => setForm({ status: conv.status, assigned_to: conv.assigned_to, internal_notes: conv.internal_notes, guest_name: conv.guest_name, language: conv.language }), [conv.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card title="Details & internal notes" subtitle="Internal notes are never shown to guests." actions={<Btn onClick={() => onSave(form)}>Save details</Btn>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Status" value={form.status} options={STATUSES} onChange={(v) => setForm({ ...form, status: v })} />
        <Field label="Assigned staff" value={form.assigned_to} onChange={(v) => setForm({ ...form, assigned_to: v })} />
        <Field label="Guest name" value={form.guest_name} onChange={(v) => setForm({ ...form, guest_name: v })} />
        <Field label="Guest language" value={form.language} onChange={(v) => setForm({ ...form, language: v })} />
      </div>
      <Field label="Internal notes" textarea rows={3} value={form.internal_notes} onChange={(v) => setForm({ ...form, internal_notes: v })} />
    </Card>
  );
}
