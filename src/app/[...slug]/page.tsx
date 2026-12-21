import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getDoc } from '@/lib/platform/store';

export const dynamic = 'force-dynamic';

/** Catches only unmatched URLs: applies admin-managed redirects, otherwise 404. */
export default async function CatchAll({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = '/' + slug.map((s) => decodeURIComponent(s)).join('/');
  const { redirects } = await getDoc('marketing');
  const hit = redirects.find((r) => r.from.replace(/\/$/, '') === path.replace(/\/$/, ''));
  if (hit && (hit.to.startsWith('/') || /^https:\/\//.test(hit.to))) {
    if (hit.permanent) permanentRedirect(hit.to);
    redirect(hit.to);
  }
  notFound();
}
