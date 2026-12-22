import { BrandName, withBrand } from '@/components/public/Brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Compass, ExternalLink, MapPin } from 'lucide-react';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import { withSeo } from '@/lib/platform/public';
import { NearbyAttractions, VillaFacilities } from '@/components/public/NearbyAndFacilities';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Location',
  description:
    'ALAMI Villas on Dahmruwan Mawatha, Mihiripenna, Galle, Sri Lanka. View Google Maps directions and Southern Sri Lanka coastal setting.',
};

export default async function LocationPage() {
  const { settings, content } = await getPublicSiteData();

  return (
    <>
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} />

      <main className="bg-ivory text-espresso">
        <section className="relative h-[54vh] min-h-[380px] flex items-end bg-espresso text-ivory overflow-hidden">
          <img
            src="/images/villa/entrance-signage.webp"
            alt="Mihiripenna Beach golden hour coastline in Galle, Sri Lanka"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/35 to-espresso/60" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 pb-14">
            <p className="text-[11px] uppercase tracking-[0.34em] text-champagne mb-3">
              SOUTHERN COAST · SRI LANKA
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-ivory">
              Mihiripenna, Galle
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-sand/90">
              {withBrand(content.location_intro)}
            </p>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-[11px] uppercase tracking-[0.3em] text-champagne font-semibold">
                EXACT ADDRESS
              </p>
              <h2 className="font-editorial text-4xl text-espresso">Finding <BrandName /></h2>
              <div className="border-l-2 border-champagne pl-5 space-y-2">
                <p className="font-semibold text-espresso flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-champagne shrink-0 mt-1" />
                  <span>{settings.address}</span>
                </p>
                <p className="text-xs uppercase tracking-[0.2em] text-espresso/65">
                  Timezone: {settings.timezone}
                </p>
              </div>

              <div className="space-y-4 pt-2 text-sm leading-relaxed text-espresso/80">
                <p>
                  Mihiripenna sits along Sri Lanka’s celebrated southern coastline near Galle,
                  known for its calm reef-sheltered shoreline, swaying coconut palms, and relaxed
                  coastal rhythm.
                </p>
                <p>
                  From <BrandName />, guests enjoy effortless access to southern coastal beaches,
                  Galle’s historic district, and tranquil oceanfront dining—returning each evening to
                  complete private-courtyard stillness.
                </p>
              </div>

              <div className="flex flex-wrap gap-4 pt-4">
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-olive text-ivory px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] transition hover:bg-espresso"
                >
                  <Compass className="h-4 w-4" />
                  Get Directions
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 border border-olive/40 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-olive transition hover:border-espresso"
                >
                  Reserve Your Stay
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="border border-sand bg-sand/20 overflow-hidden shadow-lg">
                <iframe
                  title="ALAMI Villas Mihiripenna Galle Map"
                  src="https://maps.google.com/maps?q=Mihiripenna,Galle,Sri+Lanka&t=&z=14&ie=UTF8&iwloc=&output=embed"
                  className="w-full h-[440px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <p className="mt-3 text-xs text-espresso/65">
                Use the <strong className="text-espresso">Get Directions</strong> button above for
                the exact pinned Google Maps location on Dahmruwan Mawatha.
              </p>
            </div>
          </div>
        </section>
        <NearbyAttractions />
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/location', baseMetadata);
}
