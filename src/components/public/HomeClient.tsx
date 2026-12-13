'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import type { Amenity, Experience, GalleryAsset, PropertySettings, WebsiteContent } from '@/lib/types';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import MotionStage, { Lines, SplitText } from './MotionStage';
import FloatingSearchBar from './FloatingSearchBar';
import InstagramIcon from './InstagramIcon';
import Photo from './Photo';
import LinkGate from './LinkGate';
import type { HubLink } from '@/lib/links';
import dynamic from 'next/dynamic';

const VillaTour = dynamic(() => import('./villa3d/VillaTour'), {
  ssr: false,
  loading: () => <div className="h-[100svh] bg-[#efe7da]" />,
});

interface HomeClientProps {
  settings: PropertySettings;
  content: WebsiteContent;
  amenities: Amenity[];
  experiences: Experience[];
  gallery: GalleryAsset[];
  hubLinks: HubLink[];
}

const IVORY = '#F5EFE5';
const IVORY_DARK = '#EAE1D3';
const OLIVE = '#253B30';
const ESPRESSO = '#201D19';

/** Soft dome-shaped section boundary. */
function Curve({ fill, flip = false, className = '' }: { fill: string; flip?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`curve-top ${flip ? 'rotate-180 top-auto -bottom-px' : ''} ${className}`}
    >
      <path d="M0,120 C320,10 1120,10 1440,120 L1440,0 L0,0 Z" fill={fill} />
    </svg>
  );
}

function Chapter({ n, label, light = false }: { n: string; label: string; light?: boolean }) {
  return (
    <p className={`eyebrow flex items-center gap-4 ${light ? 'text-champagne' : 'text-olive'}`} data-reveal>
      <span className="font-editorial text-base italic tracking-normal normal-case">{n}</span>
      <span className={`h-px w-10 ${light ? 'bg-champagne/60' : 'bg-olive/40'}`} />
      {label}
    </p>
  );
}

function splitHeadline(text: string): string[] {
  // Break a headline into 2–3 balanced editorial lines
  const byComma = text.split(/(?<=,)\s+/);
  if (byComma.length > 1) return byComma;
  const words = text.split(' ');
  if (words.length <= 3) return [text];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export default function HomeClient({ settings, content, amenities, experiences, gallery, hubLinks }: HomeClientProps) {
  const [lightbox, setLightbox] = useState<number | null>(null);

  const brand = settings.brand_name.replace(/\s*Villas$/i, '') || 'ALAMI';
  const factual = gallery.filter((g) => g.is_factual_property_photo);
  const galleryItems = [...factual, ...gallery.filter((g) => !g.is_factual_property_photo)].slice(0, 10);
  const verifiedAmenities = amenities.filter((a) => a.is_verified).slice(0, 6);

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const step = useCallback(
    (dir: number) => setLightbox((i) => (i === null ? i : (i + dir + galleryItems.length) % galleryItems.length)),
    [galleryItems.length]
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightbox, closeLightbox, step]);

  const facts = [
    { k: 'Bedrooms', v: String(settings.bedrooms) },
    { k: 'Bathrooms', v: String(settings.bathrooms) },
    { k: 'Guests', v: `Up to ${settings.max_guests}` },
    { k: 'Check-in', v: settings.checkin_time },
    { k: 'Check-out', v: settings.checkout_time },
  ];

  return (
    <>
      <LinkGate links={hubLinks} />
      <SiteHeader brandName={settings.brand_name} ctaLabel={content.hero_cta_label} />

      <MotionStage>
        <main id="main" className="overflow-x-clip">
          {/* ───────────── 01 — ARRIVAL ───────────── */}
          <section
            data-hero
            aria-label="Welcome to ALAMI Villas"
            className="grain relative h-[100svh] min-h-[640px] overflow-hidden bg-espresso text-ivory"
          >
            <div data-hero-media className="absolute inset-0 will-change-transform"><div className="hero-kenburns absolute inset-0">
              {/* Mobile-specific portrait composition */}
              <div className="absolute inset-0 md:hidden">
                <Photo src={content.hero_mobile_image} alt="ALAMI Villas pool and arched daybed" priority sizes="100vw" />
                {content.hero_video_url && (
                  <video
                    className="absolute inset-0 h-full w-full object-cover"
                    src={content.hero_video_url}
                    poster="/images/villa/curtains-poster.webp"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-hidden="true"
                  />
                )}
              </div>
              {/* Desktop cinematic film with photographic poster */}
              <div className="absolute inset-0 hidden md:block">
                <Photo src={content.hero_desktop_image} alt="ALAMI Villas private pool pavilion" priority sizes="100vw" />
              </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-espresso/55 via-espresso/20 to-espresso/90" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_60%,transparent_30%,rgba(32,29,25,0.55)_100%)]" />
            </div>

            <div data-hero-copy className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-24 sm:px-10 md:pb-28">
              <div className="grid items-end gap-10 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <p data-hero-fade className="eyebrow mb-6 text-sand/90">
                    Mihiripenna · Galle · Sri Lanka
                  </p>
                  <h1 data-hero-title className="display-xl text-ivory">
                    <SplitText text={content.hero_headline} />
                  </h1>
                  <p data-hero-fade className="mt-6 max-w-md text-[15px] font-light leading-relaxed text-ivory/85 sm:text-base">
                    {content.hero_supporting}
                  </p>
                  <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-5">
                    <Link
                      href="/book"
                      className="btn-lux group inline-flex items-center gap-3 rounded-full border border-champagne/80 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.26em] text-ivory transition-colors duration-500 hover:text-espresso"
                    >
                      {content.hero_cta_label}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                    </Link>
                    <Link href="/villa" className="text-[11px] uppercase tracking-[0.26em] text-ivory/80 underline-offset-8 hover:text-champagne hover:underline">
                      Explore the villa
                    </Link>
                  </div>
                </div>

                {/* Layered arch frame — real property photograph */}
                <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
                  <div
                    data-hero-arch
                    className="arch relative aspect-[3/4] w-[300px] border border-champagne/40 shadow-2xl xl:w-[340px]"
                    style={{ clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0 0)' }}
                  >
                    <Photo src="/images/villa/teak-entrance.webp" alt="Teak dining table and arched niches inside ALAMI Villas" sizes="340px" />
                  </div>
                </div>
              </div>
            </div>

            {/* Wordmark */}
            <div
              data-hero-mark
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[22%] z-0 overflow-hidden text-center font-editorial text-[26vw] font-light leading-none tracking-[0.06em] text-ivory/[0.09] md:top-[14%] md:text-[19vw]"
            >
              {Array.from(brand.toUpperCase()).map((c, i) => (
                <span key={i} className="char inline-block">
                  {c}
                </span>
              ))}
            </div>

            <div className="absolute bottom-6 left-5 z-10 flex items-center gap-4 sm:left-10 md:bottom-10">
              <span className="scroll-cue" />
              <span className="eyebrow text-ivory/70">Scroll</span>
            </div>
          </section>

          {/* ───────────── 02 — DISCOVER ALAMI ───────────── */}
          <section className="relative bg-ivory pb-24 pt-28 sm:pb-36 sm:pt-40">
            <div className="mx-auto grid max-w-[1400px] gap-16 px-5 sm:px-10 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <Chapter n="02" label={content.about_eyebrow || 'Discover ALAMI'} />
                <h2 className="display-lg mt-8 text-espresso">
                  <Lines lines={splitHeadline(content.about_headline)} />
                </h2>
                <div className="mt-10 grid gap-8 sm:grid-cols-2 sm:gap-12">
                  <p data-reveal className="text-[15px] leading-[1.85] text-espresso/75 first-letter:float-left first-letter:mr-3 first-letter:font-editorial first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-champagne">
                    {content.about_body}
                  </p>
                  <ul data-reveal className="space-y-0 border-t border-espresso/15 text-sm">
                    {facts.map((f) => (
                      <li key={f.k} className="flex items-baseline justify-between border-b border-espresso/15 py-3">
                        <span className="eyebrow text-espresso/50">{f.k}</span>
                        <span className="font-editorial text-2xl text-espresso">{f.v}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="relative lg:col-span-5">
                <div data-arch className="arch relative mx-auto aspect-[4/5.4] w-[86%] sm:w-[70%] lg:w-full" data-zoom>
                  <Photo src="/images/villa/living-niches-lounge.webp" alt="Built-in lounge beneath illuminated arched niches at ALAMI Villas" sizes="(min-width:1024px) 40vw, 80vw" />
                </div>
                <div
                  data-parallax="-30"
                  className="pebble absolute -bottom-10 -left-2 aspect-square w-[42%] border-[6px] border-ivory shadow-xl sm:-left-10"
                >
                  <Photo src="/images/villa/pool-fruit-welcome.webp" alt="Tropical fruit basket overlooking the private pool" sizes="240px" />
                </div>
                <p className="absolute -right-1 top-10 hidden origin-top-right rotate-90 eyebrow text-espresso/40 lg:block">
                  Dahmruwan Mawatha · Mihiripenna
                </p>
              </div>
            </div>
          </section>

          {/* ───────────── 03 — THE PRIVATE VILLA (sticky story) ───────────── */}
          <section className="relative bg-ivory-dark py-28 sm:py-40">
            <Curve fill={IVORY} />
            <div className="mx-auto grid max-w-[1400px] gap-14 px-5 sm:px-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="lg:sticky lg:top-28">
                  <Chapter n="03" label="The Private Villa" />
                  <h2 data-split className="display-lg mt-8 text-espresso">
                    <SplitText text="Two suites," />
                    <br />
                    <em className="text-olive">
                      <SplitText text="one courtyard." />
                    </em>
                  </h2>
                  <p data-reveal className="mt-8 max-w-md text-[15px] leading-[1.85] text-espresso/75">
                    {content.villa_overview}
                  </p>
                  {verifiedAmenities.length > 0 && (
                    <ol data-reveal className="mt-10 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                      {verifiedAmenities.map((a, i) => (
                        <li key={a.id} className="flex gap-4 border-t border-espresso/15 py-4">
                          <span className="font-editorial text-sm italic text-champagne">{String(i + 1).padStart(2, '0')}</span>
                          <span className="text-sm text-espresso/85">{a.title}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  <Link
                    href="/villa"
                    data-reveal
                    className="group mt-10 inline-flex items-center gap-3 border-b border-olive pb-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-olive"
                  >
                    Inside the villa
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>

              <div className="space-y-10 sm:space-y-16 lg:col-span-7">
                <figure>
                  <div data-zoom className="relative aspect-[4/3] overflow-hidden rounded-[28px] sm:rounded-[48px]">
                    <Photo src="/images/villa/pool-pavilion.webp" alt="Private pool and courtyard pavilion" sizes="(min-width:1024px) 55vw, 100vw" />
                  </div>
                  <figcaption className="mt-4 flex justify-between eyebrow text-espresso/50">
                    <span>Private pool &amp; courtyard pavilion</span>
                    <span>I</span>
                  </figcaption>
                </figure>
                <div className="grid grid-cols-2 items-end gap-5 sm:gap-10">
                  <figure>
                    <div data-arch className="arch relative aspect-[3/4.4]">
                      <Photo src="/images/villa/bedroom-suite.webp" alt="Private bedroom suite with arched niche" sizes="(min-width:1024px) 28vw, 50vw" />
                    </div>
                    <figcaption className="mt-4 eyebrow text-espresso/50">Bedroom suite</figcaption>
                  </figure>
                  <figure className="pb-16">
                    <div data-zoom className="relative aspect-square overflow-hidden rounded-full">
                      <Photo src="/images/villa/dining-courtyard.webp" alt="Teak dining table opening onto the garden" sizes="(min-width:1024px) 28vw, 50vw" />
                    </div>
                    <figcaption className="mt-4 eyebrow text-espresso/50">Dining &amp; garden</figcaption>
                  </figure>
                </div>
                <figure>
                  <div data-zoom className="relative aspect-[16/10] overflow-hidden rounded-t-[999px] sm:rounded-t-[320px]">
                    <Photo src="/images/villa/living-dining-wide.webp" alt="Open-plan living and dining space" sizes="(min-width:1024px) 55vw, 100vw" />
                  </div>
                  <figcaption className="mt-4 eyebrow text-espresso/50">Open-plan living</figcaption>
                </figure>
              </div>
            </div>
          </section>

          {/* ───────────── 03b — WALK THE PLAN (3D) ───────────── */}
          <VillaTour />

          {/* ───────────── 04 — A ROMANTIC ESCAPE ───────────── */}
          <section className="relative overflow-hidden bg-olive pb-24 pt-24 text-ivory sm:pb-40 sm:pt-44">
            <Curve fill={IVORY_DARK} />
            <div className="mx-auto max-w-[1400px] px-5 text-center sm:px-10">
              <div className="flex justify-center">
                <Chapter n="04" label="A Romantic Escape" light />
              </div>
              <h2 data-split className="display-xl relative z-10 mt-8 text-ivory">
                <SplitText text="Made for" />{' '}
                <em className="text-champagne">
                  <SplitText text="two." />
                </em>
              </h2>
            </div>
            <div data-clip className="relative mt-10 h-[62vh] min-h-[400px] overflow-hidden sm:-mt-12 sm:h-[88vh]">
              <div data-parallax="16" className="absolute -inset-y-[10%] inset-x-0">
                <Photo src="/images/villa/pool-float.webp" alt="Floating on the private pool beneath the coconut palms" sizes="100vw" className="object-cover object-[50%_88%] sm:object-[50%_78%]" />
              </div>
            </div>
            <div className="mx-auto mt-20 grid max-w-[1200px] items-center gap-14 px-5 sm:px-10 lg:grid-cols-2">
              <p data-reveal className="font-editorial text-[1.9rem] italic leading-[1.3] text-sand sm:text-[2.4rem]">
                {content.honeymoon_intro}
              </p>
              <div className="relative">
                <div data-arch className="arch relative mx-auto aspect-[3/4] w-[78%] sm:w-[62%]">
                  <Photo src="/images/villa/outdoor-rain-shower.webp" alt="Brass rain shower in the tropical garden" sizes="(min-width:1024px) 30vw, 70vw" className="object-cover object-[50%_30%]" />
                </div>
                <div data-parallax="-24" className="pebble absolute -top-8 left-0 hidden aspect-square w-[34%] border-[5px] border-olive shadow-xl sm:block">
                  <Photo src="/images/villa/pool-corner-bar.webp" alt="Pool terrace bar beside the stone wall" sizes="200px" />
                </div>
                <Link
                  href="/contact?type=Honeymoon"
                  className="absolute bottom-6 left-1/2 flex h-28 w-28 -translate-x-1/2 items-center justify-center rounded-full bg-champagne text-center text-[10px] font-semibold uppercase leading-relaxed tracking-[0.22em] text-espresso transition-transform duration-500 hover:scale-105 sm:left-auto sm:right-0 sm:translate-x-0"
                >
                  Plan a<br />honeymoon
                </Link>
              </div>
            </div>
          </section>

          {/* ───────────── 05 — THE ART OF SLOW LIVING ───────────── */}
          <section className="relative bg-ivory py-28 sm:py-40">
            <Curve fill={OLIVE} />
            <div className="mx-auto max-w-[1400px] px-5 sm:px-10">
              <div className="grid items-end gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <Chapter n="05" label="The Art of Slow Living" />
                  <h2 className="display-lg mt-8 text-espresso">
                    <Lines lines={['Unhurried days,', 'golden evenings.']} />
                  </h2>
                </div>
                <p data-reveal className="text-[15px] leading-[1.85] text-espresso/70 lg:col-span-4 lg:col-start-9">
                  Moments shaped around the villa itself — the pool, the courtyard and the southern coast beyond. Arrangements are made on request.
                </p>
              </div>

              <div className="mt-20 space-y-24 sm:space-y-32">
                {experiences.map((exp, i) => {
                  const even = i % 2 === 0;
                  return (
                    <article key={exp.id} className="grid items-center gap-10 lg:grid-cols-12">
                      <div className={`relative lg:col-span-6 ${even ? '' : 'lg:order-2 lg:col-start-7'}`}>
                        <div
                          data-zoom
                          className={`relative overflow-hidden ${
                            i % 3 === 0 ? 'arch aspect-[4/5]' : i % 3 === 1 ? 'aspect-[5/4] rounded-[40px] sm:rounded-[80px]' : 'pebble aspect-square'
                          }`}
                        >
                          <Photo src={exp.image_url} alt={exp.title} sizes="(min-width:1024px) 45vw, 100vw" />
                        </div>
                      </div>
                      <div className={`lg:col-span-5 ${even ? 'lg:col-start-8' : 'lg:order-1 lg:col-start-1'}`}>
                        <p data-reveal className="font-editorial text-7xl italic leading-none text-champagne/70 sm:text-8xl">
                          {String(i + 1).padStart(2, '0')}
                        </p>
                        <p data-reveal className="eyebrow mt-6 text-olive">{exp.subtitle}</p>
                        <h3 data-split className="mt-4 font-editorial text-4xl leading-tight text-espresso sm:text-5xl">
                          <SplitText text={exp.title} />
                        </h3>
                        <p data-reveal className="mt-5 max-w-md text-[15px] leading-[1.85] text-espresso/70">
                          {exp.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ───────────── 06 — GALLERY ───────────── */}
          <section data-track-section className="relative overflow-hidden bg-espresso text-ivory lg:h-screen">
            <Curve fill={IVORY} />
            <div className="flex h-full flex-col justify-center pb-20 pt-32 lg:pb-0 lg:pt-16">
              <div className="mx-auto mb-10 flex w-full max-w-[1400px] items-end justify-between gap-6 px-5 sm:px-10 lg:mb-12">
                <div>
                  <Chapter n="06" label="Gallery" light />
                  <h2 data-split className="mt-6 font-editorial text-5xl leading-none sm:text-7xl">
                    <SplitText text="Light & texture" />
                  </h2>
                </div>
                <Link href="/gallery" className="hidden shrink-0 items-center gap-2 border-b border-champagne pb-1 text-[11px] uppercase tracking-[0.26em] text-champagne sm:inline-flex">
                  Full gallery <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="no-scrollbar snap-x snap-mandatory overflow-x-auto lg:overflow-visible">
                <ul data-track className="flex w-max items-center gap-5 px-5 sm:gap-8 sm:px-10 lg:pr-[20vw]">
                  {galleryItems.map((g, i) => (
                    <li key={g.id} className="snap-center">
                      <button
                        type="button"
                        onClick={() => setLightbox(i)}
                        className="group block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
                        aria-label={`Open photo: ${g.title}`}
                      >
                        <div
                          className={`relative overflow-hidden ${
                            i % 4 === 0
                              ? 'arch h-[56vh] w-[72vw] sm:w-[40vh] lg:h-[58vh]'
                              : i % 4 === 1
                              ? 'h-[42vh] w-[84vw] rounded-[32px] sm:w-[62vh] lg:h-[44vh]'
                              : i % 4 === 2
                              ? 'arch-full h-[50vh] w-[72vw] sm:w-[36vh] lg:h-[52vh]'
                              : 'h-[46vh] w-[80vw] rounded-[32px] sm:w-[52vh] lg:h-[48vh]'
                          }`}
                        >
                          <div className="absolute inset-0 transition-transform duration-[1.4s] ease-luxury group-hover:scale-105">
                            <Photo src={g.image_url} alt={g.alt_text || g.title} sizes="(min-width:1024px) 40vw, 85vw" />
                          </div>
                        </div>
                        <p className="mt-4 flex gap-3 text-xs text-sand/80">
                          <span className="font-editorial italic text-champagne">{String(i + 1).padStart(2, '0')}</span>
                          {g.title}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/gallery" className="mx-5 mt-8 inline-flex items-center gap-2 self-start border-b border-champagne pb-1 text-[11px] uppercase tracking-[0.26em] text-champagne sm:hidden">
                Full gallery <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* ───────────── 07 — DISCOVER MIHIRIPENNA ───────────── */}
          <section className="relative bg-ivory pb-28 pt-32 sm:pb-40 sm:pt-44">
            <Curve fill={ESPRESSO} />
            <div className="mx-auto max-w-[1400px] px-5 sm:px-10">
              <div className="grid gap-12 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <Chapter n="07" label="Discover Mihiripenna" />
                  <h2 className="display-lg mt-8 text-espresso">
                    <Lines lines={['On the edge', 'of the south coast.']} />
                  </h2>
                </div>
                <div className="space-y-6 lg:col-span-5 lg:col-start-8 lg:pt-24">
                  <p data-reveal className="text-[15px] leading-[1.85] text-espresso/75">{content.location_intro}</p>
                  <p data-reveal className="flex items-start gap-3 text-sm text-espresso/80">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    {settings.address}
                  </p>
                  <div data-reveal className="flex flex-wrap gap-4 pt-2">
                    <a
                      href={settings.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-lux inline-flex items-center gap-2 rounded-full border border-olive px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-olive transition-colors duration-500 hover:text-espresso"
                    >
                      Open in Google Maps <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <Link href="/location" className="inline-flex items-center gap-2 px-2 py-3 text-[11px] uppercase tracking-[0.24em] text-espresso/70 hover:text-olive">
                      The area <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
              <div data-clip className="relative mt-16 aspect-[4/5] overflow-hidden rounded-t-[999px] sm:aspect-[21/9] sm:rounded-t-[50vw]">
                <div data-parallax="14" className="absolute -inset-y-[10%] inset-x-0">
                  <Photo src="/images/villa/entrance-signage.webp" alt="ALAMI Villas entrance and sign in Mihiripenna" sizes="100vw" className="object-cover object-[50%_40%]" />
                </div>
              </div>
              <p className="mt-4 text-right text-[11px] text-espresso/45">The ALAMI Villas entrance, Dahmruwan Mawatha</p>
            </div>
          </section>

          {/* ───────────── 08 — RESERVE YOUR ESCAPE ───────────── */}
          <section id="reserve" className="grain relative overflow-hidden bg-olive py-28 text-ivory sm:py-40">
            <Curve fill={IVORY} />
            <div className="absolute inset-0 opacity-25">
              <Photo src="/images/villa/pool-pavilion.webp" alt="" sizes="100vw" />
              <div className="absolute inset-0 bg-olive/70" />
            </div>
            <div className="relative mx-auto max-w-[1100px] px-5 text-center sm:px-10">
              <div className="flex justify-center">
                <Chapter n="08" label="Reservations" light />
              </div>
              <h2 data-split className="display-lg mt-8">
                <SplitText text="Reserve your" />{' '}
                <em className="text-champagne">
                  <SplitText text="escape." />
                </em>
              </h2>
              <p data-reveal className="mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-ivory/80">
                Choose your dates to check live availability. The villa is reserved exclusively for one party of up to {settings.max_guests} guests.
              </p>
              <div data-reveal className="mt-12">
                <FloatingSearchBar maxGuests={settings.max_guests} />
              </div>
              <div data-reveal className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-3 eyebrow text-sand/80">
                <span>Check-in {settings.checkin_time}</span>
                <span>Check-out {settings.checkout_time}</span>
                <span>{settings.bedrooms} bedrooms · {settings.bathrooms} bathrooms</span>
              </div>
            </div>
          </section>

          {/* ───────────── 09 — FAREWELL ───────────── */}
          <section className="relative overflow-hidden bg-espresso pt-28 text-ivory sm:pt-36">
            <Curve fill={OLIVE} />
            <div className="mx-auto max-w-[1400px] px-5 text-center sm:px-10">
              <p data-reveal className="eyebrow text-champagne">Until we meet</p>
              <p data-spacing aria-hidden="true" className="mt-6 font-editorial text-[22vw] font-light leading-none text-ivory/90 sm:text-[17vw]">
                {brand.toUpperCase()}
              </p>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                data-reveal
                className="mt-6 inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.26em] text-sand hover:text-champagne"
              >
                <InstagramIcon className="h-4 w-4" />
                @alamivillasmihiripenna
              </a>
            </div>
          </section>
        </main>
      </MotionStage>

      <SiteFooter settings={settings} content={content} />

      {/* Lightbox */}
      {lightbox !== null && galleryItems[lightbox] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={galleryItems[lightbox].title}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/95 p-4 backdrop-blur"
          onClick={closeLightbox}
        >
          <div className="relative h-[78vh] w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <Photo src={galleryItems[lightbox].image_url} alt={galleryItems[lightbox].alt_text || galleryItems[lightbox].title} sizes="100vw" className="object-contain" />
          </div>
          <p className="absolute bottom-6 left-0 right-0 text-center text-sm text-sand">{galleryItems[lightbox].title}</p>
          <button type="button" onClick={closeLightbox} aria-label="Close" className="absolute right-4 top-4 rounded-full border border-ivory/30 p-3 text-ivory hover:text-champagne">
            <X className="h-5 w-5" />
          </button>
          <button type="button" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-ivory/30 p-3 text-ivory hover:text-champagne">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-ivory/30 p-3 text-ivory hover:text-champagne">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  );
}
