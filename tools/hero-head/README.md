# Hero head texture generator

Turns a front-facing transparent 2048×2048 PNG into the six hero head textures in `gl/textures/head/webp/`.

Setup, once, in this folder: `npm i puppeteer-core@23 @huggingface/transformers@3`. Chrome must be installed at `C:/Program Files/Google/Chrome/Application/chrome.exe`, and the dev server running (`npm run dev`).

1. Save the photo here as `face.png`. Then run `node 1-align.js ../../gl/textures/head-lando-original/webp/diffuse.webp preview.png`, which writes `aligned.png` and a side-by-side `preview.png`. If the eyes or head size don't line up with Lando's, adjust `S`, `CX`, `CY` in the script.
2. `node 2-prep.js`, which writes `rgb1024.raw`.
3. `node 3-depth.mjs rgb1024.raw depth.f32`. This downloads the model, about 100 MB, once into `./models`.
4. `node 4-build-textures.js ../../gl/textures/head-lando-original/webp out`. Check the files in `out/`, then copy them into `gl/textures/head/webp/`.

Normal strength is set by `K` and `KD` in `4-build-textures.js`. See CLAUDE.md ("Hero head") for details.
