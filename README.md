# Emoji Atlas

825 subjects across 26 categories, each available in nine styles as a separate transparent 256 × 256 PNG. Drag or scroll the curved carousel to select an icon. Choose a collection and style, then download the PNG, copy it, or copy its shadcn CLI search or install command.

## Run locally

With Node.js 22 or newer, run `npm ci`, then `npm run build`, then `python -m http.server 8000 --directory dist` and open http://localhost:8000. Clipboard image copying needs a supported browser with clipboard permission on localhost or HTTPS. The gallery offers a PNG download when clipboard access fails.

## Files

The category picker uses Base UI Select. Its browser bundle is included. To rebuild it, run `npm install` and `npm run build` from `components/`. Deploy the generated `dist/` directory to any static HTTPS host. The deployed PNGs are in `dist/assets/<object>/<style>.png`. The original artwork lives in `assets/`. The build renders the additional subjects from pinned vector sources and the original portraits in `art/portraits/`. The object and style index is in `catalog.js`.

The original collection’s clay icons come from its illustrated sheets. Liquid glass, risograph, cut paper, and blueprint use the camera studies as visual references. Anime uses hand-painted colors and cel shading.

![Camera, headphones, pencil and fountain pen in risograph, cut paper, liquid glass, blueprint and anime](preview/styles.jpg)

## shadcn CLI

Search all variants or add one to a shadcn project:

```sh
npx shadcn@latest search "https://3d-icons-4h3b.vercel.app/r/registry.json" -q camera
npx shadcn@latest add "https://3d-icons-4h3b.vercel.app/r/camera-clay.json"
```

Use `/icons/camera-clay.svg` as an image source. The SVG embeds the original transparent PNG so it works offline. The gallery download still provides the original PNG.

### Expanded collections

Flags include all 249 ISO 3166-1 countries and territories, plus additional geographic and organization flags. Countries includes geographic entries. Search accepts country names, two-letter codes and common aliases. Flags use flag-icons (MIT) and OpenMoji for additional emoji regions. OpenMoji illustrations are licensed under CC BY-SA 4.0. Generated downloads embed the artist credit, source and applicable license. The new historical portraits are original Emoji Atlas illustrations. The nine material treatments are rendered at build time for the expanded collection.

### Black outline

The gallery and shadcn registry use scalable SVGs for this style. Copy and download provide matching 256 × 256 transparent PNGs. Each outline SVG lives beside its PNG in the object's asset directory.

This set combines Hugeicons rounded strokes (MIT), OpenMoji line drawings (CC BY-SA 4.0), and project-specific drawings. Adapted OpenMoji files retain their authorship and share-alike license in SVG metadata and PNG attribution. Hugeicons files include their MIT notice.
