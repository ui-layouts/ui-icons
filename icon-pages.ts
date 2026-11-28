import { styles, type Icon, type Style } from './catalog.js';

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
export const iconPath = (icon: Icon, style: Style = styles[0]) =>
  '/' + icon.id + '/' + (style === styles[0] ? '' : '?style=' + slug(style));
export const asset = (icon: Icon, style: Style) => '/assets/' + icon.id + '/' + slug(style) + '.png';
export const previewAsset = (icon: Icon, style: Style) =>
  style === 'Black outline' ? '/assets/' + icon.id + '/black-outline.svg' : asset(icon, style);
export const imageAlt = (icon: Icon, style: Style) => icon.name + ' icon in ' + style + ' style';

export function iconMetadata(icon: Icon, origin: string) {
  const title = icon.name + ' Icon in ' + styles.length + ' Styles | UI Layouts';
  const description = 'Explore the ' + icon.name + ' icon in ' + styles.join(', ') +
    '. Download a transparent 256 × 256 PNG or the Black outline SVG.';
  const url = origin + iconPath(icon);
  const image = origin + asset(icon, styles[0]);
  const schema = {
    '@context': 'https://schema.org', '@type': 'WebPage', url, name: title, description,
    mainEntity: { '@type': 'ImageObject', name: imageAlt(icon, styles[0]), contentUrl: image,
      encodingFormat: 'image/png', width: 256, height: 256 }
  };
  return { title, description, url, image, schema };
}
