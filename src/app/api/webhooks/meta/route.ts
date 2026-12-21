import { NextRequest, NextResponse } from 'next/server';
import { handleInboundMessage } from '@/lib/platform/ai';
import { sendChannelMessage, verifyMetaSignature } from '@/lib/platform/integrations';
import type { ChannelId } from '@/lib/platform/schema';

/** Meta webhook verification handshake. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const token = process.env.META_VERIFY_TOKEN;
  if (token && p.get('hub.mode') === 'subscribe' && p.get('hub.verify_token') === token) {
    return new NextResponse(p.get('hub.challenge') || '', { status: 200 });
  }
  return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
}

interface Inbound { channel: ChannelId; from: string; text: string; name?: string }

function extract(body: Record<string, any>): Inbound[] {
  const out: Inbound[] = [];
  for (const entry of body.entry || []) {
    // WhatsApp Cloud API
    for (const change of entry.changes || []) {
      const v = change.value || {};
      const contacts = v.contacts || [];
      for (const m of v.messages || []) {
        if (m.type === 'text' && m.text?.body) {
          out.push({ channel: 'whatsapp', from: m.from, text: m.text.body, name: contacts[0]?.profile?.name });
        }
      }
    }
    // Messenger / Instagram
    for (const ev of entry.messaging || []) {
      if (ev.message?.text && !ev.message.is_echo) {
        out.push({ channel: body.object === 'instagram' ? 'instagram' : 'messenger', from: ev.sender?.id, text: ev.message.text });
      }
    }
  }
  return out;
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyMetaSignature(raw, req.headers.get('x-hub-signature-256'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }
  let body: Record<string, any>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ ok: true }); }
  for (const msg of extract(body).slice(0, 5)) {
    if (!msg.from) continue;
    const { reply } = await handleInboundMessage({ channel: msg.channel, externalId: msg.from, text: msg.text, name: msg.name, contact: msg.channel === 'whatsapp' ? `+${msg.from}` : '' });
    if (reply) await sendChannelMessage(msg.channel, msg.from, reply);
  }
  return NextResponse.json({ ok: true });
}
