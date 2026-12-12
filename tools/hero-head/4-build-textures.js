// Builds the head texture set (webp) from aligned.png + depth.f32, calibrated against Lando's maps.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const ORIG = process.argv[2]; // original webp folder (read-only reference)
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 600000 });
  const p = await b.newPage(); await p.setContent('<body></body>');
  const depthRaw = fs.readFileSync(path.join(__dirname, 'depth.f32'));
  const { W: DW } = JSON.parse(fs.readFileSync(path.join(__dirname, 'depth.f32.json'), 'utf8'));
  const res = await p.evaluate(async (aligned, lDepth, lNormal, lAlpha, depthB64, DW) => {
    const ld = (u) => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
    const [A, LD, LN, LA] = await Promise.all([ld(aligned), ld(lDepth), ld(lNormal), ld(lAlpha)]);
    const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const px = (img, w, h = w) => { const c = cv(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    const out = {}, log = {};
    const N = 2048;

    // ---- alpha (from the cut-out) ----
    const aPix = px(A, N);
    { const c = cv(N); const x = c.getContext('2d'); const id = x.createImageData(N, N);
      for (let k = 0; k < aPix.length; k += 4) { const a = aPix[k + 3]; id.data[k] = id.data[k + 1] = id.data[k + 2] = a; id.data[k + 3] = 255; }
      x.putImageData(id, 0, 0); out.alpha = c.toDataURL('image/webp', 0.95); }

    // ---- diffuse: photo on white, opaque (alpha map does the cut-out, like the original) ----
    { const c = cv(N); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.drawImage(A, 0, 0); out.diffuse = c.toDataURL('image/webp', 0.92); }

    // ---- depth: model output (bigger = nearer) -> 512, remapped to Lando's subject range, background 0 ----
    const bin = atob(depthB64); const bytes = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    const dm = new Float32Array(bytes.buffer);
    const M = 512;
    const a512 = px(A, M); const ld512 = px(LD, M); const la512 = px(LA, M);
    const pct = (arr, q) => { const s = Float32Array.from(arr).sort(); return s[Math.floor(q * (s.length - 1))]; };
    const ours = [], theirs = [];
    const dAt = (x, y) => dm[Math.min(DW - 1, Math.floor(y * DW / M)) * DW + Math.min(DW - 1, Math.floor(x * DW / M))];
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const k = (y * M + x) * 4; if (a512[k + 3] > 200) ours.push(dAt(x, y)); if (la512[k] > 200) theirs.push(ld512[k]); }
    const o5 = pct(ours, .03), o98 = pct(ours, .995), t5 = pct(theirs, .03), t98 = pct(theirs, .995);
    log.depth = { ours: [o5, o98], lando: [t5, t98] };
    { const c = cv(M); const x = c.getContext('2d'); const id = x.createImageData(M, M);
      for (let y = 0; y < M; y++) for (let xx = 0; xx < M; xx++) { const k = (y * M + xx) * 4; let v = t5 + (dAt(xx, y) - o5) / (o98 - o5) * (t98 - t5); v = Math.max(0, Math.min(255, v)) * a512[k + 3] / 255; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255; }
      x.putImageData(id, 0, 0);
      // soften like the original (it is smooth), keep edges tied to the silhouette
      const s = cv(M); const sx = s.getContext('2d'); sx.filter = 'blur(1.5px)'; sx.drawImage(c, 0, 0);
      out.depth = s.toDataURL('image/webp', 0.95); out._depthCanvas = s.toDataURL('image/png'); }

    // ---- normal: learn the sign convention from Lando's own depth vs normal, then apply to ours ----
    const nl = px(LN, M), dl = ld512;
    let cx = 0, cy = 0;
    for (let y = 2; y < M - 2; y++) for (let x = 2; x < M - 2; x++) { const k = (y * M + x) * 4; if (la512[k] < 200) continue;
      const gx = dl[k + 4] - dl[k - 4], gy = dl[k + M * 4] - dl[k - M * 4];
      cx += gx * (nl[k] - 128); cy += gy * (nl[k + 1] - 128); }
    const sx = Math.sign(cx) || -1, sy = Math.sign(cy) || 1;
    log.normalSigns = { sx, sy, cx, cy };
    { const dImg = await ld(out._depthCanvas); const big = px(dImg, N); const lum = px(A, N);
      const c = cv(N); const x = c.getContext('2d'); const id = x.createImageData(N, N);
      const K = 38, KD = 1.6, G = 4; // overall form strength, fine-detail strength
      const L = (i) => (lum[i] * .3 + lum[i + 1] * .59 + lum[i + 2] * .11) * lum[i + 3] / 255;
      for (let y = G; y < N - G; y++) for (let xx = G; xx < N - G; xx++) { const k = (y * N + xx) * 4;
        const gx = (big[k + 4 * G] - big[k - 4 * G]) / (2 * G), gy = (big[k + N * 4 * G] - big[k - N * 4 * G]) / (2 * G);
        const lx = (L(k + 4) - L(k - 4)) / 2, ly = (L(k + N * 4) - L(k - N * 4)) / 2;
        let nx = (gx * K + lx * KD) / 255 * sx, ny = (gy * K + ly * KD) / 255 * sy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        id.data[k] = 128 + nx * 127; id.data[k + 1] = 128 + ny * 127; id.data[k + 2] = 128 + nz * 127; id.data[k + 3] = 255; }
      x.putImageData(id, 0, 0); out.normal = c.toDataURL('image/webp', 0.9); }

    // ---- shadows: the photo at 2549 with its alpha; softer-edit has a feathered edge ----
    const SN = 2549;
    { const c = cv(SN); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(A, 0, 0, SN, SN); out.shadow = c.toDataURL('image/webp', 0.9);
      const m = cv(SN); const mx = m.getContext('2d'); mx.filter = 'blur(6px)'; mx.drawImage(A, 0, 0, SN, SN);
      const s = cv(SN); const sx2 = s.getContext('2d'); sx2.drawImage(A, 0, 0, SN, SN); sx2.globalCompositeOperation = 'destination-in'; sx2.drawImage(m, 0, 0);
      out['shadow-softer-edit'] = s.toDataURL('image/webp', 0.9); }
    delete out._depthCanvas;
    return { out, log };
  }, b64(path.join(__dirname, 'aligned.png'), 'image/png'), b64(path.join(ORIG, 'depth.webp'), 'image/webp'), b64(path.join(ORIG, 'normal.webp'), 'image/webp'), b64(path.join(ORIG, 'alpha.webp'), 'image/webp'), depthRaw.toString('base64'), DW);
  for (const [k, v] of Object.entries(res.out)) { const buf = Buffer.from(v.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, k + '.webp'), buf); console.log(k, buf.length); }
  console.log(JSON.stringify(res.log));
  await b.close();
})();
