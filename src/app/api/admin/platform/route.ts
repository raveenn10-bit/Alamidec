import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDoc, setDoc, updateDoc } from '@/lib/platform/store';
import { defaultDocs, type DocKey, type PlatformDocs } from '@/lib/platform/schema';
import { canRead, canWrite, requireAdmin, sameOrigin } from '@/lib/platform/guard';
import { audit } from '@/lib/platform/audit';

const KEYS = Object.keys(defaultDocs()) as DocKey[];

export async function GET(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  const wanted = (req.nextUrl.searchParams.get('keys') || '').split(',').filter((k): k is DocKey => KEYS.includes(k as DocKey));
  const out: Partial<PlatformDocs> = {};
  await Promise.all(
    wanted.filter((k) => canRead(session.role, k)).map(async (k) => {
      (out as Record<string, unknown>)[k] = await getDoc(k);
    })
  );
  return NextResponse.json(out);
}

export async function PUT(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  const raw = await req.text();
  if (raw.length > 1_500_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  let body: { key?: string; data?: unknown };
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const key = body.key as DocKey;
  if (!KEYS.includes(key)) return NextResponse.json({ error: 'Unknown module' }, { status: 400 });
  if (!canWrite(session.role, key)) return NextResponse.json({ error: 'Your role cannot change this module.' }, { status: 403 });
  const def = defaultDocs()[key];
  if (Array.isArray(def) !== Array.isArray(body.data) || typeof body.data !== 'object' || body.data === null) {
    return NextResponse.json({ error: 'Invalid data shape' }, { status: 400 });
  }
  await setDoc(key, body.data as PlatformDocs[typeof key]);
  await audit(session.email, `${key}_updated`, 'platform');
  if (['marketing', 'brand', 'pages', 'feature_flags', 'ai_settings', 'upsells', 'translations'].includes(key)) revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}

/** Page publishing with revision history. */
export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (!canWrite(session.role, 'pages')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { action, slug, at } = await req.json();
  const result = await updateDoc('pages', (pages) => {
    const p = pages.find((x) => x.slug === slug);
    if (!p) return 'Page not found';
    if (action === 'publish') {
      if (p.published) p.revisions.unshift({ at: p.published_at || new Date().toISOString(), by: session.email, body: p.published });
      p.revisions = p.revisions.slice(0, 20);
      p.published = p.draft;
      p.published_at = new Date().toISOString();
    } else if (action === 'unpublish') {
      p.published = '';
      p.published_at = null;
    } else if (action === 'restore') {
      const r = p.revisions.find((x) => x.at === at);
      if (!r) return 'Revision not found';
      p.draft = r.body;
    } else return 'Unknown action';
    return null;
  });
  if (result) return NextResponse.json({ error: result }, { status: 400 });
  await audit(session.email, `page_${action}`, 'pages', { slug });
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, pages: await getDoc('pages') });
}
