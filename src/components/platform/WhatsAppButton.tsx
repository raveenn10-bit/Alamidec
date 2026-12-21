'use client';

import { usePathname } from 'next/navigation';

export default function WhatsAppButton({ number }: { number: string }) {
  const path = usePathname();
  const n = number.replace(/[^\d]/g, '');
  if (!n || path.startsWith('/admin') || path.startsWith('/links')) return null;
  const text = encodeURIComponent('Hello ALAMI Villas! I would like to ask about a stay.');
  return (
    <a
      href={`https://wa.me/${n}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ALAMI Villas on WhatsApp"
      className="wa-float fixed bottom-5 left-5 z-[55] print:hidden"
    >
      <span className="wa-pulse" aria-hidden />
      <span className="wa-pulse wa-pulse-2" aria-hidden />
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-105">
        <svg viewBox="0 0 32 32" className="h-7 w-7" fill="currentColor" aria-hidden>
          <path d="M16.04 3C8.86 3 3.03 8.82 3.03 15.99c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75a13 13 0 0 0 6.36 1.62h.01c7.17 0 13-5.82 13-13S23.21 3 16.04 3Zm0 23.66h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.24-3.96 1.04 1.06-3.86-.26-.4a10.75 10.75 0 0 1-1.65-5.71c0-5.96 4.85-10.8 10.82-10.8 5.96 0 10.8 4.85 10.8 10.81 0 5.96-4.85 10.66-10.9 10.66Zm5.93-8.08c-.32-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.74.16-.22.32-.85 1.06-1.04 1.28-.19.22-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62-.97-.86-1.62-1.93-1.81-2.25-.19-.32-.02-.5.14-.66.15-.14.32-.38.49-.57.16-.19.21-.32.32-.54.11-.22.05-.4-.03-.57-.08-.16-.73-1.77-1-2.42-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.57.08-.87.4-.3.32-1.14 1.12-1.14 2.72s1.17 3.15 1.33 3.37c.16.22 2.3 3.5 5.56 4.91.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.41.19-1.55-.08-.13-.3-.21-.62-.37Z" />
        </svg>
      </span>
    </a>
  );
}
