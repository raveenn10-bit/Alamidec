import { NextRequest, NextResponse } from 'next/server';
import { getCalendarState, syncCalendars } from '@/lib/ical';
import { requireAdmin, sameOrigin } from '@/lib/platform/guard';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const s = await getCalendarState();
  return NextResponse.json({ feed_path: `/api/calendar/${s.feed_token}.ics`, status: s.status });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  return NextResponse.json({ status: await syncCalendars() });
}
