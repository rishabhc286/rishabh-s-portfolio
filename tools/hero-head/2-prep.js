// Decode aligned.png in Chrome -> raw RGB (1024, on neutral grey) for the depth model.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const p = await b.newPage(); await p.setContent('<body></body>');
  const src = 'data:image/png;base64,' + fs.readFileSync(__dirname + '/aligned.png').toString('base64');
  const arr = await p.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 1024); x.drawImage(i, 0, 0, 1024, 1024);
    const d = x.getImageData(0, 0, 1024, 1024).data; const o = new Array(1024 * 1024 * 3);
    for (let k = 0, j = 0; k < d.length; k += 4) { o[j++] = d[k]; o[j++] = d[k + 1]; o[j++] = d[k + 2]; }
    return o;
  }, src);
  fs.writeFileSync(__dirname + '/rgb1024.raw', Buffer.from(arr)); console.log('raw', arr.length);
  await b.close();
})();
