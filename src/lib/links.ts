import type { PropertySettings } from './types';

export interface HubLink {
  label: string;
  href: string;
  external?: boolean;
  primary?: boolean;
  visit?: boolean;
}

/** Link-hub buttons. Buttons without a configured URL are omitted. */
export function getHubLinks(
  settings: PropertySettings,
  social?: { airbnb?: string; bookingcom?: string; agoda?: string; facebook?: string; tiktok?: string }
): HubLink[] {
  const wa = (settings.whatsapp_number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');
  const airbnb = social?.airbnb || process.env.NEXT_PUBLIC_AIRBNB_URL;
  const booking = social?.bookingcom || process.env.NEXT_PUBLIC_BOOKING_COM_URL;
  const links: (HubLink | null)[] = [
    { label: 'Visit website', href: '/', primary: true, visit: true },
    airbnb ? { label: 'Airbnb', href: airbnb, external: true } : null,
    booking ? { label: 'Booking.com', href: booking, external: true } : null,
    social?.agoda ? { label: 'Agoda', href: social.agoda, external: true } : null,
    wa ? { label: 'WhatsApp', href: `https://wa.me/${wa}`, external: true } : null,
    { label: 'Reserve direct', href: '/book' },
    settings.instagram_url ? { label: 'Instagram', href: settings.instagram_url, external: true } : null,
    social?.facebook ? { label: 'Facebook', href: social.facebook, external: true } : null,
    social?.tiktok ? { label: 'TikTok', href: social.tiktok, external: true } : null,
    settings.google_maps_url ? { label: 'Location', href: settings.google_maps_url, external: true } : null,
  ];
  return links.filter(Boolean) as HubLink[];
}
