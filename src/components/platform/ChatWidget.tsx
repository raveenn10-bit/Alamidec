'use client';

import { withBrand } from '@/components/public/Brand';
import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';

interface Msg { id: string; role: 'guest' | 'ai' | 'staff'; text: string }

function sessionId(): string {
  try {
    let s = localStorage.getItem('alami_chat');
    if (!s) { s = crypto.randomUUID(); localStorage.setItem('alami_chat', s); }
    return s;
  } catch {
    return 'tmp-' + Math.random().toString(36).slice(2);
  }
}

export default function ChatWidget({ name, planner }: { name: string; planner: boolean }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const sid = useRef('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { sid.current = sessionId(); }, []);

  useEffect(() => {
    if (!open) return;
    let stop = false;
    async function poll() {
      try {
        const r = await fetch(`/api/chat?session=${sid.current}`, { cache: 'no-store' });
        const j = await r.json();
        if (!stop && Array.isArray(j.messages)) setMsgs(j.messages);
      } catch { /* offline */ }
    }
    poll();
    // Light polling only while the panel is open (staff replies).
    const t = setInterval(poll, 15000);
    return () => { stop = true; clearInterval(t); };
  }, [open]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setErr('');
    setText('');
    setMsgs((m) => [...m, { id: `local-${Date.now()}`, role: 'guest', text: message }]);
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: sid.current, message, planner }),
      });
      const j = await r.json();
      if (!r.ok) setErr(j.error || 'Message not sent.');
      else if (j.reply) setMsgs((m) => [...m, { id: `ai-${Date.now()}`, role: 'ai', text: j.reply }]);
    } catch {
      setErr('Connection problem — please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[55] print:hidden">
      {open ? (
        <div className="w-[min(92vw,360px)] h-[min(70vh,520px)] rounded-2xl overflow-hidden bg-ivory border border-sand shadow-2xl flex flex-col text-espresso">
          <div className="flex items-center justify-between px-4 py-3 bg-espresso text-ivory">
            <div>
              <p className="font-editorial text-lg leading-none">{withBrand(name)}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-champagne mt-1">AI assistant · host on hand</p>
            </div>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
            {msgs.length === 0 && (
              <p className="text-espresso/70 text-xs leading-relaxed">
                Ayubowan. Ask about the villa, dates, or arranging your stay. Prices and availability are checked live; bookings are confirmed by our host.
              </p>
            )}
            {msgs.map((m) => (
              <div key={m.id} className={`max-w-[85%] px-3 py-2 whitespace-pre-wrap ${m.role === 'guest' ? 'ml-auto bg-espresso text-ivory' : 'bg-white border border-sand/70'}`}>
                {m.role === 'staff' && <span className="block text-[10px] uppercase tracking-wider text-champagne mb-0.5">Host</span>}
                {m.text}
              </div>
            ))}
            {busy && <p className="text-xs text-espresso/60">Typing…</p>}
            {err && <p className="text-xs text-red-700">{err}</p>}
            <div ref={endRef} />
          </div>
          <form onSubmit={send} className="flex border-t border-sand">
            <label htmlFor="alami-chat" className="sr-only">Message</label>
            <input id="alami-chat" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a message…" className="flex-1 bg-transparent px-3 py-3 text-sm outline-none" />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="px-4 text-espresso disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </form>
          <p className="text-[10px] text-espresso/50 px-3 pb-2">AI replies may be imperfect. Messages are stored to help our host follow up.</p>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} aria-label="Open chat" className="h-14 w-14 rounded-full bg-espresso text-ivory shadow-xl flex items-center justify-center hover:bg-champagne hover:text-espresso transition">
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
