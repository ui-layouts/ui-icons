# UI Icons

770 subjects across 24 categories, each available in nine styles as a separate transparent 256 × 256 PNG. Drag or scroll the curved carousel to select an icon. Choose a collection and style, then download the selected style as PNG or SVG, copy the PNG, or copy its shadcn CLI search or install command.

## Run locally

With Node.js 22 or newer, run `npm ci`, `npm run build`, and `npm start`. Open http://localhost:3000. For development, run `npm run build:assets` once after installing dependencies or changing the artwork, then `npm run dev`. Clipboard image copying needs a supported browser with clipboard permission on localhost or HTTPS. The gallery offers a PNG download when clipboard access fails.

Run `npm run typecheck` to check the gallery, catalog, and registry generator without producing build files.

## Files

The Next.js App Router prerenders icon, category, and style routes at build time with `generateStaticParams`. The interactive gallery and Base UI picker run in the browser. Deploy with the Next.js preset on Vercel or serve the production build with `npm start`. The registry generator writes PNGs to `public/assets/<object>/<style>.png`. The original artwork lives in `assets/`. The build uses the illustrated style sets and renders additional variants from each subject’s Clay composition. The object and style index is in `catalog.ts`.

The original collection’s clay icons come from its illustrated sheets. Liquid glass, risograph, cut paper, and blueprint use the camera studies as visual references. Anime uses hand-painted colors and cel shading.

The Clay utility additions use original artwork informed by the [Lucide catalog](https://lucide.dev/icons/). The Brands category groups standalone mark artwork such as ChatGPT, Claude, Facebook, Twitter, and X. The search accepts alternate names such as “Chat GPT” and “Anthropic”. Brand artwork uses standalone mark geometry from [SVGL](https://svgl.app/) and the [OpenAI brand kit](https://openai.com/brand/). Each mark is rendered directly on transparency in all nine styles. Brand marks belong to their respective owners.

![Camera, headphones, pencil and fountain pen in risograph, cut paper, liquid glass, blueprint and anime](preview/styles.jpg)

## shadcn CLI

Search all variants or add one to a shadcn project:

```sh
npx shadcn@latest search "https://icons.ui-layouts.com/r/registry.json" -q camera
npx shadcn@latest add "https://icons.ui-layouts.com/r/camera-clay.json"
```

Use `/icons/camera-clay.svg` as an image source. The SVG embeds the original transparent PNG so it works offline. The download menu offers PNG and SVG for every style. The Black outline collection and the Anime, Risograph and Cut paper left arrows have vector paths. Other SVGs embed the transparent PNG.

### Expanded collections

Flags include ISO 3166-1 countries and territories, plus additional geographic and organization flags. Countries includes geographic entries. Search accepts country names, two-letter codes and common aliases. Flags use flag-icons (MIT) and OpenMoji for additional emoji regions. OpenMoji illustrations are licensed under CC BY-SA 4.0. Generated downloads embed the artist credit, source and applicable license. The shovel, play button, fireworks, scarf, paintbrush and toothbrush have separately illustrated Clay, Blueprint and Embroidery variants. Claude has dedicated Clay and Anime artwork. Every non-flag subject has its own illustrated Clay PNG. Geographic flags use a sculpted clay flag miniature with each region’s design mapped onto the banner. Each generated style uses the same Clay silhouette, including the flagpole and base. The build renders the material, lighting, color separations, pixel grid, or stitches for the selected style before publishing the static assets.

### Black outline

The gallery and shadcn registry use scalable SVGs for this style. Select Black outline to download the editable SVG or the matching transparent 256 × 256 PNG. Download the [complete SVG collection](https://icons.ui-layouts.com/black-outline-svg.zip) as one ZIP. Copy PNG remains available. The gallery and CLI registry use the same SVG. Each exported SVG lives beside its PNG in the built object directory.

The original collection uses path drawings derived from its colored references. For the expanded collections, the build traces the Clay silhouette, internal color boundaries and modeled creases into editable SVG paths. The outline PNG is rasterized from that SVG. Adapted geographic artwork retains its source and license in the exported files.

## Search and share URLs

The build publishes a page per icon, category and style, plus the homepage. The
catalog drives the HTML, image previews, directory links and sitemap. For example,
`/heart-pulse/?style=blueprint` opens the Blueprint artwork and shares the
canonical page `/heart-pulse/`.

Set the build environment variable `SITE_URL` to the public production origin
when connecting a custom domain (for example `https://icons.ui-layouts.com`).
It controls canonical URLs, structured data, social previews, the registry homepage
and the sitemap. It defaults to `https://icons.ui-layouts.com`.
