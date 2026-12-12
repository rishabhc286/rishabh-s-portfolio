// Robust screen -> helmet-texture mapping with Gray-code stripe renders (9 bits per axis) + white/black references.
// Output: map.bin = Float32 pairs (u, v) in texel units per screen pixel of the 840x900 crop at DPR 2; -1 = not the helmet texture.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const TEX = 'C:/Users/chaud/Downloads/lando-noris-main/lando-noris-main/gl/textures/helmet/webp/gold/Norris_Helmet_mat_BaseColor.webp';
const BITS = 9, N = 2048, STEP = N >> BITS; // 4 texels per code
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 900000, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const gen = await b.newPage(); await gen.setContent('<body></body>');
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  const patterns = [['white'], ['black']];
  for (const axis of ['u', 'v']) for (let k = 0; k < BITS; k++) patterns.push([axis, k]);
  const lum = [];
  for (const pat of patterns) {
    const png = await gen.evaluate((pat, N, STEP, BITS) => {
      const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
      if (pat[0] === 'white' || pat[0] === 'black') { x.fillStyle = pat[0] === 'white' ? '#fff' : '#000'; x.fillRect(0, 0, N, N); }
      else { x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff';
        for (let i = 0; i < N / STEP; i++) { const g = i ^ (i >> 1); if ((g >> (BITS - 1 - pat[1])) & 1) { if (pat[0] === 'u') x.fillRect(i * STEP, 0, STEP, N); else x.fillRect(0, i * STEP, N, STEP); } } }
      return c.toDataURL('image/png');
    }, pat, N, STEP, BITS);
    fs.writeFileSync(TEX, Buffer.from(png.split(',')[1], 'base64'));
    await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' }).catch(() => {});
    for (let i = 0; i < 120; i++) { await wait(400); const v = await p.evaluate(() => document.querySelector('.transition-w').style.visibility).catch(() => ''); if (v === 'hidden') break; }
    await wait(2000);
    const card = await p.evaluate(() => { const r = document.querySelector('[data-gl-helmet="hover"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(card[0], card[1]); await wait(3000);
    const shot = await p.screenshot({ clip: { x: 300, y: 0, width: 840, height: 900 }, encoding: 'base64' });
    await p.mouse.move(5, 5);
    // luminance per pixel, computed in the helper page
    const L = await gen.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; const o = new Uint8Array(c.width * c.height); for (let k = 0, j = 0; k < d.length; k += 4) o[j++] = (d[k] * 3 + d[k + 1] * 6 + d[k + 2]) / 10; return { w: c.width, h: c.height, b: btoa(String.fromCharCode.apply(null, o.subarray(0, 0))), arr: Array.from(o) }; }, shot);
    lum.push(Uint8Array.from(L.arr)); patterns.W = L.w; patterns.H = L.h;
    console.log('pattern', pat.join(':'), 'done');
  }
  const W = patterns.W, H = patterns.H, white = lum[0], black = lum[1];
  const map = new Float32Array(W * H * 2).fill(-1);
  let valid = 0;
  for (let i = 0; i < W * H; i++) {
    const wv = white[i], bv = black[i]; if (wv - bv < 45) continue;
    const thr = (wv + bv) / 2; const dec = [];
    for (const [ai, off] of [[0, 2], [1, 2 + BITS]]) { let g = 0; for (let k = 0; k < BITS; k++) g = (g << 1) | (lum[off + k][i] > thr ? 1 : 0); let n = g; for (let s = 1; s < BITS; s <<= 1) n ^= n >> s; dec[ai] = (n + 0.5) * STEP; }
    map[i * 2] = dec[0]; map[i * 2 + 1] = dec[1]; valid++;
  }
  fs.writeFileSync(path.join(__dirname, 'map.bin'), Buffer.from(map.buffer));
  fs.writeFileSync(path.join(__dirname, 'map.json'), JSON.stringify({ W, H }));
  console.log('valid pixels', valid, 'of', W * H);
  await b.close();
})();
