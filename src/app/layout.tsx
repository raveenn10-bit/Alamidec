import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Link from 'next/link';
import PublicOnly from '@/components/platform/PublicOnly';
import ConsentAnalytics from '@/components/platform/ConsentAnalytics';
import ChatWidget from '@/components/platform/ChatWidget';
import WhatsAppButton from '@/components/platform/WhatsAppButton';
import { BrandProvider } from '@/components/public/BrandLogo';
import { getPublicSiteData } from '@/lib/db/store';
import { getPublicPlatform } from '@/lib/platform/public';

const cormorant = localFont({
  src: [
    { path: './fonts/playfair-display-latin-wght-normal.woff2', weight: '400 900', style: 'normal' },
    { path: './fonts/playfair-display-latin-wght-italic.woff2', weight: '400 900', style: 'italic' },
  ],
  variable: '--font-cormorant',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});

const manrope = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-manrope',
  display: 'swap',
});

const sign = localFont({
  src: './fonts/alami-sign.woff2',
  weight: '400',
  variable: '--font-sign',
  display: 'swap',
  adjustFontFallback: false,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app';

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'ALAMI Villas | Private Luxury Honeymoon Villa in Mihiripenna, Galle',
    template: '%s | ALAMI Villas',
  },
  description:
    'An intimate two-bedroom private pool honeymoon villa on Sri Lanka’s southern coast in Mihiripenna, Galle. Where Love Meets Paradise.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'ALAMI Villas',
    title: 'ALAMI Villas — Where Love Meets Paradise.',
    description:
      'An intimate tropical escape on Sri Lanka’s southern coast. Two private bedrooms, two bathrooms, private courtyard pool, up to 4 guests.',
    images: [
      {
        url: '/images/villa/terrace-pool-view.webp',
        width: 2080,
        height: 1560,
        alt: 'ALAMI Villas private pool pavilion in Mihiripenna, Galle, Sri Lanka',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ALAMI Villas | Private Luxury Honeymoon Villa in Galle, Sri Lanka',
    description: 'An intimate tropical escape on Sri Lanka’s southern coast.',
    images: ['/images/villa/terrace-pool-view.webp'],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  try {
    const p = await getPublicPlatform();
    return {
      ...baseMetadata,
      ...(p.analytics.search_console_verification ? { verification: { google: p.analytics.search_console_verification } } : {}),
      ...(p.brand.favicon_url ? { icons: { icon: p.brand.favicon_url } } : {}),
    };
  } catch {
    return baseMetadata;
  }
}

/** "#201D19" → "32 29 25"; anything else falls back, so no other text can reach the stylesheet. */
function rgb(hex: string, fallback: string): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  return m ? m.slice(1).map((x) => parseInt(x, 16)).join(' ') : fallback;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const platform = await getPublicPlatform();
  const { settings: siteSettings } = await getPublicSiteData();
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable} ${sign.variable}`}>
      <body className="min-h-screen bg-ivory text-espresso antialiased">
        <style dangerouslySetInnerHTML={{ __html: `:root{--c-espresso:${rgb(platform.brand.color_primary, '32 29 25')};--c-champagne:${rgb(platform.brand.color_accent, '185 154 101')}}` }} />
        <BrandProvider logo={platform.brand.logo_url} copyright={platform.brand.copyright}>
          {children}
        </BrandProvider>
        <PublicOnly>
        {(platform.legalLinks.length > 0 || platform.social.facebook || platform.social.tiktok) && (
          <nav aria-label="Legal and social" className="bg-espresso text-sand/70 text-[11px] uppercase tracking-[0.18em] border-t border-ivory/10 print:hidden">
            <div className="mx-auto max-w-7xl px-5 sm:px-8 py-4 flex flex-wrap gap-x-5 gap-y-2">
              {platform.legalLinks.map((l) => (
                <Link key={l.slug} href={`/legal/${l.slug}`} className="hover:text-ivory">{l.title}</Link>
              ))}
              {platform.social.facebook && <a href={platform.social.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-ivory">Facebook</a>}
              {platform.social.tiktok && <a href={platform.social.tiktok} target="_blank" rel="noopener noreferrer" className="hover:text-ivory">TikTok</a>}
            </div>
          </nav>
        )}
        <ConsentAnalytics
          ga4={platform.analytics.ga4_id}
          gtm={platform.analytics.gtm_id}
          pixel={platform.analytics.meta_pixel_id}
          cfToken={platform.analytics.cf_beacon_token}
        />
        <WhatsAppButton number={platform.social.whatsapp || siteSettings.whatsapp_number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ''} />
        {platform.chat.enabled && <ChatWidget name={platform.chat.name} planner={platform.chat.planner} />}
        </PublicOnly>
      </body>
    </html>
  );
}
