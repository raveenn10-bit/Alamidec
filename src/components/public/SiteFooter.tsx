import { BrandLockup, withBrand } from '@/components/public/Brand';
import Link from 'next/link';
import BrandLogo, { CopyrightLine } from './BrandLogo';
import InstagramIcon from './InstagramIcon';
import { MapPin, Clock } from 'lucide-react';
import { time12 } from '@/lib/dates';
import type { PropertySettings, WebsiteContent } from '@/lib/types';

interface SiteFooterProps {
  settings: PropertySettings;
  content: WebsiteContent;
}

export default function SiteFooter({ settings, content }: SiteFooterProps) {
  return (
    <footer className="bg-espresso text-ivory pt-20 pb-10 border-t border-champagne/20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 pb-16 border-b border-ivory/10">
          <div className="lg:col-span-5 space-y-5">
            <BrandLogo size={96} alt={settings.brand_name} className="h-24 w-24 rounded-full" />
            <h2 className="font-editorial text-3xl sm:text-4xl font-normal leading-snug text-ivory">
              {withBrand(content.footer_tagline)}
            </h2>
            <p className="text-sm leading-relaxed text-sand/85 max-w-md">
              A private two-bedroom honeymoon villa on Sri Lanka’s southern coast, designed for
              couples and intimate stays of up to {settings.max_guests} guests.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-ivory/20 px-4 py-2 text-xs uppercase tracking-[0.2em] text-ivory transition hover:border-champagne hover:text-champagne"
              >
                <InstagramIcon className="h-3.5 w-3.5" />
                Instagram
              </a>
              <a
                href={settings.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-ivory/20 px-4 py-2 text-xs uppercase tracking-[0.2em] text-ivory transition hover:border-champagne hover:text-champagne"
              >
                <MapPin className="h-3.5 w-3.5" />
                Directions
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.26em] text-champagne">Explore</h3>
            <ul className="space-y-2.5 text-sm text-sand/85">
              <li>
                <Link href="/" className="hover:text-ivory transition">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/villa" className="hover:text-ivory transition">
                  The Villa
                </Link>
              </li>
              <li>
                <Link href="/experiences" className="hover:text-ivory transition">
                  Honeymoon &amp; Experiences
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-ivory transition">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/location" className="hover:text-ivory transition">
                  Location &amp; Map
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-ivory transition">
                  Contact &amp; FAQ
                </Link>
              </li>
              <li>
                <Link href="/book" className="text-champagne hover:text-ivory transition">
                  Reserve Your Escape
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.26em] text-champagne">
              Address &amp; Stay Hours
            </h3>
            <p className="text-sm text-sand/85 leading-relaxed flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-champagne shrink-0 mt-1" />
              <span>{settings.address}</span>
            </p>
            <p className="text-sm text-sand/85 flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-champagne shrink-0" />
              <span>Check-in: {time12(settings.checkin_time)} · Check-out: {time12(settings.checkout_time)}</span>
            </p>
            {settings.contact_email && (
              <p className="text-sm text-sand/85">
                Email:{' '}
                <a href={`mailto:${settings.contact_email}`} className="underline hover:text-ivory">
                  {settings.contact_email}
                </a>
              </p>
            )}
            {settings.contact_phone && (
              <p className="text-sm text-sand/85">Tel: {settings.contact_phone}</p>
            )}
          </div>
        </div>

        {/* Large Editorial Brand Wordmark */}
        <div className="py-10 text-center overflow-hidden">
          <BrandLockup className="text-[19vw] sm:text-[14vw] lg:text-[170px] text-ivory/95 select-none" />
          <p className="mt-8 text-[10px] uppercase tracking-[0.55em] text-champagne/90">
            Mihiripenna · Galle · Sri Lanka
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-ivory/10 pt-6 text-xs text-sand/65">
          <p><CopyrightLine fallback={<>© {new Date().getFullYear()} {withBrand(settings.brand_name)}. All rights reserved.</>} /></p>
          <div className="flex items-center gap-6">
            <Link href="/contact#policies" className="hover:text-ivory transition">
              Booking &amp; Cancellation Policy
            </Link>
            <Link href="/admin" className="hover:text-ivory transition">
              Villa Management
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
