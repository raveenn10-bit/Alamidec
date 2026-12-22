'use client';

import { withBrand } from './Brand';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryAsset } from '@/lib/types';

export default function GalleryClient({ assets }: { assets: GalleryAsset[] }) {
  const categories = useMemo(() => {
    const cats = Array.from(new Set(assets.map((a) => a.category)));
    return ['All', ...cats];
  }, [assets]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return assets;
    return assets.filter((a) => a.category === selectedCategory);
  }, [assets, selectedCategory]);

  const nextPhoto = useCallback(
    (step: number) => {
      if (lightboxIndex === null || filtered.length === 0) return;
      setLightboxIndex((lightboxIndex + step + filtered.length) % filtered.length);
    },
    [lightboxIndex, filtered.length]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') nextPhoto(1);
      if (e.key === 'ArrowLeft') nextPhoto(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, nextPhoto]);

  const activePhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <div className="space-y-10">
      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand/70 pb-5">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLightboxIndex(null);
                }}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.2em] transition border ${
                  active
                    ? 'bg-espresso text-ivory border-espresso'
                    : 'bg-transparent text-espresso/75 border-sand hover:border-espresso'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-espresso/60">
          {filtered.length} Photographs
        </p>
      </div>

      {/* Editorial Masonry Grid */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
        {filtered.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxIndex(idx)}
            className="group relative block w-full break-inside-avoid overflow-hidden bg-sand/20 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <img
              src={item.image_url}
              alt={item.alt_text}
              loading="lazy"
              className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="p-4 bg-ivory border-x border-b border-sand/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.22em] text-champagne font-semibold">
                  {item.category}
                </span>
                {!item.is_factual_property_photo && (
                  <span className="text-[9px] uppercase tracking-[0.18em] text-espresso/50">
                    Editorial Atmosphere
                  </span>
                )}
              </div>
              <p className="font-editorial text-xl text-espresso mt-1">{withBrand(item.title)}</p>
              {item.caption && (
                <p className="text-xs text-espresso/70 mt-1 line-clamp-2">{withBrand(item.caption)}</p>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox with Swipe & Keyboard Navigation */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
          }}
          onTouchEnd={(e) => {
            if (!touchStart.current || !e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - touchStart.current.x;
            const dy = e.changedTouches[0].clientY - touchStart.current.y;
            touchStart.current = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              nextPhoto(dx < 0 ? 1 : -1);
            }
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-espresso/95 text-ivory p-4 sm:p-8"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.24em] text-sand">
              {(lightboxIndex ?? 0) + 1} / {filtered.length} · {activePhoto.category}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery viewer"
              className="border border-ivory/25 p-2 text-ivory hover:border-champagne hover:text-champagne"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative my-auto flex items-center justify-center max-h-[75vh]">
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() => nextPhoto(-1)}
                aria-label="Previous photograph"
                className="hidden sm:flex absolute left-2 z-10 h-11 w-11 items-center justify-center bg-espresso/70 border border-ivory/20 text-ivory hover:border-champagne"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={activePhoto.image_url}
              alt={activePhoto.alt_text}
              className="max-h-[72vh] w-auto max-w-full object-contain shadow-2xl"
            />

            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() => nextPhoto(1)}
                aria-label="Next photograph"
                className="hidden sm:flex absolute right-2 z-10 h-11 w-11 items-center justify-center bg-espresso/70 border border-ivory/20 text-ivory hover:border-champagne"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="text-center space-y-1">
            <p className="font-editorial text-2xl text-ivory">{withBrand(activePhoto.title)}</p>
            {activePhoto.caption && (
              <p className="text-xs text-sand/80 max-w-xl mx-auto">{withBrand(activePhoto.caption)}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
