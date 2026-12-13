import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const cormorant = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-300-italic.woff2', weight: '300', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-600-italic.woff2', weight: '600', style: 'italic' },
  ],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = localFont({
  src: './fonts/manrope-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--font-manrope',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alami-prd.vercel.app';

export const metadata: Metadata = {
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
        url: '/images/editorial/hero-desktop.webp',
        width: 1920,
        height: 1080,
        alt: 'ALAMI Villas private pool pavilion in Mihiripenna, Galle, Sri Lanka',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ALAMI Villas | Private Luxury Honeymoon Villa in Galle, Sri Lanka',
    description: 'An intimate tropical escape on Sri Lanka’s southern coast.',
    images: ['/images/editorial/hero-desktop.webp'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-ivory text-espresso antialiased">
        {children}
      </body>
    </html>
  );
}
