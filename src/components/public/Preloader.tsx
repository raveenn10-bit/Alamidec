'use client';

import { BrandLockup } from '@/components/public/Brand';
import { useEffect, useState } from 'react';

export default function Preloader() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = sessionStorage.getItem('alami_preloader_seen');
    if (reduced || seen) return;

    setVisible(true);
    sessionStorage.setItem('alami_preloader_seen', '1');
    const t1 = setTimeout(() => setFading(true), 750);
    const t2 = setTimeout(() => setVisible(false), 1250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-espresso text-ivory transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="text-center space-y-3">
        <BrandLockup className="text-5xl sm:text-6xl text-ivory" />
        <div className="mx-auto h-px w-16 bg-champagne/80" />
        <p className="text-[10px] uppercase tracking-[0.45em] text-sand/85">
          Mihiripenna · Galle
        </p>
      </div>
    </div>
  );
}
