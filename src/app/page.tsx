import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import HomeClient from '@/components/public/HomeClient';
import { getHubLinks } from '@/lib/links';
import { withSeo, getPublicPlatform } from '@/lib/platform/public';
import { NearbyAttractions, VillaFacilities } from '@/components/public/NearbyAndFacilities';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicSiteData();
  return withSeo('/', {
    title: content.seo_title,
    description: content.seo_description,
  });
}

export default async function HomePage() {
  const { settings, content, amenities, experiences, gallery } = await getPublicSiteData();
  const platform = await getPublicPlatform();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: settings.brand_name,
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app'}/images/brand/alami-logo-v2.webp`,
    image: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app'}/images/villa/terrace-pool-view.webp`,
    description: platform.brand.description || content.seo_description,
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
    sameAs: [
      settings.instagram_url,
      settings.google_maps_url,
      platform.social.facebook,
      platform.social.tiktok,
      platform.social.airbnb,
      platform.social.bookingcom,
      platform.social.agoda,
      platform.social.google_business,
    ].filter(Boolean),
    amenityFeature: amenities.filter((a) => a.is_verified).map((a) => ({ '@type': 'LocationFeatureSpecification', name: a.title, value: true })),
    petsAllowed: false,
  };

  return (
    <>
      {platform.structuredData && <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />}
      <HomeClient
        settings={settings}
        content={content}
        amenities={amenities}
        experiences={experiences}
        gallery={gallery}
        hubLinks={getHubLinks(settings, platform.social)}
        extraSections={<><VillaFacilities /><NearbyAttractions /></>}
      />
    </>
  );
}
