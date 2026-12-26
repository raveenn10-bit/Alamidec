'use client';

import Image from 'next/image';
import { createContext, useContext, type ReactNode } from 'react';

export const DEFAULT_LOGO = '/images/brand/alami-logo-v2.webp';
const Ctx = createContext({ logo: DEFAULT_LOGO, copyright: '' });

/** Makes the brand settings from Admin → Policies & Brand available to the whole site. */
export function BrandProvider({ logo, copyright, children }: { logo: string; copyright: string; children: ReactNode }) {
  return <Ctx.Provider value={{ logo: /^(\/|https:\/\/)/.test(logo) ? logo : DEFAULT_LOGO, copyright }}>{children}</Ctx.Provider>;
}

export const useBrand = () => useContext(Ctx);

export default function BrandLogo({ size, alt, priority, className = '' }: { size: number; alt: string; priority?: boolean; className?: string }) {
  return <Image src={useBrand().logo} alt={alt} width={size} height={size} priority={priority} className={`object-cover ${className}`} />;
}

export function CopyrightLine({ fallback }: { fallback: ReactNode }) {
  return <>{useBrand().copyright || fallback}</>;
}
