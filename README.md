# Emoji Atlas

173 objects in 15 collections, each available in nine styles as a separate transparent 256 × 256 PNG. Drag or scroll the curved carousel to select an icon. Choose a collection and style, then download the PNG, copy it, or copy its GitHub CLI command. The CLI uses the authenticated GitHub account’s repository access.

## Run locally

From the project directory, run `python -m http.server 8000` and open http://localhost:8000. Clipboard image copying needs a supported browser with clipboard permission on localhost or HTTPS. The gallery offers a PNG download when clipboard access fails.

## Files

The category picker uses Base UI Select. Its browser bundle is included. To rebuild it, run `npm install` and `npm run build` from `components/`. Deploy this directory to any static HTTPS host. Individual icons are in `assets/<object>/<style>.png`. The object and style index is in `catalog.js`.

The clay icons come from the original collection sheets. Liquid glass, risograph, cut paper, and blueprint use the camera studies as visual references. Anime uses hand-painted colors and cel shading.

![Camera, headphones, pencil and fountain pen in risograph, cut paper, liquid glass, blueprint and anime](preview/styles.jpg)
