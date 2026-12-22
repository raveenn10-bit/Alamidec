import { BrandName } from '@/components/public/Brand';
import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import GalleryClient from '@/components/public/GalleryClient';
import { withSeo } from '@/lib/platform/public';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Gallery',
  description:
    'Photographs of ALAMI Villas in Mihiripenna, Galle: private courtyard pool, living sanctuary, teak bedrooms, kitchen, and coastal atmosphere.',
};

export default async function GalleryPage() {
  const { settings, content, gallery } = await getPublicSiteData();

  return (
    <>
      <SiteHeader
        brandName={settings.brand_name}
        ctaLabel={content.hero_cta_label}
        transparentOnTop={false}
      />

      <main className="bg-ivory text-espresso pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-[11px] uppercase tracking-[0.34em] text-champagne font-semibold">
              VISUAL ARCHIVE
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-espresso">
              Gallery
            </h1>
            <p className="text-sm sm:text-base text-espresso/80 leading-relaxed">
              Explore the private courtyard pool, hand-trowelled microcement interiors, teak suites,
              and coastal atmosphere of <BrandName />.
            </p>
          </div>

          <GalleryClient assets={gallery} />
        </div>
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/gallery', baseMetadata);
}
