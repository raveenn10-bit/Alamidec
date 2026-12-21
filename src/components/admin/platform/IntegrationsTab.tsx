'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Btn, Card, Loading, Toggle, toast } from './ui';

interface Row {
  id: string;
  label: string;
  status: string;
  configured: boolean;
  enabled: boolean;
  permissions: string;
  setup: string;
  testable: boolean;
  missing_env: string[];
  last_test: { ok: boolean; at: string; message: string } | null;
}

export default function IntegrationsTab({ role }: { role: string }) {
  const [data, setData] = useState<{ storage: string; integrations: Row[] } | null>(null);
  const [busy, setBusy] = useState('');
  const canEdit = role !== 'staff';

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/integrations', { cache: 'no-store' });
    setData(await r.json());
  }, []);
  useEffect(() => { load(); }, [load]);

  async function post(body: Record<string, unknown>) {
    const r = await fetch('/api/admin/integrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json().catch(() => ({}));
  }

  if (!data) return <Loading />;

  return (
    <div className="space-y-4">
      <Card title="Platform storage" subtitle="Where AI, marketing, CMS pages and checklist data are saved.">
        <p>
          Current mode: <b>{data.storage}</b>.{' '}
          {data.storage === 'ephemeral' && <span className="text-red-700">Not durable on Vercel — connect Supabase (run migration 010) or the Cloudflare backend before relying on saved data.</span>}
          {data.storage === 'supabase' && <span className="text-emerald-700">Durable (Supabase).</span>}
        </p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {data.integrations.map((i) => (
          <Card key={i.id} title={i.label} actions={<Badge>{i.status}</Badge>}>
            <p><span className="text-stone-500">Permissions:</span> {i.permissions}</p>
            <p><span className="text-stone-500">Setup:</span> {i.setup}</p>
            {i.missing_env.length > 0 && <p className="text-amber-800">Missing server env: <code>{i.missing_env.join(', ')}</code></p>}
            {i.last_test && (
              <p className={i.last_test.ok ? 'text-emerald-700' : 'text-red-700'}>
                Last test {new Date(i.last_test.at).toLocaleString()}: {i.last_test.message}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              {canEdit && (
                <Toggle label="Enabled" checked={i.enabled} onChange={async (v) => { await post({ action: 'toggle', id: i.id, enabled: v }); load(); }} />
              )}
              {canEdit && i.testable && (
                <Btn kind="ghost" disabled={!i.configured || busy === i.id} onClick={async () => {
                  setBusy(i.id);
                  const r = await post({ action: 'test', id: i.id });
                  setBusy('');
                  toast(r.ok ? `${i.label}: connected` : `${i.label}: ${r.message}`, r.ok ? 'ok' : 'error');
                  load();
                }}>{busy === i.id ? 'Testing…' : 'Test connection'}</Btn>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
