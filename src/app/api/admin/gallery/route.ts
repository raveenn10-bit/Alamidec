import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import type { GalleryAsset } from '@/lib/types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  revalidatePath('/', 'layout');
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const title = sanitizeText(formData.get('title'), 120) || 'ALAMI Villas Photograph';
    const caption = sanitizeText(formData.get('caption'), 240);
    const altText = sanitizeText(formData.get('alt_text'), 240) || title;
    const category = sanitizeText(formData.get('category'), 60) || 'Pool & Courtyard';
    const isFeatured = formData.get('is_featured') === 'true';

    if (!file) {
      return NextResponse.json({ error: 'Image file is required.' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported format. Please upload JPEG, PNG, WebP, or AVIF.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'Image size must be 8 MB or less.' }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
    const filename = `alami-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    let imageUrl = '';

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const { error: upErr } = await sb.storage
        .from('gallery')
        .upload(filename, bytes, { contentType: file.type, upsert: false });
      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }
      const { data: pub } = sb.storage.from('gallery').getPublicUrl(filename);
      imageUrl = pub.publicUrl;

      const { data, error } = await sb
        .from('gallery_assets')
        .insert({
          title,
          caption,
          alt_text: altText,
          category,
          image_url: imageUrl,
          is_featured: isFeatured,
          is_factual_property_photo: true,
          sort_order: 99,
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ asset: data }, { status: 201 });
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), bytes);
    imageUrl = `/uploads/${filename}`;

    const asset = await mutateLocalDb<GalleryAsset>(
      session.email,
      'gallery_image_uploaded',
      'gallery_asset',
      (db) => {
        const item: GalleryAsset = {
          id: crypto.randomUUID(),
          title,
          caption,
          alt_text: altText,
          category,
          image_url: imageUrl,
          is_featured: isFeatured,
          is_factual_property_photo: true,
          sort_order: db.gallery_assets.length + 1,
          created_at: new Date().toISOString(),
        };
        db.gallery_assets.push(item);
        return item;
      }
    );

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/gallery error:', err);
    return NextResponse.json({ error: 'Failed to upload image.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  revalidatePath('/', 'layout');
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    if (Array.isArray(body.assets)) {
      const assets = (body.assets as GalleryAsset[]).map((a, i) => ({
        ...a,
        sort_order: i + 1,
      }));
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb.from('gallery_assets').upsert(assets);
        return NextResponse.json({ assets });
      }
      await mutateLocalDb(session.email, 'gallery_updated', 'gallery_asset', (db) => {
        db.gallery_assets = assets;
      });
      return NextResponse.json({ assets });
    }
    return NextResponse.json({ error: 'Invalid gallery payload.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/admin/gallery error:', err);
    return NextResponse.json({ error: 'Failed to update gallery.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  revalidatePath('/', 'layout');
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Asset id required.' }, { status: 400 });

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    await sb.from('gallery_assets').delete().eq('id', id);
    return NextResponse.json({ ok: true });
  }

  await mutateLocalDb(session.email, 'gallery_deleted', 'gallery_asset', (db) => {
    db.gallery_assets = db.gallery_assets.filter((g) => g.id !== id);
  });
  return NextResponse.json({ ok: true });
}
