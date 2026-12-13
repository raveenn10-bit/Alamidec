'use client';

import { useEffect, useState } from 'react';
import LinkHub from './LinkHub';
import type { HubLink } from '@/lib/links';

const KEY = 'alami_gate_seen';

/**
 * Brisa-style link page shown first when someone opens the site (e.g. from Instagram).
 * "Visit website" reveals the homepage underneath; it is not shown again in the same session.
 * The homepage is still server-rendered underneath, so search engines index it normally.
 */
export default function LinkGate({ links }: { links: HubLink[] }) {
  const [open, setOpen] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === '1';
    } catch {}
    if (seen || new URLSearchParams(window.location.search).has('site')) {
      setOpen(false);
      return;
    }
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  const visit = () => {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
    setLeaving(true);
    document.documentElement.style.overflow = '';
    window.scrollTo(0, 0);
    setTimeout(() => setOpen(false), 650);
  };

  if (!open) return null;

  return (
    <div
      id="alami-gate"
      role="dialog"
      aria-modal="true"
      aria-label="ALAMI Villas links"
      className={`fixed inset-0 z-[100] flex justify-center overflow-y-auto bg-[#F1E8DE] px-6 pb-12 pt-[12vh] transition-[opacity,transform] duration-700 ease-luxury ${
        leaving ? 'pointer-events-none -translate-y-6 opacity-0' : 'opacity-100'
      }`}
    >
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem('${KEY}')==='1'||location.search.indexOf('site')>-1){document.getElementById('alami-gate').style.display='none'}}catch(e){}`,
        }}
      />
      <LinkHub links={links} onVisit={visit} />
    </div>
  );
}
