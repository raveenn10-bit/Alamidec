'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Visitor widgets and trackers (cookie banner, chat, WhatsApp, legal links) stay out of the admin panel. */
export default function PublicOnly({ children }: { children: ReactNode }) {
  return usePathname()?.startsWith('/admin') ? null : <>{children}</>;
}
