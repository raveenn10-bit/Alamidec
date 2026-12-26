import { withBrand } from '@/components/public/Brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { getPublicSiteData } from '@/lib/db/store';
import SiteHeader from '@/components/public/SiteHeader';
import SiteFooter from '@/components/public/SiteFooter';
import { getPublicExtras, withSeo } from '@/lib/platform/public';

// Pre-rendered and refreshed every 5 minutes (admin saves refresh it instantly)
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: 'Honeymoon & Experiences',
  description:
    'Romantic escapes, unhurried mornings, and southern Sri Lanka coastal living at ALAMI Villas in Mihiripenna, Galle.',
};

export default async function ExperiencesPage() {
  const { settings, content, experiences } = await getPublicSiteData();
  const extras = await getPublicExtras();

  return (
    <>
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} />

      <main className="bg-ivory text-espresso">
        <section className="relative h-[56vh] min-h-[400px] flex items-end bg-espresso text-ivory overflow-hidden">
          <img
            src="/images/editorial/couple-poolside.webp"
            alt="Couple relaxing beside the private courtyard pool at ALAMI Villas"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/35 to-espresso/60" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 pb-14">
            <p className="text-[11px] uppercase tracking-[0.34em] text-champagne mb-3">
              ROMANTIC ESCAPE · SLOW LIVING
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl font-normal text-ivory">
              Honeymoon &amp; Experiences
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-sand/90">
              {withBrand(content.honeymoon_intro)}
            </p>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-20">
            {experiences.map((exp, idx) => (
              <article
                key={exp.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
              >
                <div
                  className={`lg:col-span-6 editorial-mask aspect-[4/3] shadow-md ${
                    idx % 2 === 1 ? 'lg:order-2' : ''
                  }`}
                >
                  <img
                    src={exp.image_url}
                    alt={exp.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div
                  className={`lg:col-span-6 space-y-4 ${
                    idx % 2 === 1 ? 'lg:order-1 lg:pr-8' : 'lg:pl-8'
                  }`}
                >
                  <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-champagne font-semibold">
                    <Sparkles className="h-3.5 w-3.5" />
                    {exp.subtitle}
                  </p>
                  <h2 className="font-editorial text-4xl text-espresso">{exp.title}</h2>
                  <p className="text-base leading-relaxed text-espresso/80">{withBrand(exp.description)}</p>
                  <div className="pt-2">
                    <Link
                      href="/contact?topic=honeymoon"
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-olive border-b border-champagne pb-1 hover:text-champagne transition"
                    >
                      Inquire About Arrangements
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {extras.length > 0 && (
          <section className="border-t border-sand/70 py-20 sm:py-24">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <h2 className="font-editorial text-4xl text-espresso sm:text-5xl">Extras for your stay</h2>
              <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {extras.map((u) => (
                  <article key={u.id} className="space-y-3">
                    {/^(\/|https:\/\/)/.test(u.image_url) && <img src={u.image_url} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-[22px] object-cover" />}
                    <h3 className="font-editorial text-2xl text-espresso">{u.title}</h3>
                    {u.description && <p className="text-sm leading-relaxed text-espresso/80">{withBrand(u.description)}</p>}
                    <p className="text-sm font-semibold text-espresso">{u.price ? `${u.currency} ${u.price.toLocaleString('en-US')}` : 'Price on request'}</p>
                    <p className="text-xs leading-relaxed text-espresso/65">
                      {[u.availability, `up to ${u.max_capacity} guests`, u.advance_notice_hours ? `book ${u.advance_notice_hours} hours ahead` : ''].filter(Boolean).join(' · ')}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="py-16 bg-sand/35 border-t border-sand/70 text-center">
          <div className="mx-auto max-w-2xl px-5 sm:px-8 space-y-5">
            <h2 className="font-editorial text-3xl sm:text-5xl text-espresso">
              Planning a honeymoon or special celebration?
            </h2>
            <p className="text-sm sm:text-base text-espresso/80">
              Let us know your dates and preferences when booking, and our team will confirm
              available arrangements directly with you.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link
                href="/book"
                className="bg-espresso text-ivory px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] transition hover:bg-olive"
              >
                {content.hero_cta_label}
              </Link>
              <Link
                href="/contact"
                className="border border-olive/40 px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-olive transition hover:border-espresso"
              >
                Send an Inquiry
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} content={content} />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return withSeo('/experiences', baseMetadata);
}
