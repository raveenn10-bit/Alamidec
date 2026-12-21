import { NextRequest, NextResponse } from 'next/server';
import { getDoc, newId, updateDoc } from '@/lib/platform/store';
import { sendChannelMessage } from '@/lib/platform/integrations';
import { requireAdmin, sameOrigin } from '@/lib/platform/guard';
import { sanitizeText } from '@/lib/dates';
import type { ConversationStatus } from '@/lib/platform/schema';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  return NextResponse.json({ conversations: await getDoc('conversations') });
}

const STATUSES: ConversationStatus[] = ['Open', 'Needs human', 'Waiting guest', 'Closed'];

export async function PATCH(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  const body = await req.json();
  const list = await getDoc('conversations');
  const conv = list.find((c) => c.id === body.id);
  if (!conv) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });

  let sendError: string | undefined;
  if (body.action === 'reply') {
    const text = sanitizeText(body.text, 2000);
    if (!text) return NextResponse.json({ error: 'Message is empty' }, { status: 400 });
    const r = await sendChannelMessage(conv.channel, conv.external_id, text);
    if (!r.ok) sendError = r.error;
  }

  await updateDoc('conversations', (all) => {
    const c = all.find((x) => x.id === body.id);
    if (!c) return;
    const now = new Date().toISOString();
    switch (body.action) {
      case 'reply':
        c.messages.push({ id: newId('m-'), role: 'staff', text: sanitizeText(body.text, 2000), at: now, author: session.fullName });
        if (sendError) c.messages.push({ id: newId('m-'), role: 'system', text: `Delivery failed: ${sendError}`, at: now });
        c.status = 'Waiting guest';
        c.last_activity = now;
        break;
      case 'pause': c.ai_paused = true; break;
      case 'resume': c.ai_paused = false; c.escalated = false; if (c.status === 'Needs human') c.status = 'Open'; break;
      case 'read': c.unread = 0; break;
      case 'update':
        if (STATUSES.includes(body.status)) c.status = body.status;
        if (typeof body.assigned_to === 'string') c.assigned_to = sanitizeText(body.assigned_to, 120);
        if (typeof body.internal_notes === 'string') c.internal_notes = sanitizeText(body.internal_notes, 3000);
        if (typeof body.guest_name === 'string') c.guest_name = sanitizeText(body.guest_name, 120);
        if (typeof body.language === 'string') c.language = sanitizeText(body.language, 40);
        break;
      case 'delete': all.splice(all.indexOf(c), 1); break;
    }
  });
  return NextResponse.json({ ok: !sendError, error: sendError || null, conversations: await getDoc('conversations') });
}
