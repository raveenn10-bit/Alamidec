import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/auth';
import { newId, updateDoc } from '@/lib/platform/store';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`consent:${ip}`, 10, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const visitor = String(body.visitor || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  if (!visitor) return NextResponse.json({ ok: false }, { status: 400 });
  await updateDoc('consent_log', (log) => {
    log.unshift({ id: newId('cs-'), visitor, analytics: Boolean(body.analytics), marketing: Boolean(body.marketing), at: new Date().toISOString() });
    log.splice(2000);
  });
  return NextResponse.json({ ok: true });
}
