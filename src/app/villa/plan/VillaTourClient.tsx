'use client';

import dynamic from 'next/dynamic';

const VillaTour = dynamic(() => import('@/components/public/villa3d/VillaTour'), {
  ssr: false,
  loading: () => <div className="h-[100svh] bg-[#efe7da]" />,
});

export default function VillaTourClient() {
  return <VillaTour standalone />;
}
