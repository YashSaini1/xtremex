// Portrait crops of full-section background images, for phones held upright.
// A wide (16:9 / 21:9) image covering a tall portrait box gets stretched several times over;
// cutting a tall slice from the ORIGINAL at full resolution gives phones every available pixel.
// Usage: node scripts/portrait-crops.mjs
import sharp from 'sharp';

const SRC = 'assets-src/gen/img';
const OUT = 'public/media/img';
const ASPECT = 0.54; // slice width / height: a little wider than a 9:19.5 phone, for parallax room

// [source name, horizontal centre of the slice (0..1)]
const JOBS = [
  ['img-03-statement-strata-band', 0.5],
  ['img-04-intel-cabin-night', 0.56], // keep the mast seen through the window
];

for (const [name, cx] of JOBS) {
  const img = sharp(`${SRC}/${name}.png`);
  const { width, height } = await img.metadata();
  const w = Math.round(height * ASPECT);
  const left = Math.max(0, Math.min(width - w, Math.round(width * cx - w / 2)));
  const base = sharp(`${SRC}/${name}.png`).extract({ left, top: 0, width: w, height });
  const stem = `${OUT}/${name}-portrait@${w}`;
  await base.clone().avif({ quality: 58, effort: 6 }).toFile(`${stem}.avif`);
  await base.clone().webp({ quality: 76 }).toFile(`${stem}.webp`);
  console.log(`${stem}.{avif,webp}  ${w}x${height}`);
}
