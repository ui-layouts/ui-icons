import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalog, categories, styles, type Icon, type Style } from '../catalog.js';
import { asset, iconMetadata, iconPath, imageAlt, previewAsset, slug } from '../icon-pages.js';

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const collectionPath = (type: string, name: string) => '/' + type + '/' + slug(name) + '/';
function links(type: string, names: readonly string[]) {
  return names.map(name => '<a href="' + collectionPath(type, name) + '">' + escape(name) + '</a>').join('');
}
const directory = '<details class="directory"><summary>Browse</summary><nav aria-label="Browse the icon library">' +
  '<a href="/">Emoji Atlas</a><strong>Categories</strong>' + links('categories', categories) +
  '<strong>Styles</strong>' + links('styles', styles) + '</nav></details>';

type Metadata = { title: string; url: string; description: string; image: string; schema: object };
function head(meta: Metadata) {
  return '<title>' + escape(meta.title) + '</title>' +
    '<link rel="canonical" href="' + escape(meta.url) + '">' +
    '<meta name="description" content="' + escape(meta.description) + '">' +
    Object.entries({title:meta.title, description:meta.description, url:meta.url, image:meta.image})
      .map(([key,value]) => '<meta property="og:' + key + '" content="' + escape(value) + '">').join('') +
    '<script type="application/ld+json">' + JSON.stringify(meta.schema).replaceAll('<', '\\u003c') + '</script>';
}

export async function buildPages(output: string, template: string, origin: string) {
  const paths = new Set<string>();
  async function write(path: string, html: string) {
    if (paths.has(path)) throw new Error('Duplicate catalog route ' + path);
    paths.add(path);
    const dir = join(output, path);
    await mkdir(dir, {recursive:true});
    await writeFile(join(dir, 'index.html'), html);
  }
  function gallery(icon: Icon, meta: Metadata) {
    const src = asset(icon, styles[0]);
    return template.replace('<!--page-head-->', () => head(meta)).replace('<!--directory-->', () => directory)
      .replace('<!--icon-name-->', () => escape(icon.name))
      .replace('<!--preview-->', () => '<img class="initial-icon" width="256" height="256" src="' +
        src + '" alt="' + escape(imageAlt(icon, styles[0])) + '">')
      .replace('id="download"', 'id="download" href="' + src + '"');
  }
  const name = 'Emoji Atlas | 3D Icons by UI Layouts';
  await write('/', gallery(catalog[0], {title:name, url:origin+'/', image:origin+asset(catalog[0],styles[0]),
    description:'Browse ' + catalog.length + ' icons in ' + categories.length + ' categories and ' + styles.length + ' visual styles.',
    schema:{'@context':'https://schema.org','@type':'WebSite',name:'Emoji Atlas',url:origin+'/'} }));
  for (const icon of catalog) await write(iconPath(icon), gallery(icon, iconMetadata(icon, origin)));

  async function collection(type: string, label: string, icons: Icon[], style: Style) {
    const path = collectionPath(type, label);
    const title = label + ' Icons | UI Layouts';
    const cards = icons.map(icon => '<a href="' + iconPath(icon, style) + '"><img loading="lazy" width="80" height="80" src="' +
      previewAsset(icon,style) + '" alt=""><span>' + escape(icon.name) + '</span></a>').join('');
    const meta = head({title, url:origin+path, image:origin+asset(icons[0],style),
      description:'Browse ' + icons.length + ' ' + label + ' icons and open an icon to preview and download its artwork.',
      schema:{'@context':'https://schema.org','@type':'CollectionPage',name:label+' Icons',url:origin+path,
        mainEntity:{'@type':'ItemList',numberOfItems:icons.length,itemListElement:icons.map((icon,i)=>({
          '@type':'ListItem',position:i+1,name:icon.name,url:origin+iconPath(icon,style)}))}}});
    await write(path, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      meta + '<link rel="stylesheet" href="/atlas.css"></head><body><main class="collection-page">' + directory +
      '<h1>' + escape(label) + ' Icons</h1><div class="icon-grid">' + cards + '</div></main></body></html>');
  }
  for (const category of categories) await collection('categories',category,catalog.filter(i=>i.categories.includes(category)),styles[0]);
  for (const style of styles) await collection('styles',style,catalog,style);
  await writeFile(join(output,'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...paths].map(path=>'<url><loc>'+escape(origin+path)+'</loc></url>').join('\n')+'</urlset>\n');
  await writeFile(join(output,'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
}
