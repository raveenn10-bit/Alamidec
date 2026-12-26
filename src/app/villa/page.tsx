import { time12 } from '@/lib/dates';
import { BrandName, withBrand } from '@/components/public/Brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Bath, BedDouble, Check, Clock, Users } from 'lucide-react';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import { withSeo } from '@/lib/platform/public';
import { NearbyAttractions, VillaFacilities } from '@/components/public/NearbyAndFacilities';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'The Villa',
  description:
    'Explore ALAMI Villas in Mihiripenna, Galle: two private bedrooms, two bathrooms, secluded courtyard pool, living sanctuary, and full kitchen for up to 4 guests.',
};

export default async function VillaPage() {
  const { settings, content, amenities } = await getPublicSiteData();

  return (
    <>
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} />

      <main className="bg-ivory text-espresso">
        {/* Editorial Page Header */}
        <section className="relative h-[58vh] min-h-[420px] flex items-end bg-espresso text-ivory overflow-hidden">
          <img
            src="/images/villa/pool-pavilion.webp"
            alt="ALAMI Villas private swimming pool and covered lounge pavilion"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/40 to-espresso/60" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 pb-14">
            <p className="text-[11px] uppercase tracking-[0.34em] text-champagne mb-3">
              THE PRIVATE SANCTUARY
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-ivory">
              The Villa
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-sand/90">
              {withBrand(content.villa_overview)}
            </p>
          </div>
        </section>

        {/* Key Specifications */}
        <section className="border-b border-sand/70 bg-ivory-dark/50">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <BedDouble className="h-5 w-5 text-champagne shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-espresso/65">Bedrooms</p>
                <p className="font-editorial text-2xl text-espresso">{settings.bedrooms} Suites</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Bath className="h-5 w-5 text-champagne shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-espresso/65">Bathrooms</p>
                <p className="font-editorial text-2xl text-espresso">{settings.bathrooms} Private</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-champagne shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-espresso/65">Capacity</p>
                <p className="font-editorial text-2xl text-espresso">
                  Up to {settings.max_guests} Guests
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-champagne shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-espresso/65">Check-in / Out</p>
                <p className="font-editorial text-2xl text-espresso">{time12(settings.checkin_time)} / {time12(settings.checkout_time)}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Bedrooms & Bathrooms */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 editorial-mask aspect-[4/3] shadow-md">
                <img
                  src="/images/villa/bedroom-suite.webp"
                  alt="ALAMI Villas bedroom suite with teak platform bed and woven rattan lamps"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 space-y-5 lg:pl-6">
                <p className="text-[11px] uppercase tracking-[0.3em] text-champagne font-semibold">
                  01 / SLEEPING QUARTERS
                </p>
                <h2 className="font-editorial text-4xl text-espresso">
                  Two Private Suites, Tactile &amp; Serene
                </h2>
                <div className="space-y-4 text-sm sm:text-base leading-relaxed text-espresso/80">
                  <p>
                    <strong className="text-espresso">Bedroom One:</strong> {withBrand(content.bedroom_one_desc)}
                  </p>
                  <p>
                    <strong className="text-espresso">Bedroom Two:</strong> {withBrand(content.bedroom_two_desc)}
                  </p>
                  <p>
                    <strong className="text-espresso">Bathrooms:</strong> {withBrand(content.bathroom_desc)}
                  </p>
                </div>
              </div>
            </div>

            {/* Living, Dining & Kitchen */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5 lg:pr-6 order-2 lg:order-1">
                <p className="text-[11px] uppercase tracking-[0.3em] text-champagne font-semibold">
                  02 / LIVING &amp; KITCHEN
                </p>
                <h2 className="font-editorial text-4xl text-espresso">
                  Open-Plan Living, Dining &amp; Full Kitchen
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-espresso/80">
                  Beneath a vaulted white timber ceiling, the living sanctuary centers on a built-in
                  daybed sofa framed by three softly lit arched niches and a solid teak dining
                  table opening directly to the tropical garden. A private enclosed kitchen offers
                  a gas stove and oven, refrigerator, double sink, kettle, and tableware.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="editorial-mask aspect-[4/3]">
                    <img
                      src="/images/villa/dining-courtyard.webp"
                      alt="Teak dining table opening to tropical courtyard"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="editorial-mask aspect-[4/3]">
                    <img
                      src="/images/villa/kitchen.webp"
                      alt="ALAMI Villas full private kitchen"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6 editorial-mask aspect-[4/3] shadow-md order-1 lg:order-2">
                <img
                  src="/images/villa/living-dining-wide.webp"
                  alt="ALAMI Villas open-plan living and dining pavilion"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Verified Facilities & Amenities */}
        <section className="py-20 bg-olive text-ivory">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <p className="text-[11px] uppercase tracking-[0.3em] text-champagne">
                VERIFIED FACILITIES
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-normal">
                Amenities &amp; Spaces
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {amenities.map((am) => (
                <div
                  key={am.id}
                  className="border border-ivory/15 bg-espresso/25 p-6 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-champagne">
                      {am.category}
                    </span>
                    <Check className="h-4 w-4 text-champagne" />
                  </div>
                  <h3 className="font-editorial text-2xl text-ivory">{am.title}</h3>
                  <p className="text-sm text-sand/85 leading-relaxed">{withBrand(am.description)}</p>
                </div>
              ))}
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-ivory/15 pt-10">
              <div>
                <p className="font-editorial text-3xl text-ivory">
                  Ready to reserve <BrandName />?
                </p>
                <p className="text-sm text-sand/80 mt-1">
                  Exclusive private-use booking for up to {settings.max_guests} guests.
                </p>
              </div>
              <Link
                href="/book"
                className="inline-flex items-center gap-3 bg-champagne px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-espresso transition hover:bg-ivory"
              >
                {content.hero_cta_label}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
        <VillaFacilities />
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/villa', baseMetadata);
}
