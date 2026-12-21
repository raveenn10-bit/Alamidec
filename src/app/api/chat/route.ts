import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/auth';
import { handleInboundMessage } from '@/lib/platform/ai';
import { getDoc } from '@/lib/platform/store';
import { sanitizeText } from '@/lib/dates';

function sessionId(v: unknown): string {
  return String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 48);
}

/** Public: poll messages for this browser's chat session. */
export async function GET(req: NextRequest) {
  const sid = sessionId(req.nextUrl.searchParams.get('session'));
  if (!sid) return NextResponse.json({ messages: [] });
  const conv = (await getDoc('conversations')).find((c) => c.channel === 'web' && c.external_id === sid);
  return NextResponse.json({
    messages: (conv?.messages || []).filter((m) => m.role !== 'system').map((m) => ({ id: m.id, role: m.role, text: m.text, at: m.at })),
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`chat:${ip}`, 12, 60_000)) {
    return NextResponse.json({ error: 'Too many messages — please wait a moment.' }, { status: 429 });
  }
  const s = await getDoc('ai_settings');
  if (!s.enabled || !s.channels.web) return NextResponse.json({ error: 'Chat is not available right now.' }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const sid = sessionId(body.session);
  const text = sanitizeText(body.message, 1000);
  if (!sid || !text) return NextResponse.json({ error: 'Message required' }, { status: 400 });
  const { reply } = await handleInboundMessage({
    channel: 'web',
    externalId: sid,
    text,
    name: sanitizeText(body.name, 80),
    planner: Boolean(body.planner),
  });
  return NextResponse.json({ reply });
}
