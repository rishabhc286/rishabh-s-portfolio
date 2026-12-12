# CLAUDE.md

This file gives Claude Code guidance for working in this repository.

## What this is

A static, self-hosted **local mirror of landonorris.com**: the site was built in Webflow, with interactive JS by the agency OFF+BRAND. There is **no source code and no build step**. Everything is already-built output: one big Webflow HTML page, minified/bundled JS, CSS, and binary assets. The only npm dependency is `sirv-cli`, which serves the folder.

The page content, design, code and assets belong to their original owners. Treat this as a local study/reference copy. Do not deploy it publicly or present it as the official site.

## Commands

```bash
npm install
npm run dev     # sirv on http://localhost:5173 (--single SPA fallback, --dev = no caching)
npm start       # same thing, with caching
```

`.claude/launch.json` defines a `lando` launch config that runs `npm run dev` on port 5173. There are no tests, no linter and no build.

## Layout

| Path | What it is |
|---|---|
| `index.html` | About 219 KB of Webflow export on a single line, mostly. Asset URLs are rewritten to local `/css`, `/js`, `/rive`, `/gl` |
| `css/lando-offbrand.shared.b89f36bcb.css` | **Active** Webflow stylesheet |
| `css/lando-offbrand.shared.4f53262f0.css` | Older stylesheet. Only referenced inside an HTML comment, so unused |
| `js/lando.gold-v3.js` | **Active** main OFF+BRAND bundle (about 1.3 MB, minified): Rive, Three.js/WebGL, Lenis smooth scroll, GSAP/ScrollTrigger, preloader |
| `js/lando.offbrand.js` | "Production (No Gold)" variant. Commented out in `index.html` |
| `js/lando-by-OFF-BRAND.js` | Older bundle. Commented out, and still contains **unpatched** `assets.itsoffbrand.io` URLs |
| `js/transitions-rive-isolate.js` | Page-transition Rive runtime. Loaded **without defer** |
| `js/lando-offbrand.schunk.js`, `js/lando-offbrand.main.js` | Webflow webpack chunks (tram.js, Webflow runtime) |
| `rive/*.riv` | 8 Rive animation files |
| `gl/` | WebGL assets: `models/*.glb`, `textures/**` (KTX2 + WebP), `hdri/*.hdr`, MSDF `fonts/`, `basis/` and `draco/` decoders (wasm) |

## How the page works

- **Script order** (in `index.html` `<head>`/end of body): `lando.gold-v3.js` (defer), then `transitions-rive-isolate.js`, jQuery 3.5.1 (local copy, `assets/vendor/jquery-3.5.1.min.js`), then the Webflow chunks.
- **Rive** elements are declared in HTML with `data-rive-file` (`btn-ui`, `circuits`, `phrases`, `reef`, `signature`), plus `data-rive-artboard`, `data-rive-state-machine`, `data-rive-fit`, `data-rive-input`, `data-rive-hover`, `data-rive-scrolltrigger*` and `data-btn-rive-*`. The bundle resolves them against the base path `"/rive/"`. `rive.wasm` is served locally from `assets/vendor/rive.wasm` (the bundle's `f.wasmURL` was patched from its unpkg.com address).
- **WebGL** mounts on `data-gl="head" | "carousel" | "background"` (and `data-gl-change-track`). Its asset base is `vQ="/gl"` inside `lando.gold-v3.js`. It chooses `webp` textures when the viewport is over 991px wide and `ktx2` otherwise, so **both texture sets must stay in place**. Runtime state is exposed on `window.landoGL`, and the Lenis instance on `window.lenis`.
- **External dependencies**: everything that used to come from Lando's Webflow CDN (`cdn.prod.website-files.com`) is now copied into `assets/cdn/` and referenced locally from `index.html` and both stylesheets (the Mona Sans font was renamed to `assets/cdn/MonaSans-VariableFont.woff2`, because a comma in its name broke loading). jQuery and `rive.wasm` are in `assets/vendor/`, so the site makes no requests to outside servers. Both used to come from CloudFront and unpkg, which took 9 to 18 s here and held the loading screen for about 14 s; keep them local.

## Local patches already applied (see README)

- OFF+BRAND CDN URLs are rewritten to `/rive/` and `/gl/` in `lando.gold-v3.js`.
- The preloader auto-dismiss in `lando.gold-v3.js` is `setTimeout(()=>{H$()},1200)` (originally 1000 ms, later 3500 ms, now 1200 ms for the portfolio). Clicking the "Load Rishabh" pill dismisses it.
- Hero head textures load as WebP on every screen size; see "Hero head" below.
- SRI `integrity` attributes are removed from tags whose files were modified.
- Klaviyo and iubenda are commented out.

## Known gotchas

- `js/transitions-rive-isolate.js` still hardcodes `https://assets.itsoffbrand.io/lando/rive/page-transition.riv` (variable `lr`). The local `rive/page-transition.riv` is **not** used unless that URL is patched to `/rive/`.
- The Webflow Google Tag snippets (Lando's GA ID `G-P8L2KTXDN0` and the `/avljl2rk…` first-party tag path) have been **removed**. They caused the old "Unexpected token '<'" console error and would have reported visits to Lando's analytics. Add your own analytics only if you want it.
- Because of `--single`, **any missing asset returns `index.html` with status 200** instead of a 404. A broken `.riv`/`.glb`/`.ktx2` path then shows up as a parse or decode error, not a 404. Check the Network tab for unexpected `text/html` responses.
- The JS bundles are minified and use mangled names (`vQ`, `H$`, `lr`, …), which change between bundle versions. Find things by searching for string literals (URLs, file names, `data-*` attribute names), not identifiers.
- Edit the bundles with small, exact string replacements. Never reformat or prettify them in place. README notes that `*.bak*` backups are gitignored, so making a backup before patching is the established habit.
- The folder is a git repo, pushed to public GitHub (see "How to update content later" › Git). `.idea/` is JetBrains project metadata and is gitignored.

## Portfolio customisation: hero head and helmet

This copy is being turned into Rishabh Chaudhary's personal portfolio. The home-page hero is a WebGL "2.5D head": a photo drawn on a plane that is displaced by a depth map, with a 3D helmet model revealed under a trailing cursor blob.

### Hero head (done: Rishabh's photo)

Textures are in `gl/textures/head/webp/`. **Lando's originals are backed up** in `gl/textures/head-lando-original/` (both `webp/` and `ktx2/`).

| File | Size | What it is |
|---|---|---|
| `diffuse.webp` | 2048² | The photo, opaque, on white |
| `alpha.webp` | 2048² | Silhouette: white = person, black = background (no alpha channel) |
| `depth.webp` | 512² | Greyscale, brighter = nearer, background 0. The subject is mapped to roughly 51–190 to match Lando's range (material `displacementScale: 0.25`) |
| `normal.webp` | 2048² | Tangent-space normal map from the depth gradient, plus fine detail from photo luminance. Its sign convention was learned from Lando's depth/normal pair, and both signs came out +1 |
| `shadow.webp`, `shadow-softer-edit.webp` | 2549² | The photo with its alpha, upscaled; the softer one has a feathered (blurred) edge |

How they were made (scripts are in `tools/hero-head/`; see its README):
1. **Source photo:** front-facing, head and shoulders centred, transparent PNG at 2048², saved in the project parent folder as `Indian Man in Beige Textured Jacket (1).png`.
2. **Align to Lando's framing**, so the 3D helmet still fits the head: scale 0.916 about the eyes, mapping source (1021, 964) to (1018, 970). The gap left at the bottom is filled with a mirrored strip of the sweater.
3. **Depth:** `onnx-community/depth-anything-v2-small` through `@huggingface/transformers` v3 in Node, run on the aligned photo at 1024² over grey. Decode images in headless Chrome and pass a `RawImage`, because `sharp` fails to load on this machine. Then remap to Lando's percentile range and multiply by the alpha.
4. **Build the other maps** from the aligned photo and the depth, using a canvas in headless Chrome.

To use a **new photo**, repeat steps 1–4 and overwrite the six files above. To go back to Lando, copy `head-lando-original/webp/*` over `head/webp/`.

**Mobile patch:** below 992px the bundle loads `.ktx2` textures, and there are no KTX2 versions of the new head. `customKtx2TextureLoader` in `js/lando.gold-v3.js` is patched to start with `if(A.includes("/textures/head/"))return this.customTextureLoader(A.replace(/ktx2/g,"webp"),Q);`, so head textures always load as WebP. The `ktx2/` files in `head/` are still Lando's but unused. Backup: `js/lando.gold-v3.js.bak-before-myhead`.

### Helmet (still Lando's, to change later)

On hover the bundle reveals the 3D helmet in the head's place. Its files:

| Path | What it is |
|---|---|
| `gl/models/helmet-21.glb` | The 3D helmet model (shape and UVs). Loaded as `models.helmet` |
| `gl/textures/helmet/webp/gold/Norris_Helmet_mat_BaseColor.webp` (+ `ktx2/gold/…ktx2`) | **The helmet's paint design.** Used as `diffuseLime`, `diffuseDark`, `diffuseGrid` and `diffuseGoogle` |
| `gl/textures/glass/webp/Norris_Glass_mat_BaseColor.webp` | Visor and the logo strip above it (McLaren, Tezos, Android, Bell) |
| `gl/textures/helmet/webp/disco/Norris_Helmet_mat_BaseColor.webp` | Design for the "disco" easter-egg mode |
| `gl/textures/helmet/webp/Norris_Helmet_mat_Normal.webp`, `.../Roughness`, `.../Metallic` | Surface detail (normal is always WebP; roughness and metallic switch between `webp` and `ktx2`) |

How to change the helmet:
- **New paint design, same helmet shape:** use `tools/helmet/` (see its README). You draw the design as seen from the front, and `bake.js` projects it onto the UV texture using a measured map (`map.bin`). A lime and dark RC/lion design was built this way and then reverted at the user's request (December 2026). Backups of Lando's originals are in `gl/textures/helmet-lando-original/` and `gl/textures/glass-lando-original/`.
- **Mobile:** the helmet BaseColor, Roughness, Metallic and the glass also switch to `.ktx2` below 992px. Either re-encode KTX2 (Basis Universal, e.g. KTX-Software `toktx`) or extend the mobile patch condition to them as well.
- **Different helmet model:** replace `gl/models/helmet-21.glb` with a GLB of matching scale, orientation and origin (the bundle scales it by about 6.9 and expects it centred on the head). This is much harder; expect to tune it.
- **Do not publish real drivers' or sponsors' designs** (names, numbers, team logos) on the portfolio.
- **Test with a GPU-backed headless Chrome**: launch with `--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist`. With software rendering (swiftshader) the head and helmet are not drawn at all, and the preloader takes 15–20 s instead of about 4 s.

## Portfolio customisation: the rest of the home page (December 2026)

Every `index.html` change has a `index.html.bak-before-*` backup.

| Area | Where | Notes |
|---|---|---|
| Marquee under "Message from Rishabh" | `carouselScene` `TEXT_TOP` and `TEXT_BOTTOM` in `js/lando.gold-v3.js` | WebGL text, not HTML |
| Photo wall (10 photos) | `img[data-event-slot="1..10"]` | Shows `img/event/placeholder/N.svg` (sarcastic cards, regenerated with `img/event/placeholder/make.js`). If `img/event/N.(webp|jpg|jpeg|png)` exists, a small inline script swaps it in and centre-crops it to the slot. See `img/event/README.txt` |
| "On track / off track" pair | `img/otot/helmet.webp`, `img/otot/head.webp` | Cut-outs (transparent) of the user's photos, cropped to 1440:3425 |
| Statement after it | `section.rc-statement-2` | Random engineer quote on each load (list in the inline script marked "random quote on every load"; `<b>` = lime words). Replaced Lando's large helmet photo |
| Leadership lettering | `img/rc-together.svg` | "Together" in Brush Script as outlines (`opentype.js`), with a left-to-right clip reveal. Replaced Lando's `phrases`/`collabs` Rive |
| Footer photo | `img/footer/helmet.webp` (alternative: `img/footer/me.webp`) | Cut-out fitted to the original 1439×1177 frame; the `<img>` uses `object-fit: fill`, so keep that aspect |
| Menu overlay images | `img/menu/1..5.svg` (from `img/menu/make.js`) | One per menu link, shown on hover |
| Loading-screen progress line | `.rc-progress` under the RC in `.transition-w`; script `#rc-progress` | Fills from loaded files (PerformanceObserver, `EXPECTED=120` requests) plus a slow time-based creep, capped at 98% until the bundle starts the exit (`rc-out` class), then 100%. The CSS shine keeps moving while the main thread is busy building the 3D scene. Raise `EXPECTED` if the page gains many more files |
| Menu links | inline script marked "menu links: close the menu, then scroll" | The menu stops Lenis until its close animation ends, so the script waits for `[data-nav-m]` to be `display:none` before `lenis.scrollTo`. The current-page link had `pointer-events:none`, which is overridden |
| Icons and link preview | `img/brand/` | favicon-32, icon-192, webclip-256, og-image.jpg (1200×630). `og:image` is a relative URL: change it to the absolute URL once the site has a domain |

Background removal for cut-outs uses `Xenova/modnet` through `@huggingface/transformers`, in the same way as the depth model.

## How to update content later (resume, text, links, photos)

All page text lives in `index.html` (one long line, so search for the exact words rather than scrolling). After any change, check it at `npm run dev`, then save it to GitHub (see "Git" below).

### Resume (the PDF)

- **The file:** `resume.pdf` in the project root. **All 6 resume buttons and links** (the top-right "Resume" button, the menu, the socials section and the footer) point to `/resume.pdf`, so **replacing this one file updates them all**. Keep the name exactly `resume.pdf` (lowercase), or else change every `href="/resume.pdf"` in `index.html`.
- **Steps:** copy the new PDF over `resume.pdf`, refresh the browser with Ctrl+Shift+R (browsers cache PDFs), click a Resume link to check it, then commit and push.
- The repo is **public**, so anything in the PDF (phone number, email) is public too. Git history keeps old versions even after you replace the file.
- **If the resume content changed** (new job, project, skill or role), the page text does not update by itself. Update the matching places from the table below.

### Where each piece of text lives

Search `index.html` for the quoted text to find it.

| What | Section in `index.html` | Notes |
|---|---|---|
| Name, title in browser tab, search/share text | `<title>`, `meta name="description"`, `og:title`, `og:description`, `twitter:description` in `<head>` | Keep the description under about 160 characters |
| Link-preview image | `img/brand/og-image.jpg` (1200×630) | Regenerate if your title changes; `og:image` should become an absolute URL once deployed |
| Hero "Currently" card | `section.home-hero`: "GDG", "president", "java backend developer" | Current role; appears twice (desktop and mobile) |
| Marquee "CODE IS MY RACETRACK…" | `TEXT_TOP` / `TEXT_BOTTOM` in `js/lando.gold-v3.js` | Not in the HTML. Back up the bundle, then do an exact text replace |
| Big statement "Building clean backends…" | first `div.impact-content-w.is-home` | `<strong>` words show in lime serif |
| Photo-wall captions and two quotes | `section.is-horizontal-track` | Photos: drop `1`–`10` into `img/event/` (see `img/event/README.txt`) |
| "Back end / Open source" panel | `section.is-otot-home` | Two short descriptions and arrow links |
| Rotating quote | `section.rc-statement-2` | Edit the quote list in its inline script |
| Tech stack (19 cards) | `section.home-helmets#skills` plus `img/stack/*.svg` | Cards come from `tools/cards/genstack.js`: edit the `stacks` list (name, logo file in `tools/cards/logos/`, hover code snippet), run `node tools/cards/genstack.js .` from the project root, then add or remove the matching card blocks in `index.html` |
| Featured project (HyperDrive) | `section.is-lando-exe#project` | Headline, paragraph, buttons, the 4 images and the sticker in `img/hyperdrive/`. The project URL appears 7 times: replace all of them |
| Leadership & community | `section.is-home-collabs#leadership` | Paragraph, "view on linkedin" button, the marquee words, `img/rc-together.svg` |
| Social cards (7) | `section.is-callout-socials` plus `img/social/*.svg` | From `tools/cards/gensocial.js` (icons in `tools/cards/social-dl/`); run `node tools/cards/gensocial.js img/social` |
| Footer | `section.is-footer#contact` | "Always building, always learning", links, skills marquee, `img/footer/helmet.webp` |
| Menu overlay | `div.nav-menu-w` (before `<main>`) | Links, social links, cards in `img/menu/` (`img/menu/make.js`) |

### Personal links (search and replace all copies)

| Link | Copies in `index.html` |
|---|---|
| `mailto:chaudharyrishabh008@gmail.com` | 5 |
| `linkedin.com/in/rishabhc286` | 6 |
| `github.com/rishabhc286` | 8 |
| `hyperdriveweb.vercel.app` | 7 |

Use a global find-and-replace so no copy is missed, then recount (for example `grep -o "github.com/rishabhc286" index.html | wc -l`).

### Photos

| Spot | File(s) |
|---|---|
| Hero 3D head | `gl/textures/head/webp/*`, rebuilt with `tools/hero-head/` (see "Hero head" above) |
| Photo wall | `img/event/1..10.(jpg|png|webp)` |
| Helmet and face pair | `img/otot/helmet.webp`, `img/otot/head.webp` (transparent cut-outs, 1440:3425 crop) |
| Footer | `img/footer/helmet.webp` (or `me.webp`), 1439×1177, transparent |
| Icons | `img/brand/` |

For cut-outs, remove the background (the `Xenova/modnet` model was used before), then crop to the sizes above, so layouts keep their shape.

### Git

The project is a git repo pushed to **public** GitHub: `https://github.com/rishabhc286/rishabh-s-portfolio` (branch `main`).

```bash
git add -A
git commit -m "Update resume"
git push
```

`.gitignore` keeps backups (`*.bak-*`), `t-before.html`, `gl/textures/*-lando-original/`, `tools/helmet/map.bin`, `node_modules/` and `.idea/` out of the repo. Keep making `*.bak-before-*` backups before big edits; they stay local.
