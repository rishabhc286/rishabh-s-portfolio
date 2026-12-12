// Generates the 7 "On Socials" cards as 400x700 SVGs (card ratio 267:467).
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const DL = path.join(__dirname, 'social-dl');
const LOGOS = path.join(__dirname, 'logos');
const iconPath = (f) => fs.readFileSync(f, 'utf8').match(/<path d="([^"]+)"/)[1];
const inner = (f) => { const s = fs.readFileSync(f, 'utf8'); return { vb: s.match(/viewBox="([^"]+)"/)[1], body: s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '') }; };

const W = 400, H = 700;
const LIME = '#D2FF00', INK = '#F4F4ED', MUTE = '#7E8270', BG = '#16180F', CREAM = '#F4F4ED', DARK = '#16180F';
const SANS = "'Arial Black','Helvetica Neue',Arial,sans-serif";
const BODY = "'Helvetica Neue',Arial,sans-serif";
const MONO = "Consolas,'JetBrains Mono',Menlo,monospace";
const SERIF = "Georgia,'Times New Roman',serif";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const wrap = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="${bg}"/>
${body}
</svg>`;
// Small pill at top: "@handle" style label
const pill = (x, y, text, fg, bg) => { const w = text.length * 8.6 + 32; return `<rect x="${x}" y="${y}" width="${w}" height="34" rx="17" fill="${bg}"/><text x="${x + 16}" y="${y + 22.5}" font-family="${MONO}" font-size="14" fill="${fg}">${esc(text)}</text>`; };
const big = (x, y, lines, size, fill, family = SANS, weight = 900, ls = -1) => lines.map((l, i) => `<text x="${x}" y="${y + i * size * 0.98}" font-family="${family}" font-weight="${weight}" font-size="${size}" letter-spacing="${ls}" fill="${fill}">${esc(l)}</text>`).join('');
const small = (x, y, lines, size, fill, family = BODY, lh = 1.4) => lines.map((l, i) => `<text x="${x}" y="${y + i * size * lh}" font-family="${family}" font-size="${size}" fill="${fill}">${esc(l)}</text>`).join('');
const arrow = (x, y, fg, bg) => `<circle cx="${x}" cy="${y}" r="26" fill="${bg}"/><path d="M${x - 8} ${y + 8}L${x + 8} ${y - 8}M${x - 5} ${y - 8}H${x + 8}V${y + 5}" stroke="${fg}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

const cards = {};

// 1. Resume / Email — lime card
cards['resume'] = wrap(LIME, `
${pill(32, 36, 'open to work', DARK, 'rgba(22,24,15,.1)')}
${big(32, 300, ['LET’S', 'BUILD', 'SOMETHING.'], 50, DARK)}
${small(32, 500, ['Java Backend Developer roles,', 'internships and open-source', 'collaborations.'], 18, DARK)}
<line x1="32" x2="368" y1="590" y2="590" stroke="${DARK}" stroke-opacity=".25"/>
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${DARK}">RESUME</text>
${arrow(342, 640, LIME, DARK)}`);

// 2. LinkedIn — cream card
const li = iconPath(path.join(DL, 'linkedin.svg'));
cards['linkedin'] = wrap(CREAM, `
<g transform="translate(32 36) scale(2.4)"><path d="${li}" fill="#0A66C2"/></g>
${pill(228, 44, '/rishabhc286', DARK, 'rgba(22,24,15,.07)')}
${big(32, 270, ['RISHABH', 'CHAUDHARY'], 44, DARK)}
${small(32, 345, ['Java Backend Developer', 'CSE @ GLA University'], 18, '#3A3E2E')}
<rect x="32" y="430" width="336" height="120" rx="20" fill="${DARK}"/>
${small(56, 474, ['Lead Organizer (President)'], 17, LIME)}
${small(56, 506, ['GDG On Campus GLA University'], 15, INK)}
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${DARK}">LINKEDIN</text>
${arrow(342, 640, LIME, DARK)}`);

// 3. HyperDrive — image card is built from the site capture (see below), so no SVG here.

// 4. GitHub — centre card, dark with contribution-style grid (decorative)
const gh = iconPath(path.join(DL, 'github.svg'));
let grid = '';
let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const shades = ['#262A1C', '#3E4A12', '#7A9500', '#A8CC00', LIME];
for (let c = 0; c < 12; c++) for (let r = 0; r < 7; r++) {
  const v = rnd(); const k = v < .28 ? 0 : v < .5 ? 1 : v < .72 ? 2 : v < .88 ? 3 : 4;
  grid += `<rect x="${32 + c * 28.5}" y="${330 + r * 28.5}" width="23" height="23" rx="5" fill="${shades[k]}"/>`;
}
cards['github'] = wrap(BG, `
<g transform="translate(32 36) scale(2.4)"><path d="${gh}" fill="${INK}"/></g>
${pill(232, 44, '@rishabhc286', LIME, 'rgba(210,255,0,.1)')}
${big(32, 200, ['SHIPPING', 'IN PUBLIC'], 50, INK)}
${small(32, 290, ['Spring Boot APIs · HyperDrive · open source'], 15, MUTE)}
${grid}
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${LIME}">GITHUB</text>
${arrow(342, 640, DARK, LIME)}`);

// 5. GDG On Campus — cream card with Google-colour bars
const gcol = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
const bars = gcol.map((c, i) => `<rect x="${32 + i * 86}" y="36" width="76" height="14" rx="7" fill="${c}"/>`).join('');
const teams = ['Design', 'PR', 'Content', 'Data', 'ML', 'Android', 'Open Source'];
let tx = 32, ty = 430, chips = '';
teams.forEach((t) => { const w = t.length * 9.4 + 28; if (tx + w > 368) { tx = 32; ty += 46; } chips += `<rect x="${tx}" y="${ty}" width="${w}" height="36" rx="18" fill="none" stroke="${DARK}" stroke-opacity=".35"/><text x="${tx + 14}" y="${ty + 23.5}" font-family="${BODY}" font-size="15" fill="${DARK}">${t}</text>`; tx += w + 8; });
cards['gdg'] = wrap(CREAM, `
${bars}
${small(32, 110, ['GDG On Campus · GLA University'], 16, '#3A3E2E', MONO)}
${big(32, 230, ['LEAD', 'ORGANIZER'], 47, DARK)}
<text x="32" y="345" font-family="${SERIF}" font-style="italic" font-size="34" fill="${DARK}">President</text>
${small(32, 400, ['Workshops, hackathons and dev sessions with:'], 15, '#3A3E2E')}
${chips}
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${DARK}">COMMUNITY</text>
${arrow(342, 640, LIME, DARK)}`);

// 6. Hacktoberfest — dark card, badge style
cards['hacktoberfest'] = wrap('#0F1109', `
${pill(32, 36, 'open source', LIME, 'rgba(210,255,0,.1)')}
<g transform="translate(200 250)">
  <circle r="118" fill="none" stroke="${LIME}" stroke-width="2" stroke-dasharray="4 8"/>
  <circle r="92" fill="${LIME}"/>
  <text y="-14" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="30" fill="${DARK}">SUPER</text>
  <text y="20" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="20" fill="${DARK}">CONTRIBUTOR</text>
  <text y="48" text-anchor="middle" font-family="${MONO}" font-size="14" fill="${DARK}">git push --pr</text>
</g>
${big(32, 460, ['HACKTOBER', 'FEST'], 50, INK)}
${small(32, 540, ['Pull requests and issue fixes', 'across open-source projects.'], 17, MUTE)}
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${LIME}">PULL REQUESTS</text>
${arrow(342, 640, DARK, LIME)}`);

// 7. Code card — Spring Boot controller
const sb = inner(path.join(LOGOS, 'springboot.svg'));
const code = [
  [['@RestController', '#D2FF00']],
  [['@RequestMapping', '#D2FF00'], ['(', INK], ['"/api/students"', '#F4D9A8'], [')', INK]],
  [['public class ', '#9FD8FF'], ['StudentController', INK], [' {', INK]],
  [],
  [['  @GetMapping', '#D2FF00'], ['(', INK], ['"/{id}"', '#F4D9A8'], [')', INK]],
  [['  public ', '#9FD8FF'], ['Student ', INK], ['get', '#FFB38A'], ['(', INK]],
  [['    @PathVariable ', '#D2FF00'], ['Long ', '#9FD8FF'], ['id', INK], [') {', INK]],
  [['    return ', '#9FD8FF'], ['service', INK]],
  [['      .', INK], ['findById', '#FFB38A'], ['(id);', INK]],
  [['  }', INK]],
  [['}', INK]],
];
const codeSvg = code.map((ln, i) => `<text x="32" y="${200 + i * 27}" font-family="${MONO}" font-size="16.5" xml:space="preserve">${ln.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join('')}</text>`).join('');
cards['code'] = wrap(BG, `
<circle cx="44" cy="52" r="7" fill="#E8435A"/><circle cx="66" cy="52" r="7" fill="#FCC624"/><circle cx="88" cy="52" r="7" fill="#6DB33F"/>
<text x="110" y="57" font-family="${MONO}" font-size="14" fill="${MUTE}">StudentController.java</text>
<line x1="0" x2="${W}" y1="92" y2="92" stroke="#2A2D20"/>
<svg x="230" y="360" width="200" height="200" viewBox="${sb.vb}" opacity=".08">${sb.body}</svg>
${codeSvg}
<text x="32" y="646" font-family="${SANS}" font-weight="900" font-size="20" fill="${LIME}">SPRING BOOT</text>
${arrow(342, 640, DARK, LIME)}`);

for (const [k, v] of Object.entries(cards)) fs.writeFileSync(path.join(OUT, k + '.svg'), v);
console.log(Object.keys(cards).join(', '));
