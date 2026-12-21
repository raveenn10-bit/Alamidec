import type { MetadataRoute } from 'next';
import { getDoc } from '@/lib/platform/store';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app';
  const m = await getDoc('marketing').catch(() => null);
  if (m && !m.indexing_enabled) return { rules: [{ userAgent: '*', disallow: '/' }] };
  const disallow = Array.from(new Set(['/admin', '/api/', ...(m?.robots_disallow || [])]));
  return { rules: [{ userAgent: '*', allow: '/', disallow }], sitemap: `${baseUrl}/sitemap.xml` };
}
