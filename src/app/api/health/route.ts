import { NextResponse } from 'next/server';
import { storageMode, testStorage } from '@/lib/db/backend';

export const dynamic = 'force-dynamic';

export async function GET() {
  const mode = storageMode();
  let ok = true;
  if (mode === 'postgres') ok = await testStorage().then(() => true, () => false);
  return NextResponse.json({ ok, time: new Date().toISOString(), database: mode, durable: mode === 'postgres' && ok, ai: Boolean(process.env.GEMINI_API_KEY) }, { status: ok ? 200 : 503 });
}
