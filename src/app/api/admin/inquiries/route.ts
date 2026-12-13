import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import type { InquiryStatus } from '@/lib/types';

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const id = body.id as string;
    const status = (['New', 'Contacted', 'Resolved'].includes(body.status)
      ? body.status
      : 'New') as InquiryStatus;
    const internalNotes = sanitizeText(body.internal_notes, 1000);
    const now = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const { data, error } = await sb
        .from('inquiries')
        .update({ status, internal_notes: internalNotes, updated_at: now })
        .eq('id', id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ inquiry: data });
    }

    const inquiry = await mutateLocalDb(session.email, 'inquiry_updated', 'inquiry', (db) => {
      const target = db.inquiries.find((i) => i.id === id);
      if (!target) return null;
      target.status = status;
      target.internal_notes = internalNotes;
      target.updated_at = now;
      return target;
    });
    if (!inquiry) return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    return NextResponse.json({ inquiry });
  } catch (err) {
    console.error('PATCH /api/admin/inquiries error:', err);
    return NextResponse.json({ error: 'Failed to update inquiry.' }, { status: 500 });
  }
}
