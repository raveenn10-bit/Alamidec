import type { MetadataRoute } from 'next';
import { getDocs } from '@/lib/platform/store';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app';
  const { marketing, pages } = await getDocs(['marketing', 'pages']);
  const noindex = new Set(marketing.seo_pages.filter((p) => p.noindex).map((p) => p.path));
  const routes = ['', '/villa', '/villa/plan', '/experiences', '/gallery', '/location', '/book', '/contact'].filter((r) => !noindex.has(r || '/'));
  const legal = pages.filter((p) => p.published).map((p) => `/legal/${p.slug}`);
  return [...routes, ...legal].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/book' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/book' ? 0.9 : route.startsWith('/legal') ? 0.4 : 0.8,
  }));
}
