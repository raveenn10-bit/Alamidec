import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/db/store';
import { platformStorageMode } from '@/lib/platform/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    time: new Date().toISOString(),
    database: isSupabaseConfigured() ? 'supabase' : 'local-file',
    platform_storage: platformStorageMode(),
    ai: Boolean(process.env.GEMINI_API_KEY),
    cloudflare_backend: Boolean(process.env.CLOUDFLARE_BACKEND_URL),
  });
}
