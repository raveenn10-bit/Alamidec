import { NextRequest, NextResponse } from 'next/server';
import { integrationStatuses, testIntegration } from '@/lib/platform/integrations';
import { storageMode } from '@/lib/db/backend';
import { requireAdmin, sameOrigin } from '@/lib/platform/guard';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  return NextResponse.json({ storage: storageMode(), integrations: await integrationStatuses() });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (session.role === 'staff') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { action, id } = await req.json();
  if (action === 'test') return NextResponse.json(await testIntegration(String(id)));
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
