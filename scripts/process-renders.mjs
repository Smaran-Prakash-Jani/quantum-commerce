// Turns path-traced PNGs from render/out into web images in public/.
//   node scripts/process-renders.mjs
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'render/out';
const LIFT = 1.13; // the studio renders a touch dark; lift exposure evenly

await mkdir('public/products', { recursive: true });
await mkdir('public/hero', { recursive: true });
const files = (await readdir(SRC)).filter((f) => f.endsWith('.png'));
for (const f of files) {
  const name = f.replace(/\.png$/, '');
  if (name === 'scene-card') continue; // portrait shot for the portfolio card, not a store image
  const img = sharp(path.join(SRC, f)).linear(LIFT, 0);
  if (name === 'scene-hero') {
    await img.clone().webp({ quality: 86, effort: 6 }).toFile('public/hero/desk.webp');
    await img.clone().resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 86, mozjpeg: true }).toFile('src/app/opengraph-image.jpg');
  } else {
    await img.webp({ quality: 86, effort: 6 }).toFile(`public/products/${name}.webp`);
  }
  process.stdout.write('.');
}
console.log(`\n${files.length} images written`);
