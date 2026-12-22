// Serves the sizes written by scripts/resize-images.mjs; anything else is served as is.
const WIDTHS = [256, 640, 1080];

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith('/images/') || !src.endsWith('.webp')) return src;
  const fit = WIDTHS.find((w) => w >= width);
  return fit ? src.replace('/images/', `/images/_r/${fit}/`) : src;
}
