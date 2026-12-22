import { Fragment, type ReactNode } from 'react';

const BRAND = /(ALAMI(?:\s+Villas)?)/i;

/** The name set in the lettering of the villa's teak sign. Stays real text for search and screen readers. */
export function BrandName({ villas = true }: { villas?: boolean }) {
  return <span className="brand brand-inline">{villas ? 'ALAMI Villas' : 'ALAMI'}</span>;
}

/** Sets every "ALAMI" / "ALAMI Villas" inside a sentence in the sign lettering. */
export function withBrand(text: string | null | undefined): ReactNode {
  if (!text) return text;
  return text.split(BRAND).map((part, i) =>
    i % 2 ? <BrandName key={i} villas={/villas/i.test(part)} /> : <Fragment key={i}>{part}</Fragment>
  );
}

/** Two-line lockup, proportioned like the sign. Size it with a font-size class. */
export function BrandLockup({ className = '' }: { className?: string }) {
  return (
    <span className={`brand brand-lockup ${className}`}>
      <span>ALAMI</span> <span className="brand-sub">Villas</span>
    </span>
  );
}
