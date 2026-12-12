# Helmet design tools

The hero helmet is painted in **front-view screen space**, then projected into the helmet's flat texture (`gl/textures/helmet/webp/gold/Norris_Helmet_mat_BaseColor.webp`) with a measured screen-to-texture map. Only the front of the helmet is ever shown on the site.

| File | What it is |
|---|---|
| `map.bin` / `map.json` | The measured map: Float32 `(u, v)` texel coordinates for each pixel of an 840×900 crop at 2× DPR (1680×1800). `-1` means "not the helmet shell" |
| `uvcap2.js` | Re-measures `map.bin` with 20 Gray-code stripe renders. Only needed if the model, camera or hero layout changes. **It overwrites the live helmet texture while running**, so run `bake.js` and copy its output back afterwards |
| `bake.js` | Draws the design (lion, stripes, RC, rim), projects it, fills the rest with a dark topographic base, and repaints the visor strip in `gl/textures/glass/...`. Writes `out/helmet-basecolor.webp`, `out/glass-basecolor.webp`, `out/design-front.png` and `out/coverage.png` |
| `design-front-preview.png` | The current front-view design, as drawn before projection |

Redesign: edit the drawing part of `bake.js` (section "3. front-view design"; coordinates are in the 1680×1800 capture space) and run `node bake.js`. Then copy `out/helmet-basecolor.webp` to `gl/textures/helmet/webp/gold/Norris_Helmet_mat_BaseColor.webp` and `out/glass-basecolor.webp` to `gl/textures/glass/webp/Norris_Glass_mat_BaseColor.webp`.

Needs `puppeteer-core` (`npm i puppeteer-core@23` here), Chrome, and the dev server running.
