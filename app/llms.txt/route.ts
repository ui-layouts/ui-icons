import { categories, styles } from '../../catalog'
import { slug } from '../../icon-pages'
import { home, origin } from '../seo'

export const dynamic = 'force-static'

export function GET() {
  const text = [
    '# UI Icons',
    '',
    `> ${home.description}`,
    '',
    'Each icon page shows the available styles and download options for that icon.',
    '',
    '## Catalog',
    '',
    `- [UI Icons homepage](${home.url}): Browse and search the icon library.`,
    `- [XML sitemap](${origin}/sitemap.xml): Canonical icon, category, and style pages.`,
    '',
    '## Categories',
    '',
    ...categories.map((category) => `- [${category}](${origin}/categories/${slug(category)}/)`),
    '',
    '## Styles',
    '',
    ...styles.map((style) => `- [${style}](${origin}/styles/${slug(style)}/)`),
    '',
  ].join('\n')

  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
