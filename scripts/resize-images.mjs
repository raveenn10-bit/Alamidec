// Pre-sizes every image in public/images at build time, so the site does not
// depend on Vercel's metered image optimizer (it returns 402 once the quota is used).
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = 'public/images';
const WIDTHS = [256, 640, 1080]; // keep in sync with src/lib/image-loader.ts
const files = (await readdir(ROOT, { recursive: true })).filter((f) => f.endsWith('.webp') && !f.startsWith('_r'));

for (const file of files) {
  for (const width of WIDTHS) {
    const out = path.join(ROOT, '_r', String(width), file);
    await mkdir(path.dirname(out), { recursive: true });
    await sharp(path.join(ROOT, file)).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  }
}
console.log(`Resized ${files.length} images`);
