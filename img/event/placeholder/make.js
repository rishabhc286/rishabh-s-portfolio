// Regenerate the "no photo yet" cards:  node img/event/placeholder/make.js
const fs = require('fs'), path = require('path');
const W = 1440;
const slots = [ // [height, big line, small line]
  [1783, ['Photo', 'loading…'], 'since 2024'],
  [1444, ['404'], 'photo not found'],
  [1308, ['Imagine a', 'really cool', 'photo here.'], 'use your imagination'],
  [1371, ['git add', 'photo.jpg'], 'forgot to commit'],
  [1440, ['Trust me,', 'I was there.'], 'source: me'],
  [1801, ['Still', 'compiling…'], 'please wait'],
  [1440, ['Camera shy.', 'Code isn\u2019t.'], 'github.com/rishabhc286'],
  [1403, ['Team photo', 'pending.'], 'someone blinked'],
  [1307, ['Coming', 'soon\u2122'], 'no ETA, obviously'],
  [1308, ['// TODO:', 'add photo'], 'assigned to: me'],
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
slots.forEach(([H, big, small], i) => {
  // everything centred and kept inside the middle ~70%, because the site crops and slides the image inside its frame
  const fs1 = big.length > 2 ? 120 : 150, lh = fs1 * 1.08, block = big.length * lh;
  const top = H / 2 - block / 2 + fs1 * 0.75;
  const lines = big.map((t, k) => `<text x="${W / 2}" y="${top + k * lh}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${fs1}" fill="#d4ff00">${esc(t)}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#2f3424"/>
<g fill="none" stroke="#3d4330" stroke-width="3">${[0.2, 0.45, 0.7].map((f, k) => `<ellipse cx="${W * (0.8 - k * 0.1)}" cy="${H * (0.15 + k * 0.3)}" rx="${W * f}" ry="${H * f * 0.5}"/>`).join("")}</g>
<text x="${W / 2}" y="${top - fs1 - 70}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="52" fill="#dde1d2" opacity="0.6">IMG_${String(i + 1).padStart(2, "0")}.jpg</text>
${lines}
<text x="${W / 2}" y="${top + block + 40}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="56" fill="#dde1d2" opacity="0.75">${esc(small)}</text>
</svg>`;
  fs.writeFileSync(path.join(__dirname, `${i + 1}.svg`), svg);
});
console.log('wrote', slots.length);
