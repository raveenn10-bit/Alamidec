import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import VillaTourClient from './VillaTourClient';
import { withSeo } from '@/lib/platform/public';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Villa Plan in 3D',
  description: 'Explore the ALAMI Villas layout in 3D — two bedrooms, two bathrooms, living and dining, kitchen, pool terrace and private parking.',
  alternates: { canonical: '/villa/plan' },
};

export default async function VillaPlanPage() {
  const { settings, content } = await getPublicSiteData();
  return (
    <>
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} transparentOnTop={false} />
      <main className="pt-[72px]">
        <VillaTourClient />
      </main>
      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/villa/plan', baseMetadata);
}
