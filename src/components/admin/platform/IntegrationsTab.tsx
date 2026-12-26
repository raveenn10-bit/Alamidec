'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Btn, Card, Loading, toast } from './ui';

interface Row {
  id: string;
  label: string;
  status: string;
  configured: boolean;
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
    if (r.ok) setData(await r.json());
    else toast('Could not load the integrations.', 'error');
  }, []);
  useEffect(() => { load(); }, [load]);

  async function post(body: Record<string, unknown>) {
    const r = await fetch('/api/admin/integrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json().catch(() => ({}));
  }

  if (!data) return <Loading />;

  return (
    <div className="space-y-4">
      <Card title="Storage" subtitle="Where bookings, settings and photos are saved.">
        <p>
          Current mode: <b>{({ postgres: 'Database', 'local-file': 'Local file', ephemeral: 'Temporary' } as Record<string, string>)[data.storage]}</b>.{' '}
          {data.storage === 'ephemeral' && <span className="text-red-700">No database is connected, so nothing here is kept. In Vercel open this project → Storage → Create Database → Neon → Connect, then redeploy.</span>}
          {data.storage === 'postgres' && <span className="text-emerald-700">Database connected. Everything is saved permanently.</span>}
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
