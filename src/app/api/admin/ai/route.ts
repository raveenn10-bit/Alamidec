import { NextRequest, NextResponse } from 'next/server';
import { aiKeyConfigured, blankConversation, generateConciergeReply } from '@/lib/platform/ai';
import { testIntegration } from '@/lib/platform/integrations';
import { getDoc, newId } from '@/lib/platform/store';
import { requireAdmin, sameOrigin } from '@/lib/platform/guard';
import { sanitizeText } from '@/lib/dates';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  return NextResponse.json({ key_configured: aiKeyConfigured(), usage: await getDoc('ai_usage') });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  const body = await req.json();
  if (body.action === 'test') return NextResponse.json(await testIntegration('gemini'));
  if (body.action === 'playground') {
    if (session.role === 'staff') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    const conv = blankConversation('web', 'playground');
    const history: { role: 'guest' | 'ai'; text: string }[] = Array.isArray(body.history) ? body.history.slice(-12) : [];
    for (const h of history) conv.messages.push({ id: newId(), role: h.role === 'ai' ? 'ai' : 'guest', text: sanitizeText(h.text, 2000), at: '' });
    conv.messages.push({ id: newId(), role: 'guest', text: sanitizeText(body.message, 2000), at: '' });
    const r = await generateConciergeReply(conv, { playground: true, planner: Boolean(body.planner) });
    return NextResponse.json({ reply: r.reply, escalated: r.escalated, error: r.error || null });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
