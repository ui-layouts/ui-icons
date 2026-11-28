import { zipSync } from 'fflate';
import { renderArt } from './render-art.js';
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { catalog, styles } from '../catalog.js';

import { buildPages } from './build-pages.js';

const origin = new URL(process.env.SITE_URL || 'https://3d-icons-4h3b.vercel.app').origin;
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = join(root, 'dist');
const registry = join(output, 'r');
await rm(output, { recursive: true, force: true });
await mkdir(registry, { recursive: true });
for (const path of ['assets', 'audio', 'vendor', 'atlas.css']) {
  await cp(join(root, path), join(output, path), { recursive: true });
}
for (const file of ['atlas.js', 'catalog.js', 'icon-pages.js', 'gallery-sounds.js']) {
  await cp(join(root, '.build', file), join(output, file));
}
await buildPages(output, await readFile(join(root, 'index.html'), 'utf8'), origin);
const items = [];
const outlineFiles: Record<string, Uint8Array> = {};
for (const icon of catalog) {
  if (icon.art) await renderArt(root, output, icon, styles);
  for (const style of styles) {
    const variant = style.toLowerCase().replaceAll(' ', '-');
    const name = icon.id + '-' + variant;
    const meta = {
      name, type: 'registry:file', title: icon.name + ' · ' + style,
      description: icon.name + ' in ' + style + ' from the ' + icon.collection + ' collection.',
      categories: [...new Set([...icon.categories, icon.collection].map(name => name.toLowerCase())), variant]
    };
    const file = join(output, 'assets', icon.id, variant);
    // Registry files carry text. Embed the original PNG in a portable image file.
    const svg = variant === 'black-outline' ? await readFile(file + '.svg', 'utf8') : '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256" width="256" height="256"><image width="256" height="256" xlink:href="data:image/png;base64,' + (await readFile(file + '.png')).toString('base64') + '"/></svg>\n';
    if (variant === 'black-outline') outlineFiles[icon.id + '.svg'] = Buffer.from(svg);
    const target = 'public/icons/' + name + '.svg';
    await writeFile(join(registry, name + '.json'), JSON.stringify({
      $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...meta,
      files: [{ type: 'registry:file', path: target, target, content: svg }]
    }));
    items.push(meta);
  }
}
await writeFile(join(registry, 'registry.json'), JSON.stringify({
  $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'emoji-atlas',
  homepage: origin, items
}));
await writeFile(join(output, 'black-outline-svg.zip'), zipSync(outlineFiles, { level: 6 }));
console.log('Built ' + items.length + ' registry items');
