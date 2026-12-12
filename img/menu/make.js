// Menu overlay placeholder cards (one per menu link, shown on hover):  node img/menu/make.js
const fs = require('fs'), path = require('path');
const W = 736, H = 900;
const cards = [ // [link, big lines, small line]
  ['home', ['There\u2019s no place', 'like 127.0.0.1'], 'GET / 200 OK'],
  ['projects', ['Works on', 'my machine.'], 'ship it anyway'],
  ['skills', ['Skills', 'loading\u2026 99%'], 'the last 1% takes 90% of the time'],
  ['leadership', ['git blame:', 'me'], 'and I\u2019d do it again'],
  ['contact', ['Slide into', 'my inbox.'], 'politely.'],
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
cards.forEach(([name, big, small], i) => {
  const fs1 = 74, lh = fs1 * 1.12, block = big.length * lh, top = H / 2 - block / 2 + fs1 * 0.75;
  const lines = big.map((t, k) => `<text x="${W / 2}" y="${top + k * lh}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${fs1}" fill="#d4ff00">${esc(t)}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#2f3424"/>
<g fill="none" stroke="#3d4330" stroke-width="2.5">${[0.25, 0.5, 0.75].map((f, k) => `<ellipse cx="${W * (0.75 - k * 0.12)}" cy="${H * (0.2 + k * 0.28)}" rx="${W * f}" ry="${H * f * 0.45}"/>`).join('')}</g>
<text x="${W / 2}" y="${top - fs1 - 50}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="28" fill="#dde1d2" opacity="0.6">/${name}</text>
${lines}
<text x="${W / 2}" y="${top + block + 30}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="26" fill="#dde1d2" opacity="0.75">${esc(small)}</text>
</svg>`;
  fs.writeFileSync(path.join(__dirname, `${i + 1}.svg`), svg);
});
console.log('wrote', cards.length);
