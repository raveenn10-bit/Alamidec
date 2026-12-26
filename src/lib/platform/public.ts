import type { Metadata } from 'next';
import { getDocs } from './store';

/** Public-safe subset of platform settings (no secrets, no internal data). */
export async function getPublicPlatform() {
  const d = await getDocs(['marketing', 'ai_settings', 'feature_flags', 'brand', 'pages']);
  return {
    social: d.marketing.social,
    analytics: d.marketing.analytics,
    structuredData: d.marketing.structured_data_enabled,
    chat: {
      enabled: d.ai_settings.enabled && d.ai_settings.channels.web && Boolean(process.env.GEMINI_API_KEY),
      name: d.ai_settings.assistant_name,
      planner: d.feature_flags.ai_travel_planner,
    },
    brand: d.brand,
    legalLinks: d.pages.filter((p) => p.published).map((p) => ({ slug: p.slug, title: p.title })),
  };
}

/** Extras approved by the owner; empty unless the module is switched on. */
export async function getPublicExtras() {
  const { feature_flags, upsells } = await getDocs(['feature_flags', 'upsells']);
  return feature_flags.upsells ? upsells.filter((u) => u.confirmed && u.active && u.title.trim()) : [];
}

/** Overlay admin-managed SEO settings for a path on top of a page's default metadata. */
export async function withSeo(path: string, base: Metadata): Promise<Metadata> {
  try {
    const { marketing } = await getDocs(['marketing']);
    const seo = marketing.seo_pages.find((p) => p.path === path);
    const noindex = !marketing.indexing_enabled || Boolean(seo?.noindex);
    const og = { ...(base.openGraph || {}) } as NonNullable<Metadata['openGraph']>;
    if (seo?.og_title || seo?.title) (og as Record<string, unknown>).title = seo.og_title || seo.title;
    if (seo?.og_description || seo?.description) (og as Record<string, unknown>).description = seo.og_description || seo.description;
    if (seo?.og_image) (og as Record<string, unknown>).images = [{ url: seo.og_image }];
    return {
      ...base,
      ...(seo?.title ? { title: seo.title } : {}),
      ...(seo?.description ? { description: seo.description } : {}),
      alternates: { ...(base.alternates || {}), canonical: seo?.canonical || base.alternates?.canonical || path },
      openGraph: og,
      ...(noindex ? { robots: { index: false, follow: false } } : {}),
    };
  } catch {
    return base;
  }
}
