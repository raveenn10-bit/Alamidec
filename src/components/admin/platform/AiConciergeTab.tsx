'use client';

import { useEffect, useMemo, useState } from 'react';
import { CHANNELS, KB_CATEGORIES, defaultDocs, type AiSettings, type KbEntry } from '@/lib/platform/schema';
import { Badge, Btn, Card, Empty, Field, ListField, Loading, Select, SubTabs, Toggle, confirmAction, toast, uid, usePlatformDocs } from './ui';

type Sub = 'settings' | 'knowledge' | 'channels' | 'playground';

export default function AiConciergeTab({ role }: { role: string }) {
  const { docs, save, patch } = usePlatformDocs(['ai_settings', 'knowledge_base', 'feature_flags']);
  const [sub, setSub] = useState<Sub>('settings');
  const [status, setStatus] = useState<{ key_configured: boolean; usage: { day_count: number; month_count: number; month_cost_usd: number; last_error: string } } | null>(null);
  const readOnly = role === 'staff';

  useEffect(() => {
    fetch('/api/admin/ai', { cache: 'no-store' }).then((r) => r.json()).then(setStatus).catch(() => undefined);
  }, []);

  if (!docs) return <Loading />;
  const s = docs.ai_settings;
  const set = (p: Partial<AiSettings>) => patch('ai_settings', { ...s, ...p });

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4 text-xs">
        <Stat label="AI concierge" value={s.enabled ? 'Enabled' : 'Disabled'} />
        <Stat label="Gemini API key" value={status ? (status.key_configured ? 'Configured' : 'Not configured') : '…'} />
        <Stat label="Messages today / month" value={status ? `${status.usage.day_count} / ${status.usage.month_count}` : '…'} />
        <Stat label="Est. cost this month" value={status ? `$${status.usage.month_cost_usd.toFixed(3)} of $${s.monthly_budget_usd}` : '…'} />
      </div>
      {status?.usage.last_error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">Last AI error: {status.usage.last_error}</p>}
      {status && !status.key_configured && (
        <p className="text-xs bg-amber-50 border border-amber-200 p-3">
          Configuration required: add <code>GEMINI_API_KEY</code> to the server environment (Vercel → Settings → Environment Variables). The key is never sent to the browser.
        </p>
      )}

      <SubTabs<Sub> value={sub} onChange={setSub} tabs={[
        { id: 'settings', label: 'AI settings' },
        { id: 'knowledge', label: `Knowledge base (${docs.knowledge_base.length})` },
        { id: 'channels', label: 'Channels' },
        { id: 'playground', label: 'Playground' },
      ]} />

      {sub === 'settings' && (
        <Card title="Concierge configuration" subtitle="The AI answers only from published knowledge and live availability. It can never approve bookings, refunds, discounts or payments."
          actions={!readOnly && <>
            <Btn kind="ghost" onClick={async () => { const r = await fetch('/api/admin/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'test' }) }).then((x) => x.json()); toast(r.ok ? `Connected: ${r.message}` : `Failed: ${r.message}`, r.ok ? 'ok' : 'error'); }}>Test AI connection</Btn>
            <Btn kind="danger" onClick={() => { if (confirmAction('Reset AI settings to defaults? Knowledge base is kept.')) save('ai_settings', defaultDocs().ai_settings); }}>Reset</Btn>
            <Btn onClick={() => save('ai_settings', s)}>Save settings</Btn>
          </>}>
          <Toggle label="Enable AI concierge" checked={s.enabled} onChange={(v) => set({ enabled: v })} hint="When off, the website chat is hidden. WhatsApp, Instagram and Messenger messages still arrive in the Inbox for staff." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Provider" value={s.provider} options={[{ value: 'gemini', label: 'Google Gemini' }]} onChange={(v) => set({ provider: v })} />
            <Field label="Model" value={s.model} onChange={(v) => set({ model: v })} hint="e.g. gemini-2.5-flash (fast, low cost) or gemini-2.5-pro" />
            <Field label="Assistant name" value={s.assistant_name} onChange={(v) => set({ assistant_name: v })} />
            <Field label="Brand personality" value={s.personality} onChange={(v) => set({ personality: v })} />
            <Field label="Response tone" value={s.tone} onChange={(v) => set({ tone: v })} />
            <ListField label="Supported languages (comma separated)" items={s.languages} onChange={(v) => set({ languages: v })} />
            <Field label="Business hours start" type="time" value={s.business_hours_start} onChange={(v) => set({ business_hours_start: v })} />
            <Field label="Business hours end" type="time" value={s.business_hours_end} onChange={(v) => set({ business_hours_end: v })} />
            <Select label="Night-time behaviour" value={s.night_mode} options={[{ value: 'ai_full', label: 'AI answers normally' }, { value: 'ai_with_followup', label: 'AI answers + host follows up in the morning' }, { value: 'off', label: 'AI silent at night (store for staff)' }]} onChange={(v) => set({ night_mode: v })} />
            <Field label="Max response length (words)" type="number" value={s.max_response_words} onChange={(v) => set({ max_response_words: Math.max(30, Math.min(400, Number(v) || 120)) })} />
            <Field label="Conversation history (messages sent to AI)" type="number" value={s.history_messages} onChange={(v) => set({ history_messages: Math.max(2, Math.min(40, Number(v) || 12)) })} />
            <Field label="Daily message limit" type="number" value={s.daily_message_limit} onChange={(v) => set({ daily_message_limit: Math.max(0, Number(v) || 0) })} />
            <Field label="Monthly spending limit (USD, estimate)" type="number" value={s.monthly_budget_usd} onChange={(v) => set({ monthly_budget_usd: Math.max(0, Number(v) || 0) })} hint="AI stops and hands over to staff when reached. Also set a hard quota in Google Cloud." />
          </div>
          <ListField label="Escalation keywords (comma separated)" items={s.escalation_keywords} onChange={(v) => set({ escalation_keywords: v })} hint="Messages containing these go to a human and pause AI for that conversation (refunds, complaints, disputes, discounts…)." />
          <Field label="System instructions" textarea rows={6} value={s.system_instructions} onChange={(v) => set({ system_instructions: v })} />
        </Card>
      )}

      {sub === 'channels' && (
        <Card title="Communication channels" subtitle="Enable each channel independently. A channel also needs its credentials (see Integrations)." actions={!readOnly && <Btn onClick={() => save('ai_settings', s)}>Save channels</Btn>}>
          <div className="space-y-4">
            {CHANNELS.filter((c) => ['web', 'whatsapp', 'instagram', 'messenger'].includes(c.id)).map((c) => (
              <Toggle key={c.id} label={c.label} hint={c.note} checked={s.channels[c.id]} onChange={(v) => set({ channels: { ...s.channels, [c.id]: v } })} />
            ))}
          </div>
          <p className="text-stone-500">Meta webhook URL for WhatsApp / Instagram / Messenger: <code>{typeof window !== 'undefined' ? window.location.origin : ''}/api/webhooks/meta</code></p>
        </Card>
      )}

      {sub === 'knowledge' && <KnowledgeBase entries={docs.knowledge_base} readOnly={readOnly} onSave={(kb) => save('knowledge_base', kb)} />}
      {sub === 'playground' && <Playground plannerAvailable={docs.feature_flags.ai_travel_planner} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-stone-200 p-4">
      <p className="text-[10px] uppercase tracking-wider text-stone-500">{label}</p>
      <p className="text-sm font-semibold text-espresso mt-1">{value}</p>
    </div>
  );
}

function KnowledgeBase({ entries, readOnly, onSave }: { entries: KbEntry[]; readOnly: boolean; onSave: (kb: KbEntry[]) => Promise<boolean> }) {
  const [list, setList] = useState(entries);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [editing, setEditing] = useState<KbEntry | null>(null);
  const [importText, setImportText] = useState('');

  const filtered = useMemo(() => list.filter((e) => (cat === 'All' || e.category === cat) && `${e.title} ${e.content}`.toLowerCase().includes(q.toLowerCase())), [list, q, cat]);

  async function commit(next: KbEntry[]) {
    if (await onSave(next)) setList(next);
  }

  function upsert(e: KbEntry) {
    const next = list.some((x) => x.id === e.id) ? list.map((x) => (x.id === e.id ? e : x)) : [e, ...list];
    commit(next);
    setEditing(null);
  }

  function importDocument() {
    // Split pasted document text into reviewable DRAFT entries (paragraph per entry).
    const blocks = importText.split(/\n{2,}/).map((b) => b.trim()).filter((b) => b.length > 20).slice(0, 50);
    if (!blocks.length) return toast('Nothing to import', 'error');
    const now = new Date().toISOString();
    const drafts: KbEntry[] = blocks.map((b) => ({ id: uid('kb-'), category: 'Villa information', title: b.split('\n')[0].slice(0, 80), content: b, status: 'draft', source: 'document', updated_at: now }));
    commit([...drafts, ...list]);
    setImportText('');
    toast(`${drafts.length} draft entries created — review and publish them.`);
  }

  async function readFile(file: File) {
    if (file.size > 500_000) return toast('File too large (max 500 KB text).', 'error');
    if (!/\.(txt|md|csv)$/i.test(file.name)) return toast('Supported: .txt, .md, .csv (copy text from PDF/Word and paste).', 'error');
    setImportText(await file.text());
  }

  return (
    <div className="space-y-4">
      <Card title="Approved knowledge" subtitle="Only PUBLISHED entries are used by the AI. Never add prices or policies that are not confirmed." actions={!readOnly && <Btn onClick={() => setEditing({ id: uid('kb-'), category: KB_CATEGORIES[0], title: '', content: '', status: 'draft', source: 'manual', updated_at: '' })}>Add entry</Btn>}>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Search knowledge" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="border border-stone-300 px-2.5 py-2 text-xs flex-1 min-w-[160px]" />
          <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="border border-stone-300 px-2.5 py-2 text-xs">
            <option>All</option>
            {KB_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        {filtered.length === 0 ? (
          <Empty title="No knowledge entries yet">Add villa facts, rates, policies and packages so the AI can answer accurately.</Empty>
        ) : (
          <ul className="divide-y divide-stone-100">
            {filtered.map((e) => (
              <li key={e.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><Badge>{e.status === 'published' ? 'Approved' : 'Draft'}</Badge><span className="text-stone-500">{e.category}</span>{e.source === 'document' && <span className="text-stone-400">· imported</span>}</div>
                  <p className="font-semibold text-espresso mt-1">{e.title}</p>
                  <p className="text-stone-600 line-clamp-2 whitespace-pre-line">{e.content}</p>
                </div>
                {!readOnly && (
                  <div className="flex gap-2">
                    <Btn kind="ghost" onClick={() => setEditing(e)}>Edit</Btn>
                    <Btn kind="ghost" onClick={() => commit(list.map((x) => (x.id === e.id ? { ...x, status: x.status === 'published' ? 'draft' : 'published', updated_at: new Date().toISOString() } : x)))}>{e.status === 'published' ? 'Unpublish' : 'Publish'}</Btn>
                    <Btn kind="danger" onClick={() => confirmAction('Delete this entry?') && commit(list.filter((x) => x.id !== e.id))}>Delete</Btn>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <Card title={editing.title ? 'Edit entry' : 'New entry'} actions={<><Btn kind="ghost" onClick={() => setEditing(null)}>Cancel</Btn><Btn onClick={() => editing.title && editing.content ? upsert({ ...editing, updated_at: new Date().toISOString() }) : toast('Title and content required', 'error')}>Save entry</Btn></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Category" value={editing.category} options={KB_CATEGORIES as unknown as string[]} onChange={(v) => setEditing({ ...editing, category: v })} />
            <Select label="Status" value={editing.status} options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published (used by AI)' }]} onChange={(v) => setEditing({ ...editing, status: v })} />
          </div>
          <Field label="Title" value={editing.title} onChange={(v) => setEditing({ ...editing, title: v })} />
          <Field label="Content" textarea rows={6} value={editing.content} onChange={(v) => setEditing({ ...editing, content: v })} />
        </Card>
      )}

      {!readOnly && (
        <Card title="Import from a document" subtitle="Upload a .txt/.md/.csv file or paste text. Each paragraph becomes a DRAFT entry for you to review before publishing.">
          <input type="file" accept=".txt,.md,.csv" aria-label="Upload document" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
          <Field label="Document text" textarea rows={6} value={importText} onChange={setImportText} />
          <Btn onClick={importDocument} disabled={!importText.trim()}>Extract draft entries</Btn>
        </Card>
      )}
    </div>
  );
}

function Playground({ plannerAvailable }: { plannerAvailable: boolean }) {
  const [history, setHistory] = useState<{ role: 'guest' | 'ai'; text: string }[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [planner, setPlanner] = useState(false);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    const message = text;
    setText('');
    const r = await fetch('/api/admin/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'playground', message, history, planner }) }).then((x) => x.json()).catch(() => ({ error: 'Network error' }));
    setHistory((h) => [...h, { role: 'guest', text: message }, { role: 'ai', text: r.reply || `⚠ ${r.error || 'No reply'}${r.escalated ? ' (escalated)' : ''}` }]);
    setBusy(false);
  }

  return (
    <Card title="AI playground" subtitle="Test answers safely. Inquiries are NOT created here and nothing is sent to guests." actions={<Btn kind="ghost" onClick={() => setHistory([])}>Clear</Btn>}>
      {plannerAvailable && <Toggle label="Travel planner mode" checked={planner} onChange={setPlanner} />}
      <div className="space-y-2 max-h-[420px] overflow-y-auto">
        {history.length === 0 && <p className="text-stone-500">Try: “Is the villa free from 2027-02-10 to 2027-02-14 for 2 guests?”</p>}
        {history.map((m, i) => (
          <div key={i} className={`max-w-[85%] px-3 py-2 whitespace-pre-wrap ${m.role === 'guest' ? 'ml-auto bg-espresso text-ivory' : 'bg-stone-50 border border-stone-200'}`}>{m.text}</div>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label="Test message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} className="flex-1 border border-stone-300 px-2.5 py-2 text-xs" placeholder="Write a guest message…" />
        <Btn onClick={send} disabled={busy}>{busy ? 'Thinking…' : 'Send'}</Btn>
      </div>
    </Card>
  );
}
