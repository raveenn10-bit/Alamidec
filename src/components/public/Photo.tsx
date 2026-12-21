import Image from 'next/image';

/**
 * Responsive image wrapper. Local and Supabase assets go through next/image
 * (AVIF/WebP, responsive srcset, lazy by default). Any other host falls back
 * to a plain lazy <img> so admin-supplied URLs never break the build.
 */
export default function Photo({
  src,
  alt,
  sizes = '100vw',
  priority = false,
  className = 'object-cover',
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  // Rounded corners for framed photos; full-bleed (100vw) images stay square.
  if (sizes !== '100vw') className = `${className} photo-r`;
  const optimisable = src.startsWith('/') || /\.supabase\.co\//.test(src);
  if (!optimisable) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} className={`absolute inset-0 h-full w-full ${className}`} />;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} quality={78} className={className} />;
}
