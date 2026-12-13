import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import type { Amenity, Experience } from '@/lib/types';

export async function PATCH(req: NextRequest) {
  revalidatePath('/', 'layout');
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const now = new Date().toISOString();

    if (body.section === 'website_content' && body.content) {
      const payload = { ...body.content, id: 1, updated_at: now };
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        const { data, error } = await sb
          .from('website_content')
          .update(payload)
          .eq('id', 1)
          .select('*')
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ content: data });
      }
      const content = await mutateLocalDb(session.email, 'content_updated', 'website_content', (db) => {
        db.website_content = { ...db.website_content, ...payload };
        return db.website_content;
      });
      return NextResponse.json({ content });
    }

    if (body.section === 'amenities' && Array.isArray(body.amenities)) {
      const list = (body.amenities as Amenity[]).map((a, idx) => ({
        ...a,
        id: a.id || crypto.randomUUID(),
        sort_order: idx + 1,
        created_at: a.created_at || now,
      }));
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb.from('amenities').upsert(list);
        return NextResponse.json({ amenities: list });
      }
      await mutateLocalDb(session.email, 'amenities_updated', 'amenities', (db) => {
        db.amenities = list;
      });
      return NextResponse.json({ amenities: list });
    }

    if (body.section === 'experiences' && Array.isArray(body.experiences)) {
      const list = (body.experiences as Experience[]).map((e, idx) => ({
        ...e,
        id: e.id || crypto.randomUUID(),
        sort_order: idx + 1,
        created_at: e.created_at || now,
      }));
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb.from('experiences').upsert(list);
        return NextResponse.json({ experiences: list });
      }
      await mutateLocalDb(session.email, 'experiences_updated', 'experiences', (db) => {
        db.experiences = list;
      });
      return NextResponse.json({ experiences: list });
    }

    return NextResponse.json({ error: 'Invalid content section.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/admin/content error:', err);
    return NextResponse.json({ error: 'Failed to update website content.' }, { status: 500 });
  }
}
