import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import { mutateLocalDb } from '@/lib/db/store';
import { deleteMedia, saveMedia, storageMode } from '@/lib/db/backend';
import type { GalleryAsset } from '@/lib/types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role === 'staff') return NextResponse.json({ error: 'Your role cannot change this. Ask the owner or a manager.' }, { status: 403 });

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

    if (storageMode() === 'ephemeral') {
      return NextResponse.json({ error: 'Photos cannot be saved until a database is connected (see Integrations).' }, { status: 503 });
    }

    // Web-sized copy: fast on phones, upright, and without the camera's location data.
    let bytes: Buffer;
    try {
      bytes = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    } catch {
      return NextResponse.json({ error: 'This file is not a readable photo.' }, { status: 400 });
    }
    const filename = `alami-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;
    await saveMedia(filename, 'image/webp', bytes);
    const imageUrl = `/api/media/${filename}`;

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

    revalidatePath('/', 'layout');
    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/gallery error:', err);
    return NextResponse.json({ error: 'Failed to upload image.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role === 'staff') return NextResponse.json({ error: 'Your role cannot change this. Ask the owner or a manager.' }, { status: 403 });

  try {
    const body = await req.json();
    if (Array.isArray(body.assets)) {
      const assets = (body.assets as GalleryAsset[]).map((a, i) => ({
        ...a,
        sort_order: i + 1,
      }));
      await mutateLocalDb(session.email, 'gallery_updated', 'gallery_asset', (db) => {
        db.gallery_assets = assets;
      });
      revalidatePath('/', 'layout');
      return NextResponse.json({ assets });
    }
    return NextResponse.json({ error: 'Invalid gallery payload.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/admin/gallery error:', err);
    return NextResponse.json({ error: 'Failed to update gallery.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role === 'staff') return NextResponse.json({ error: 'Your role cannot change this. Ask the owner or a manager.' }, { status: 403 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Asset id required.' }, { status: 400 });

  const removed = await mutateLocalDb(session.email, 'gallery_deleted', 'gallery_asset', (db) => {
    const hit = db.gallery_assets.find((g) => g.id === id);
    db.gallery_assets = db.gallery_assets.filter((g) => g.id !== id);
    return hit;
  });
  if (removed?.image_url.startsWith('/api/media/')) await deleteMedia(removed.image_url.slice('/api/media/'.length));
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
