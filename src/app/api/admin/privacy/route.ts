import { NextRequest, NextResponse } from 'next/server';
import { getFullDatabase, getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import { getDoc, updateDoc } from '@/lib/platform/store';
import { requireAdmin, sameOrigin } from '@/lib/platform/guard';
import { audit } from '@/lib/platform/audit';

/** Guest data export (GET ?email=) and erasure (DELETE ?email=). Owner/manager only. */
export async function GET(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (session.role === 'staff') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const email = (req.nextUrl.searchParams.get('email') || '').toLowerCase().trim();
  if (!email.includes('@')) return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  const db = await getFullDatabase();
  const conversations = (await getDoc('conversations')).filter((c) => c.guest_contact.toLowerCase() === email);
  const data = {
    exported_at: new Date().toISOString(),
    guest: db.guests.filter((g) => g.email.toLowerCase() === email),
    bookings: db.bookings.filter((b) => b.guest_email.toLowerCase() === email).map(({ internal_notes: _n, ...b }) => b),
    inquiries: db.inquiries.filter((i) => i.guest_email.toLowerCase() === email).map(({ internal_notes: _n, ...i }) => i),
    conversations: conversations.map((c) => ({ channel: c.channel, created_at: c.created_at, messages: c.messages.filter((m) => m.role !== 'system') })),
  };
  await audit(session.email, 'guest_data_exported', 'privacy', { email });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="guest-data-${email}.json"` },
  });
}

export async function DELETE(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (session.role !== 'owner') return NextResponse.json({ error: 'Only the owner can erase guest data.' }, { status: 403 });
  const email = (req.nextUrl.searchParams.get('email') || '').toLowerCase().trim();
  if (!email.includes('@')) return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  // Bookings and payments are kept for accounting; personal fields are anonymised.
  const anon = { guest_name: 'Erased guest', guest_email: `erased-${Date.now()}@invalid`, guest_phone: '', guest_country: '', special_requests: '' };
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    await sb.from('bookings').update(anon).ilike('guest_email', email);
    await sb.from('inquiries').delete().ilike('guest_email', email);
    await sb.from('guests').delete().ilike('email', email);
  } else {
    await mutateLocalDb(session.email, 'guest_data_erased', 'privacy', (db) => {
      db.bookings.forEach((b) => { if (b.guest_email.toLowerCase() === email) Object.assign(b, anon); });
      db.inquiries = db.inquiries.filter((i) => i.guest_email.toLowerCase() !== email);
      db.guests = db.guests.filter((g) => g.email.toLowerCase() !== email);
    });
  }
  await updateDoc('conversations', (list) => {
    for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].guest_contact.toLowerCase() === email) list.splice(i, 1);
  });
  await audit(session.email, 'guest_data_erased', 'privacy', { email_hash: email.length });
  return NextResponse.json({ ok: true });
}
