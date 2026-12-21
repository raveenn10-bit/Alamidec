'use client';

import Script from 'next/script';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Props {
  ga4: string;
  gtm: string;
  pixel: string;
  cfToken: string;
}

type Consent = { analytics: boolean; marketing: boolean };
const KEY = 'alami_consent_v1';

function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

function visitorId(): string {
  try {
    let v = localStorage.getItem('alami_visitor');
    if (!v) {
      v = crypto.randomUUID();
      localStorage.setItem('alami_visitor', v);
    }
    return v;
  } catch {
    return 'anon';
  }
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** Fire a conversion to whichever trackers the visitor consented to. */
export function trackConversion(type: string, data: Record<string, unknown> = {}) {
  try {
    window.dispatchEvent(new CustomEvent('alami:conversion', { detail: { type, ...data } }));
  } catch {
    /* ignore */
  }
}

export default function ConsentAnalytics({ ga4, gtm, pixel, cfToken }: Props) {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState<Consent>({ analytics: false, marketing: false });
  const anyTracker = Boolean(ga4 || gtm || pixel || cfToken);

  useEffect(() => {
    setConsent(readConsent());
    setReady(true);
    const open = () => { setConsent(null); setCustom(true); };
    window.addEventListener('alami:open-consent', open);
    return () => window.removeEventListener('alami:open-consent', open);
  }, []);

  useEffect(() => {
    function onConversion(e: Event) {
      const d = (e as CustomEvent).detail || {};
      if (consent?.analytics) window.gtag?.('event', d.type, d);
      if (consent?.marketing) window.fbq?.('trackCustom', d.type, d);
      if (consent?.analytics) window.dataLayer?.push({ event: d.type, ...d });
    }
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement)?.closest?.('a');
      if (a && /wa\.me|whatsapp/i.test(a.getAttribute('href') || '')) trackConversion('whatsapp_click');
    }
    window.addEventListener('alami:conversion', onConversion);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('alami:conversion', onConversion);
      document.removeEventListener('click', onClick);
    };
  }, [consent]);

  function save(c: Consent) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* ignore */ }
    setConsent(c);
    fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitor: visitorId(), ...c }),
    }).catch(() => undefined);
  }

  const idOk = (v: string) => /^[A-Za-z0-9-]{3,40}$/.test(v);

  return (
    <>
      {consent?.analytics && ga4 && idOk(ga4) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga4}',{anonymize_ip:true});`}</Script>
        </>
      )}
      {consent?.analytics && gtm && idOk(gtm) && (
        <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
      )}
      {consent?.marketing && pixel && /^\d{5,20}$/.test(pixel) && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}</Script>
      )}
      {consent?.analytics && /^[a-f0-9]{32}$/i.test(cfToken) && (
        <Script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: cfToken })} strategy="afterInteractive" />
      )}

      {ready && anyTracker && !consent && (
        <div role="dialog" aria-label="Cookie preferences" className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[60] rounded-2xl bg-ivory text-espresso border border-sand shadow-xl p-5 text-sm space-y-3">
          <p className="font-editorial text-xl">Your privacy</p>
          <p className="text-espresso/75 text-xs leading-relaxed">
            We use optional cookies to understand visits and improve our marketing. Essential site functions work without them.{' '}
            <Link href="/legal/privacy-policy" className="underline">Privacy policy</Link>
          </p>
          {custom && (
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2"><input type="checkbox" checked={draft.analytics} onChange={(e) => setDraft({ ...draft, analytics: e.target.checked })} /> Analytics</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={draft.marketing} onChange={(e) => setDraft({ ...draft, marketing: e.target.checked })} /> Marketing</label>
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={() => save({ analytics: true, marketing: true })} className="bg-espresso text-ivory px-4 py-2 text-[11px] uppercase tracking-[0.18em]">Accept all</button>
            <button type="button" onClick={() => save({ analytics: false, marketing: false })} className="border border-espresso px-4 py-2 text-[11px] uppercase tracking-[0.18em]">Essential only</button>
            {custom ? (
              <button type="button" onClick={() => save(draft)} className="border border-sand px-4 py-2 text-[11px] uppercase tracking-[0.18em]">Save choices</button>
            ) : (
              <button type="button" onClick={() => setCustom(true)} className="px-2 py-2 text-[11px] uppercase tracking-[0.18em] underline">Customise</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
