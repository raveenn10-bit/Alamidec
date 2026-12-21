import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import ContactClient from '@/components/public/ContactClient';
import { withSeo } from '@/lib/platform/public';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Contact & FAQ',
  description:
    'Contact ALAMI Villas in Mihiripenna, Galle, read frequently asked questions, and review booking and cancellation policies.',
};

export default async function ContactPage() {
  const { settings, content } = await getPublicSiteData();

  return (
    <>
      <SiteHeader
        brandName={settings.brand_name}
        ctaLabel={content.hero_cta_label}
        transparentOnTop={false}
      />

      <main className="bg-ivory text-espresso pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="text-[11px] uppercase tracking-[0.34em] text-champagne font-semibold">
              CONCIERGE &amp; INFORMATION
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-espresso">
              Contact &amp; FAQ
            </h1>
          </div>

          <ContactClient settings={settings} content={content} />
        </div>
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/contact', baseMetadata);
}
