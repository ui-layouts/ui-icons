import { zipSync } from 'fflate';
import { renderArt } from './render-art.js';
import { cp, mkdir, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { catalog, styles } from '../catalog.js';



const origin = new URL(process.env.SITE_URL || 'https://icons.ui-layouts.com').origin;
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = join(root, 'public');
const registry = join(output, 'r');
// Clean generated directories only; public may also contain hand-authored files.
for (const name of ['assets', 'r']) await rm(join(output, name), { recursive: true, force: true });
await mkdir(registry, { recursive: true });
for (const name of ['assets', 'audio']) await cp(join(root, name), join(output, name), { recursive: true });
const items = [];
const outlineFiles: Record<string, Uint8Array> = {};
for (const icon of catalog) {
  if (icon.art) await renderArt(root, output, icon, styles);
  const artwork = new Set(await readdir(join(output, 'assets', icon.id)));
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
    const hasVector = artwork.has(variant + '.svg');
    const svg = hasVector ? await readFile(file + '.svg', 'utf8') : '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256" width="256" height="256"><image width="256" height="256" xlink:href="data:image/png;base64,' + (await readFile(file + '.png')).toString('base64') + '"/></svg>\n';
    if (!hasVector) await writeFile(file + '.svg', svg);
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
