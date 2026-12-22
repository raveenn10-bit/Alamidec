'use client';

import Link from 'next/link';
import Image from 'next/image';
import type { HubLink } from '@/lib/links';

export default function LinkHub({ links, onVisit }: { links: HubLink[]; onVisit?: () => void }) {
  return (
    <div className="links-in flex w-full max-w-sm flex-col items-center">
      <h1 className="relative">
        <Image
          src="/images/brand/alami-logo-v2.webp"
          alt="ALAMI Villas"
          width={150}
          height={150}
          priority
          className="h-[150px] w-[150px] drop-shadow-[0_18px_30px_rgba(32,29,25,0.3)]"
        />
      </h1>
      <p className="mt-5 pl-[0.42em] text-[10px] font-semibold uppercase tracking-[0.42em] text-espresso/70">Mihiripenna</p>

      <nav aria-label="ALAMI links" className="mt-10 flex w-full flex-col gap-4">
        {links.map((l, i) => {
          const cls = `links-btn block w-full rounded-full py-4 text-center text-[16px] tracking-wide text-espresso transition-all duration-300 active:scale-[0.98] ${
            l.primary ? 'bg-[#DCCBB5] hover:bg-sand' : 'bg-[#E6D9C8] hover:bg-sand'
          }`;
          const style = { animationDelay: `${150 + i * 70}ms` };
          if (l.visit && onVisit) {
            return (
              <button key={l.label} type="button" onClick={onVisit} className={cls} style={style}>
                {l.label}
              </button>
            );
          }
          return l.external ? (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
              {l.label}
            </a>
          ) : (
            <Link key={l.label} href={l.href} className={cls} style={style} onClick={l.href === '/' ? onVisit : undefined}>
              {l.label}
            </Link>
          );
        })}
      </nav>

      <p className="mt-12 text-center text-[11px] leading-relaxed text-espresso/50">Dahmruwan Mawatha, Mihiripenna, Galle, Sri Lanka</p>
    </div>
  );
}
