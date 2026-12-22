'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

interface SiteHeaderProps {
  brandName?: string;
  ctaLabel?: string;
  transparentOnTop?: boolean;
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/villa', label: 'The Villa' },
  { href: '/villa/plan', label: '3D Plan' },
  { href: '/experiences', label: 'Experiences' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/location', label: 'Location' },
  { href: '/contact', label: 'Contact & FAQ' },
];

export default function SiteHeader({
  brandName = 'ALAMI',
  ctaLabel = 'Reserve Your Escape',
  transparentOnTop = true,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(!transparentOnTop);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showFloat, setShowFloat] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(!transparentOnTop || y > 48);
      // Hide while travelling down, reveal as soon as the visitor scrolls up
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 320);
        lastY = y;
      }
      setShowFloat(y > window.innerHeight * 0.8);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOnTop]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-700 ease-luxury ${
          hidden && !mobileOpen ? '-translate-y-full' : 'translate-y-0'
        } ${
          scrolled
            ? 'bg-espresso/90 text-ivory backdrop-blur-xl py-3 border-b border-champagne/10'
            : 'bg-gradient-to-b from-espresso/60 to-transparent text-ivory py-6'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/"
            className="group flex flex-col items-start focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <span className="flex items-center gap-3">
              <Image
                src="/images/brand/alami-logo-v2.webp"
                alt={brandName}
                width={56}
                height={56}
                priority
                className={`rounded-full shadow-lg transition-all duration-500 ${scrolled ? 'h-11 w-11' : 'h-12 w-12 sm:h-14 sm:w-14'}`}
              />
              <span className="hidden text-[9px] uppercase leading-relaxed tracking-[0.42em] text-sand/90 sm:block">
                Mihiripenna
                <br />
                Galle
              </span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative text-xs uppercase tracking-[0.2em] transition-colors py-1 ${
                    active ? 'text-champagne' : 'text-ivory/90 hover:text-champagne'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-px bg-champagne" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-4">
            <Link
              href="/book"
              className="border border-champagne/80 bg-champagne/15 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-ivory transition-all duration-300 hover:bg-champagne hover:text-espresso"
            >
              {ctaLabel}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center rounded-sm border border-ivory/25 p-2 text-ivory transition hover:border-champagne hover:text-champagne"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Luxury Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="menu-sheet fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-espresso text-ivory p-6 sm:p-10 lg:hidden"
        >
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <Image src="/images/brand/alami-logo-v2.webp" alt="ALAMI Villas" width={52} height={52} className="h-[52px] w-[52px] rounded-full" />
              <span className="text-[9px] uppercase tracking-[0.4em] text-sand/80">
                Mihiripenna · Galle
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-sm border border-ivory/25 p-2 text-ivory hover:border-champagne hover:text-champagne"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-4 my-10">
            {NAV_LINKS.map((link, i) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{ animationDelay: `${120 + i * 70}ms` }}
                  className={`menu-item font-editorial text-[2.6rem] leading-none tracking-wide transition-colors ${
                    active ? 'text-champagne italic' : 'text-ivory hover:text-champagne'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-4 border-t border-ivory/15 pt-6">
            <Link
              href="/book"
              className="block w-full bg-champagne py-3.5 text-center text-xs font-semibold uppercase tracking-[0.24em] text-espresso"
            >
              {ctaLabel}
            </Link>
            <p className="text-center text-xs text-sand/75">
              Dahmruwan Mawatha, Mihiripenna, Galle, Sri Lanka
            </p>
          </div>
        </div>
      )}

      {/* Floating mobile reservation CTA */}
      {pathname !== '/book' && (
      <Link
        href="/book"
        aria-hidden={!showFloat}
        tabIndex={showFloat ? 0 : -1}
        className={`fixed bottom-4 left-1/2 z-30 -translate-x-1/2 lg:hidden flex items-center gap-2 whitespace-nowrap rounded-full bg-champagne px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-espresso shadow-[0_18px_40px_-12px_rgba(32,29,25,0.55)] transition-all duration-500 ease-luxury ${
          showFloat && !mobileOpen ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-6'
        }`}
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        Reserve now
      </Link>
      )}
    </>
  );
}
