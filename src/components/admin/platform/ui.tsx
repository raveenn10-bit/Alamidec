'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { DocKey, PlatformDocs } from '@/lib/platform/schema';

/* ---------- data hook ---------- */

export function usePlatformDocs<K extends DocKey>(keys: K[]) {
  const [docs, setDocs] = useState<Pick<PlatformDocs, K> | null>(null);
  const [error, setError] = useState('');
  const keyStr = keys.join(',');

  const load = useCallback(async () => {
    setError('');
    const r = await fetch(`/api/admin/platform?keys=${keyStr}`, { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setError(j.error || 'Failed to load');
    else setDocs(j);
  }, [keyStr]);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(async <T extends K>(key: T, data: PlatformDocs[T]) => {
    const r = await fetch('/api/admin/platform', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, data }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      toast(j.error || 'Save failed', 'error');
      return false;
    }
    setDocs((d) => (d ? { ...d, [key]: data } : d));
    toast('Saved');
    return true;
  }, []);

  const patch = useCallback(<T extends K>(key: T, data: PlatformDocs[T]) => {
    setDocs((d) => (d ? { ...d, [key]: data } : d));
  }, []);

  return { docs, error, reload: load, save, patch };
}

/* ---------- toast ---------- */

export function toast(message: string, kind: 'ok' | 'error' = 'ok') {
  window.dispatchEvent(new CustomEvent('alami:toast', { detail: { message, kind } }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; kind: string }[]>([]);
  useEffect(() => {
    function on(e: Event) {
      const d = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, ...d }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3500);
    }
    window.addEventListener('alami:toast', on);
    return () => window.removeEventListener('alami:toast', on);
  }, []);
  return (
    <div aria-live="polite" className="fixed top-4 right-4 z-[80] space-y-2">
      {items.map((t) => (
        <div key={t.id} className={`px-4 py-2.5 text-xs shadow-lg border ${t.kind === 'error' ? 'bg-red-50 border-red-300 text-red-800' : 'bg-white border-stone-300 text-espresso'}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}

/* ---------- primitives ---------- */

export function Card({ title, subtitle, actions, children }: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-white border border-stone-200 p-5 space-y-4 text-xs">
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-semibold text-espresso">{title}</h3>}
            {subtitle && <p className="text-stone-500 mt-0.5 leading-relaxed">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

const inputCls = 'w-full border border-stone-300 px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-espresso';

export function Field({ label, value, onChange, type = 'text', placeholder, hint, textarea, rows = 4 }: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  textarea?: boolean;
  rows?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">{label}</span>
      {textarea ? (
        <textarea className={inputCls} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={inputCls} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <span className="block text-[11px] text-stone-500">{hint}</span>}
    </label>
  );
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[] | { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">{label}</span>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {(options as (T | { value: T; label: string })[]).map((o) =>
          typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>
        )}
      </select>
    </label>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-[#5C6B4E]' : 'bg-stone-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
      <span>
        <span className="font-medium text-espresso">{label}</span>
        {hint && <span className="block text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

export function Btn({ children, onClick, kind = 'primary', disabled, type = 'button' }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; type?: 'button' | 'submit' }) {
  const cls =
    kind === 'primary'
      ? 'bg-espresso text-ivory hover:bg-[#5C6B4E]'
      : kind === 'danger'
        ? 'border border-red-300 text-red-700 hover:bg-red-50'
        : 'border border-stone-300 hover:border-espresso';
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider transition disabled:opacity-40 ${cls}`}>
      {children}
    </button>
  );
}

const STATUS_COLORS: Record<string, string> = {
  Connected: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Verified: 'bg-sky-50 text-sky-800 border-sky-200',
  Submitted: 'bg-amber-50 text-amber-800 border-amber-200',
  'Configured (untested)': 'bg-amber-50 text-amber-800 border-amber-200',
  'Needs human': 'bg-red-50 text-red-800 border-red-200',
  'Permission Required': 'bg-orange-50 text-orange-800 border-orange-200',
  Error: 'bg-red-50 text-red-800 border-red-200',
  Disconnected: 'bg-red-50 text-red-800 border-red-200',
};

export function Badge({ children }: { children: string }) {
  return <span className={`inline-block border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${STATUS_COLORS[children] || 'bg-stone-50 text-stone-700 border-stone-200'}`}>{children}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-stone-300 bg-white/60 p-8 text-center text-xs text-stone-500 space-y-2">
      <p className="text-sm font-medium text-espresso">{title}</p>
      {children}
    </div>
  );
}

export function Loading() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => <div key={i} className="h-24 bg-stone-200/60 animate-pulse motion-reduce:animate-none" />)}
    </div>
  );
}

export function SubTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-stone-200 mb-5">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider border-b-2 -mb-px transition ${value === t.id ? 'border-espresso text-espresso' : 'border-transparent text-stone-500 hover:text-espresso'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function uid(prefix = '') {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function confirmAction(message: string) {
  return window.confirm(message);
}
