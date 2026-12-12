// Align the photo into Lando's 2048 frame: scale 0.916 about the eyes, extend shoulders to the bottom edge.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage(); await p.setViewport({ width: 1200, height: 600 });
  await p.setContent('<body style="margin:0;display:flex;background:#888"></body>');
  const src = 'data:image/png;base64,' + fs.readFileSync(__dirname + '/face.png').toString('base64');
  const lando = 'data:image/webp;base64,' + fs.readFileSync(process.argv[2]).toString('base64');
  const r = await p.evaluate(async (src, lando) => {
    const ld = (u) => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
    const [im, li] = await Promise.all([ld(src), ld(lando)]);
    const N = 2048, S = 0.916, CX = 1021, CY = 964, TX = 1018, TY = 970;
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    const dx = TX - CX * S, dy = TY - CY * S, dw = N * S;
    x.drawImage(im, dx, dy, dw, dw);
    // extend the bottom rows down to the frame edge so the shoulders don't end mid-air
    const bottom = dy + dw, gap = N - bottom + 2; x.save(); x.translate(0, 2 * bottom - 2); x.scale(1, -1); x.drawImage(im, 0, N - gap / S, N, gap / S, dx, bottom - 2 - gap, dw, gap); x.restore();
    // comparison: Lando and the aligned photo side by side, plus an onion overlay
    const show = (draw) => { const k = document.createElement('canvas'); k.width = k.height = 380; k.style.margin = '6px'; const kx = k.getContext('2d'); kx.fillStyle = '#f3f3ee'; kx.fillRect(0, 0, 380, 380); draw(kx); document.body.appendChild(k); };
    show((k) => k.drawImage(li, 0, 0, 380, 380));
    show((k) => k.drawImage(c, 0, 0, 380, 380));
    show((k) => { k.drawImage(li, 0, 0, 380, 380); k.globalAlpha = .55; k.drawImage(c, 0, 0, 380, 380); });
    return c.toDataURL('image/png');
  }, src, lando);
  fs.writeFileSync(__dirname + '/aligned.png', Buffer.from(r.split(',')[1], 'base64'));
  await p.screenshot({ path: process.argv[3] }); await b.close();
})();
