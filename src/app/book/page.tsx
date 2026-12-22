import { BrandName } from '@/components/public/Brand';
import type { Metadata } from 'next';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import BookingClient from '@/components/public/BookingClient';
import { withSeo } from '@/lib/platform/public';

export const dynamic = 'force-dynamic';

const baseMetadata: Metadata = {
  title: 'Reserve Your Escape',
  description:
    'Check live availability and request a private stay at ALAMI Villas in Mihiripenna, Galle, Sri Lanka.',
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ checkin?: string; checkout?: string; guests?: string }>;
}) {
  const [siteData, params] = await Promise.all([getPublicSiteData(), searchParams]);
  const { settings, content } = siteData;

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
              PRIVATE VILLA RESERVATIONS
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-espresso">
              Reserve Your Escape
            </h1>
            <p className="text-sm sm:text-base text-espresso/80 leading-relaxed">
              Select your check-in and check-out dates below. <BrandName /> is booked exclusively for
              one party at a time (up to {settings.max_guests} guests).
            </p>
          </div>

          <BookingClient
            settings={settings}
            content={content}
            initialCheckin={params.checkin}
            initialCheckout={params.checkout}
            initialGuests={params.guests ? Number(params.guests) : undefined}
          />
        </div>
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/book', baseMetadata);
}
