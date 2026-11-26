# Emoji Atlas

173 objects in 15 collections, each available in nine styles as a separate transparent 256 × 256 PNG. Browse the collection, select a style, and click an icon to copy its PNG. The arrow on each tile downloads the file.

## Run locally

From the project directory, run `python -m http.server 8000` and open http://localhost:8000. Clipboard image copying needs a supported browser with clipboard permission on localhost or HTTPS. The gallery offers a PNG download when clipboard access fails.

## Files

The gallery uses plain HTML, CSS and JavaScript with no dependencies or build step. Deploy this directory to any static HTTPS host. Individual icons are in `assets/<object>/<style>.png`. The object and style index is in `catalog.js`.

The clay icons come from the original collection sheets. Liquid glass, risograph, cut paper, and blueprint use the camera studies as visual references. Anime uses hand-painted colors and cel shading.

![Camera, headphones, pencil and fountain pen in risograph, cut paper, liquid glass, blueprint and anime](preview/styles.jpg)
