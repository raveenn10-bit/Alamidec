import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import { getHubLinks } from '@/lib/links';
import LinkHub from '@/components/public/LinkHub';
import { withSeo, getPublicPlatform } from '@/lib/platform/public';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Links',
  description: 'ALAMI Villas, Mihiripenna — website, reservations and contact.',
  alternates: { canonical: '/links' },
};

export default async function LinksPage() {
  const { settings } = await getPublicSiteData();
  const { social } = await getPublicPlatform();
  const links = getHubLinks(settings, social).map((l) => (l.visit ? { ...l, href: '/?site' } : l));
  return (
    <main className="flex min-h-[100svh] justify-center bg-[#F1E8DE] px-6 pb-12 pt-[12vh]">
      <LinkHub links={links} />
    </main>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/links', baseMetadata);
}
