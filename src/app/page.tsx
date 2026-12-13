import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import HomeClient from '@/components/public/HomeClient';
import { getHubLinks } from '@/lib/links';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicSiteData();
  return {
    title: content.seo_title,
    description: content.seo_description,
  };
}

export default async function HomePage() {
  const { settings, content, amenities, experiences, gallery } = await getPublicSiteData();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: settings.brand_name,
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app'}/images/brand/alami-logo.webp`,
    image: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app'}/images/villa/terrace-pool-view.webp`,
    description: content.seo_description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Dahmruwan Mawatha, Mihiripenna',
      addressLocality: 'Galle',
      addressCountry: 'LK',
    },
    checkinTime: settings.checkin_time,
    checkoutTime: settings.checkout_time,
    numberOfRooms: settings.bedrooms,
    maximumAttendeeCapacity: settings.max_guests,
    sameAs: [settings.instagram_url, settings.google_maps_url],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient
        settings={settings}
        content={content}
        amenities={amenities}
        experiences={experiences}
        gallery={gallery}
        hubLinks={getHubLinks(settings)}
      />
    </>
  );
}
