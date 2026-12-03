// Optimise real photos + hero posters into AVIF/WebP responsive sets.
import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const SRC = 'reference/x83/x83/assets/img';
const OUT = 'public/media/img';
mkdirSync(OUT, { recursive: true });
const jobs = [];
for (const f of readdirSync(SRC)) {
  if (!f.endsWith('.jpg')) continue;
  const base = f.replace('.jpg', '');
  for (const w of [640, 1280, 1920]) {
    const p = sharp(join(SRC, f)).rotate().resize({ width: w, withoutEnlargement: true });
    jobs.push(p.clone().avif({ quality: 52, effort: 4 }).toFile(join(OUT, `photo-${base}@${w}.avif`)));
    jobs.push(p.clone().webp({ quality: 74 }).toFile(join(OUT, `photo-${base}@${w}.webp`)));
  }
}
for (let i = 1; i <= 7; i++) {
  const src = `public/hero/poster-0${i}.jpg`;
  jobs.push(sharp(src).avif({ quality: 55 }).toFile(`public/hero/poster-0${i}.avif`));
  jobs.push(sharp(src).webp({ quality: 74 }).toFile(`public/hero/poster-0${i}.webp`));
}
jobs.push(sharp('reference/x83/x83/assets/logo/XtremeX-logo-transparent-bg-WHITE.png').resize({ width: 360 }).webp({ quality: 90 }).toFile(join(OUT, 'logo-white.webp')));
await Promise.all(jobs);
console.log('done', jobs.length);
