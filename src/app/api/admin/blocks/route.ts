import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { isValidIsoDate, sanitizeText } from '@/lib/dates';
import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import type { AvailabilityBlock } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const startDate = body.start_date;
    const endDate = body.end_date;
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || endDate <= startDate) {
      return NextResponse.json(
        { error: 'Valid start and end dates (end after start) are required.' },
        { status: 400 }
      );
    }

    const reason = sanitizeText(body.reason, 120) || 'Owner Block';
    const source = ['Manual', 'Airbnb', 'Booking.com', 'Maintenance'].includes(body.source)
      ? body.source
      : 'Manual';
    const notes = sanitizeText(body.notes, 500);

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const { data, error } = await sb
        .from('availability_blocks')
        .insert({ start_date: startDate, end_date: endDate, reason, source, notes })
        .select('*')
        .single();
      if (error || !data) {
        return NextResponse.json({ error: error?.message || 'Failed to block dates.' }, { status: 500 });
      }
      return NextResponse.json({ block: data }, { status: 201 });
    }

    const block = await mutateLocalDb<AvailabilityBlock>(
      session.email,
      'dates_blocked',
      'availability_block',
      (db) => {
        const item: AvailabilityBlock = {
          id: crypto.randomUUID(),
          start_date: startDate,
          end_date: endDate,
          reason,
          source,
          notes,
          created_at: new Date().toISOString(),
        };
        db.availability_blocks.push(item);
        return item;
      }
    );

    return NextResponse.json({ block }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/blocks error:', err);
    return NextResponse.json({ error: 'Failed to create availability block.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Block id required.' }, { status: 400 });

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    await sb.from('availability_blocks').delete().eq('id', id);
    return NextResponse.json({ ok: true });
  }

  await mutateLocalDb(session.email, 'dates_unblocked', 'availability_block', (db) => {
    db.availability_blocks = db.availability_blocks.filter((b) => b.id !== id);
  });
  return NextResponse.json({ ok: true });
}
