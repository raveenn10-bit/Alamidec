import { readMedia } from '@/lib/db/backend';

/** Photos uploaded in Admin → Gallery. The id never changes for a given photo, so it is cached for a year. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const media = /^alami-[a-z0-9-]+\.(jpg|png|webp|avif)$/.test(id) ? await readMedia(id) : null;
  if (!media) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(media.bytes), {
    headers: { 'Content-Type': media.mime, 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
