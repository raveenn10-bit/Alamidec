import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublicSiteData } from '@/lib/db/store';
import Photo from '@/components/public/Photo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Links',
  description: 'ALAMI Villas, Mihiripenna — website, reservations and contact.',
  alternates: { canonical: '/links' },
};

/**
 * Instagram link-in-bio page. Buttons whose URL is not configured are hidden,
 * so nothing ever points to an unverified listing.
 *  - Airbnb:      NEXT_PUBLIC_AIRBNB_URL
 *  - Booking.com: NEXT_PUBLIC_BOOKING_COM_URL
 *  - WhatsApp:    admin Settings → WhatsApp number (or NEXT_PUBLIC_WHATSAPP_NUMBER)
 */
export default async function LinksPage() {
  const { settings } = await getPublicSiteData();
  const wa = (settings.whatsapp_number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');

  const links: { label: string; href: string; external?: boolean; primary?: boolean }[] = [
    { label: 'Visit website', href: '/', primary: true },
    { label: 'Reserve direct', href: '/book' },
    process.env.NEXT_PUBLIC_AIRBNB_URL ? { label: 'Airbnb', href: process.env.NEXT_PUBLIC_AIRBNB_URL, external: true } : null,
    process.env.NEXT_PUBLIC_BOOKING_COM_URL ? { label: 'Booking.com', href: process.env.NEXT_PUBLIC_BOOKING_COM_URL, external: true } : null,
    wa ? { label: 'WhatsApp', href: `https://wa.me/${wa}`, external: true } : null,
    { label: 'Location', href: settings.google_maps_url, external: true },
  ].filter(Boolean) as { label: string; href: string; external?: boolean; primary?: boolean }[];

  return (
    <main className="relative flex min-h-[100svh] flex-col items-center overflow-hidden bg-[#F1E8DE] px-6 pb-12 pt-14 text-espresso">
      <div className="links-in flex w-full max-w-sm flex-col items-center">
        <div className="arch relative h-40 w-32 shadow-lg">
          <Photo src="/images/villa/pool-pavilion.webp" alt="ALAMI Villas pool pavilion" sizes="128px" priority />
        </div>
        <h1 className="mt-7 font-editorial text-5xl font-medium tracking-[0.22em] pl-[0.22em]">ALAMI</h1>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.42em] pl-[0.42em] text-espresso/70">Mihiripenna</p>

        <nav aria-label="ALAMI links" className="mt-10 flex w-full flex-col gap-4">
          {links.map((l, i) => {
            const cls = `links-btn block w-full rounded-full py-4 text-center text-[15px] tracking-wide transition-all duration-300 active:scale-[0.98] ${
              l.primary ? 'bg-espresso text-ivory hover:bg-olive' : 'bg-[#E3D6C5] text-espresso hover:bg-sand'
            }`;
            const style = { animationDelay: `${150 + i * 70}ms` };
            return l.external ? (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
                {l.label}
              </a>
            ) : (
              <Link key={l.label} href={l.href} className={cls} style={style}>
                {l.label}
              </Link>
            );
          })}
        </nav>

        <p className="mt-12 text-center text-[11px] leading-relaxed text-espresso/55">
          Dahmruwan Mawatha, Mihiripenna, Galle, Sri Lanka
        </p>
      </div>
    </main>
  );
}
