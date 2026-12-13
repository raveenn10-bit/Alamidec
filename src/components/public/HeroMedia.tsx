'use client';

import { getImageProps } from 'next/image';
import { useEffect, useState } from 'react';

/**
 * Art-directed hero: phones download only the portrait image, desktops only the
 * landscape one. The background film is added on phones after the page has
 * loaded, so it never competes with the first paint.
 */
export default function HeroMedia({ desktop, mobile, video }: { desktop: string; mobile: string; video?: string }) {
  const common = { alt: 'ALAMI Villas private pool and courtyard', fill: true, priority: true, quality: 75 } as const;
  const { props: d } = getImageProps({ ...common, src: desktop, sizes: '100vw' });
  const { props: { srcSet: mSet, ...m } } = getImageProps({ ...common, src: mobile, sizes: '100vw' });
  const [film, setFilm] = useState(false);

  useEffect(() => {
    if (!video) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!mq.matches || reduced || conn?.saveData) return;
    const start = () => setFilm(true);
    if (document.readyState === 'complete') {
      const t = setTimeout(start, 400);
      return () => clearTimeout(t);
    }
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, [video]);

  return (
    <>
      <picture>
        <source media="(max-width: 767px)" srcSet={mSet} />
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img {...d} className="object-cover" />
      </picture>
      {film && video && (
        <video
          className="hero-film absolute inset-0 h-full w-full object-cover md:hidden"
          src={video}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
      )}
    </>
  );
}
