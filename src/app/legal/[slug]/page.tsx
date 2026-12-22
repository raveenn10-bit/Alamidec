import { withBrand } from '@/components/public/Brand';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicSiteData } from '@/lib/db/store';
import { getDoc } from '@/lib/platform/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';

export const revalidate = 300;

async function getPage(slug: string) {
  const pages = await getDoc('pages');
  const p = pages.find((x) => x.slug === slug);
  return p && p.published ? p : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPage(slug);
  return p ? { title: p.title, alternates: { canonical: `/legal/${slug}` } } : { title: 'Not found' };
}

/** Minimal, safe text formatting: blank-line paragraphs, "# " headings, "- " bullets. */
function render(body: string) {
  return body.split(/\n{2,}/).map((block, i) => {
    const t = block.trim();
    if (t.startsWith('# ')) return <h2 key={i} className="font-editorial text-3xl mt-10 mb-3">{withBrand(t.slice(2))}</h2>;
    if (t.split('\n').every((l) => l.trim().startsWith('- '))) {
      return <ul key={i} className="list-disc pl-6 space-y-1">{t.split('\n').map((l, j) => <li key={j}>{withBrand(l.trim().slice(2))}</li>)}</ul>;
    }
    return <p key={i} className="whitespace-pre-line">{withBrand(t)}</p>;
  });
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const { settings, content } = await getPublicSiteData();
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app';
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: base },
      { '@type': 'ListItem', position: 2, name: page.title, item: `${base}/legal/${slug}` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, '\\u003c') }} />
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} transparentOnTop={false} />
      <main className="bg-ivory text-espresso pt-32 pb-24">
        <article className="mx-auto max-w-3xl px-5 sm:px-8 space-y-5 text-[15px] leading-relaxed text-espresso/85">
          <h1 className="font-editorial text-5xl text-espresso">{withBrand(page.title)}</h1>
          {page.published_at && <p className="text-[11px] uppercase tracking-[0.22em] text-espresso/50">Updated {page.published_at.slice(0, 10)}</p>}
          {render(page.published)}
        </article>
      </main>
      <SiteFooter settings={settings} content={content} />
    </>
  );
}
