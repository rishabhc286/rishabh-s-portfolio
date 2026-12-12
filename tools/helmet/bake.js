// Bakes Rishabh's helmet: designs the front view in screen space, projects it into the helmet texture using the
// hue-coded captures (cap-u.png / cap-v.png), fills the rest with the base pattern, and repaints the visor strip.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const SITE = 'C:/Users/chaud/Downloads/lando-noris-main/lando-noris-main/gl/textures';
const OUT = process.argv[2] || path.join(DIR, 'out');
fs.mkdirSync(OUT, { recursive: true });
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');

const LIME = '#D2FF00', DARK = '#121410', OLIVE = '#262b17';
// Original geometric lion emblem (viewBox 0 0 1000 1000)
const mane = (() => { const pts = []; const n = 44; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; const r = i % 2 ? 318 : (i % 4 === 0 ? 470 : 425); pts.push((500 + r * Math.cos(a)).toFixed(1) + ',' + (500 + r * Math.sin(a)).toFixed(1)); } return pts.join(' '); })();
const LION = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
<polygon points="${mane}" fill="${LIME}"/>
<circle cx="500" cy="500" r="300" fill="${DARK}"/>
<polygon points="330,330 670,330 722,470 640,690 500,792 360,690 278,470" fill="${LIME}"/>
<polygon points="500,352 528,398 500,444 472,398" fill="${DARK}"/>
<polygon points="318,418 470,450 460,484 330,462" fill="${DARK}"/><polygon points="682,418 530,450 540,484 670,462" fill="${DARK}"/>
<polygon points="356,500 452,506 430,540 374,532" fill="${DARK}"/><polygon points="644,500 548,506 570,540 626,532" fill="${DARK}"/>
<path d="M470 476 L446 604 M530 476 L554 604" stroke="${DARK}" stroke-width="16" stroke-linecap="round"/>
<polygon points="428,598 572,598 542,652 458,652" fill="${DARK}"/>
<path d="M500 650 L500 716 M418 700 Q500 748 582 700" stroke="${DARK}" stroke-width="16" fill="none" stroke-linecap="round"/>
<g fill="${DARK}"><circle cx="402" cy="648" r="11"/><circle cx="386" cy="682" r="11"/><circle cx="424" cy="690" r="11"/><circle cx="598" cy="648" r="11"/><circle cx="614" cy="682" r="11"/><circle cx="576" cy="690" r="11"/></g>
</svg>`;
const MONO = (color, sw = 7.5) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 68" fill="none"><g transform="skewX(-12)" stroke="${color}" stroke-width="${sw}"><path d="M20 62V8h13.5a11.5 11.5 0 0 1 0 23H20M31 31l13 31"/><path d="M73 15.5a14 20 0 1 0 0 37"/></g></svg>`;

(async () => {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new", protocolTimeout: 900000 });
  const p = await b.newPage();
  const mapBuf = fs.readFileSync(path.join(DIR, "map.bin")); const { W: MW_, H: MH_ } = JSON.parse(fs.readFileSync(path.join(DIR, "map.json"), "utf8"));
  await p.setRequestInterception(true);
  p.on("request", (r) => { if (r.url().endsWith("/__map.bin")) r.respond({ status: 200, contentType: "application/octet-stream", body: mapBuf }); else r.continue(); });
  await p.goto("http://localhost:5173/__bake", { waitUntil: "domcontentloaded" }); await p.evaluate(() => { document.documentElement.innerHTML = "<body></body>"; });
  const res = await p.evaluate(async (MW_, MH_, glassSrc, LION, MONO_L, MONO_D, C) => {
    const ld = (u) => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
    const svg = (s) => ld("data:image/svg+xml;base64," + btoa(s));
    const [glass, lion, monoL] = await Promise.all([ld(glassSrc), svg(LION), svg(MONO_L)]);
    const cv = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const map = new Float32Array(await (await fetch("/__map.bin")).arrayBuffer());
    const W = MW_, H = MH_, N = 2048;
    // ---- 1. screen -> texel samples (skip outliers that disagree with their neighbours) ----
    const sx = new Float32Array(N * N), sy = new Float32Array(N * N), cnt = new Float32Array(N * N);
    let valid = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, u = map[i * 2], v = map[i * 2 + 1]; if (u < 0) continue;
      let agree = 0; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const j = i + o, uu = map[j * 2], vv = map[j * 2 + 1]; if (uu >= 0 && Math.abs(uu - u) < 24 && Math.abs(vv - v) < 24) agree++; }
      if (agree < 5) continue;
      const bu = Math.floor(u / 4) * 4, bv = Math.floor(v / 4) * 4; for (let oy = 0; oy < 4; oy++) for (let ox = 0; ox < 4; ox++) { const t = Math.min(N - 1, bv + oy) * N + Math.min(N - 1, bu + ox); sx[t] += x; sy[t] += y; cnt[t]++; } valid++;
    }
    for (let t = 0; t < N * N; t++) if (cnt[t]) { sx[t] /= cnt[t]; sy[t] /= cnt[t]; cnt[t] = 1; }
    // ---- 2. fill small holes by neighbour averaging (keeps the mapping smooth) ----
    for (let pass = 0; pass < 10; pass++) {
      const add = [];
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const t = y * N + x; if (cnt[t]) continue;
        let n = 0, ax = 0, ay = 0; for (const o of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) if (cnt[t + o] === 1) { n++; ax += sx[t + o]; ay += sy[t + o]; }
        if (n >= (pass < 6 ? 3 : 2)) add.push(t, ax / n, ay / n); }
      for (let i = 0; i < add.length; i += 3) { sx[add[i]] = add[i + 1]; sy[add[i]] = add[i + 2]; cnt[add[i]] = 1; }
    }

    // ---- 2b. smooth the mapping so edges are not blocky ----
    for (let pass = 0; pass < 3; pass++) { const nx = new Float32Array(sx), ny = new Float32Array(sy); const R = 3;
      for (let y = R; y < N - R; y++) for (let x = R; x < N - R; x++) { const t = y * N + x; if (!cnt[t]) continue; let n = 0, ax = 0, ay = 0;
        for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) { const q = t + oy * N + ox; if (cnt[q]) { n++; ax += sx[q]; ay += sy[q]; } }
        nx[t] = ax / n; ny[t] = ay / n; }
      sx.set(nx); sy.set(ny); }
    // ---- 3. front-view design (same pixel space as the captures) ----
    const des = cv(W, H); const dx = des.getContext('2d');
    // two racing stripes from the visor edge up over the crown, framing the lion
    dx.fillStyle = C.LIME;
    const stripe = (s) => { dx.save(); dx.translate(W / 2, 0); dx.scale(s, 1); dx.beginPath();
      dx.moveTo(300, 600); dx.bezierCurveTo(330, 420, 300, 250, 215, 60); dx.lineTo(160, 60); dx.bezierCurveTo(240, 250, 262, 420, 238, 600); dx.closePath(); dx.fill();
      dx.beginPath(); dx.moveTo(392, 600); dx.bezierCurveTo(420, 430, 395, 270, 315, 90); dx.lineTo(292, 96); dx.bezierCurveTo(365, 270, 388, 430, 362, 600); dx.closePath(); dx.fill(); dx.restore(); };
    stripe(1); stripe(-1);
    // lion on the forehead
    const LS = 520; dx.drawImage(lion, W / 2 - LS / 2, 95, LS, LS);
    // RC on the chin
    const MW = 300, MH = MW * 68 / 76; dx.drawImage(monoL, W / 2 - MW / 2 - 10, 1080, MW, MH);
    // lime rim along the bottom edge
    dx.fillRect(0, 1290, W, 140);

    // ---- 4. base texture in UV space: dark paint with topographic contour lines ----
    const tex = cv(N); const tx = tex.getContext('2d');
    const base = tx.createImageData(N, N); const bd = base.data;
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const D = hex(C.DARK), O = hex(C.OLIVE);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N;
      const f = Math.sin(u * 7.1 + Math.sin(v * 5.3) * 1.7) + Math.sin(v * 6.3 + Math.cos(u * 4.1) * 2.1) + 0.6 * Math.sin((u + v) * 11.7);
      const q = (f * 3.2) % 1, line = Math.abs(q < 0 ? q + 1 : q) < 0.06;
      const c = line ? O : D; const k = (y * N + x) * 4; bd[k] = c[0]; bd[k + 1] = c[1]; bd[k + 2] = c[2]; bd[k + 3] = 255;
    }
    // ---- 5. project the design onto mapped texels ----
    const dd = dx.getImageData(0, 0, W, H).data;
    const samp = (x, y) => { const x0 = Math.max(0, Math.min(W - 2, Math.floor(x))), y0 = Math.max(0, Math.min(H - 2, Math.floor(y))), fx = x - x0, fy = y - y0; const o = [0, 0, 0, 0];
      for (const [ox, oy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const k = ((y0 + oy) * W + x0 + ox) * 4; for (let i = 0; i < 4; i++) o[i] += dd[k + i] * w; } return o; };
    let painted = 0;
    for (let t = 0; t < N * N; t++) if (cnt[t]) { const s = samp(sx[t], sy[t]); const a = s[3] / 255; if (a <= 0) continue; const k = t * 4; for (let i = 0; i < 3; i++) bd[k + i] = bd[k + i] * (1 - a) + s[i] * a; painted++; }
    tx.putImageData(base, 0, 0);
    const helmetUrl = tex.toDataURL('image/webp', 0.92);

    // coverage preview (which texels are seen from the front)
    const cov = cv(512); const cx = cov.getContext('2d'); const ci = cx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const t = (y * 4) * N + x * 4; const k = (y * 512 + x) * 4; ci.data[k] = cnt[t] ? 210 : 40; ci.data[k + 1] = cnt[t] ? 255 : 40; ci.data[k + 2] = cnt[t] ? 0 : 40; ci.data[k + 3] = 255; }
    cx.putImageData(ci, 0, 0);

    // ---- 6. visor strip (glass texture): remove third-party logos, add name + RC ----
    const g = cv(N); const gx = g.getContext('2d'); gx.drawImage(glass, 0, 0, N, N);
    gx.fillStyle = '#0b0b0b'; gx.fillRect(250, 140, 1550, 105);     // whole logo band
    gx.beginPath(); gx.arc(985, 1640, 70, 0, 7); gx.fill();          // Bell sticker on the round part
    gx.fillStyle = C.LIME; gx.font = '900 62px "Arial Black", Arial, sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle';
    gx.fillText('RISHABH  CHAUDHARY', 1024, 194, 820);
    for (const mxp of [370, 1680]) gx.drawImage(monoL, mxp - 44, 160, 88, 79);
    const glassUrl = g.toDataURL('image/webp', 0.92);
    return { helmetUrl, glassUrl, designUrl: des.toDataURL('image/png'), covUrl: cov.toDataURL('image/png'), log: { W, H, valid, painted } };
  }, MW_, MH_,
     b64(path.join(SITE, 'glass-lando-original/webp/Norris_Glass_mat_BaseColor.webp'), 'image/webp'),
     LION, MONO(LIME), MONO(DARK), { LIME, DARK, OLIVE });
  const save = (name, url) => fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
  save('helmet-basecolor.webp', res.helmetUrl); save('glass-basecolor.webp', res.glassUrl); save('design-front.png', res.designUrl); save('coverage.png', res.covUrl);
  console.log(JSON.stringify(res.log));
  await b.close();
})();
