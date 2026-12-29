// Run after changing original trek photos. Keep existing originals for the full gallery.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const manifest = {};
for (const file of (await fs.readdir('public/treks')).sort()) {
  if (!/^[a-z0-9-]+\.webp$/.test(file)) continue;
  const photo = sharp('public/treks/' + file).rotate();
  const { width } = await photo.metadata();
  const sizes = [...new Set([384, 640, 750, 1080].map((w) => Math.min(w, width)))];
  const versions = [];
  for (const w of sizes) {
    const bytes = await photo.clone().resize(w).webp({ quality: 68, effort: 5 }).toBuffer();
    versions.push({ w, bytes });
  }
  const id = createHash('sha256')
    .update(Buffer.concat(versions.map((v) => v.bytes)))
    .digest('hex')
    .slice(0, 12);
  for (const { w, bytes } of versions)
    await fs.writeFile('public/catalogue/' + id + '-' + w + '.webp', bytes);
  manifest[file] = { id, sizes };
}
await fs.writeFile('lib/trail-covers.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Generated responsive sets:', Object.keys(manifest).length);
