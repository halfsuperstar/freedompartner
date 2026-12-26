// Cover art. The template's pictures are demo placeholders, so each issue gets a drawn cover in the template's ink, blue and red.
// A story, paper or video with its own "image" uses that instead.
const INK = '#171C26', BLUE = '#1E64ED', RED = '#E21A1A', PALE = '#DCE3EF', WHITE = '#F9F9FA', SLATE = '#2C3648';

const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const SCHEMES = [
  { bg: INK, a: BLUE, b: RED, c: WHITE, d: SLATE },
  { bg: BLUE, a: INK, b: WHITE, c: RED, d: '#4A83F2' },
  { bg: PALE, a: INK, b: BLUE, c: RED, d: '#C3CEE0' },
  { bg: '#B9141A', a: INK, b: WHITE, c: PALE, d: '#CC3A3F' }
];
const rings = (x, y, n, step, col, w) => Array.from({ length: n }, (_, i) => `<circle cx="${x}" cy="${y}" r="${(i + 1) * step}" fill="none" stroke="${col}" stroke-width="${w}"/>`).join('');
const star = (x, y, r, col) => { let p = ''; for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .4 : r, a = Math.PI * i / 5 - Math.PI / 2; p += `${(x + k * Math.cos(a)).toFixed(1)},${(y + k * Math.sin(a)).toFixed(1)} `; } return `<polygon points="${p}" fill="${col}"/>`; };

const M = {
  energy: s => `<rect y="190" width="360" height="90" fill="${s.d}"/>${rings(180, 190, 5, 34, s.d, 6)}<circle cx="180" cy="190" r="62" fill="${s.b}"/><rect y="190" width="360" height="90" fill="${s.a}"/><path d="M0 222h360M0 248h360" stroke="${s.d}" stroke-width="5"/>`,
  money: s => [60, 104, 88, 150, 196].map((h, i) => `<rect x="${32 + i * 62}" y="${250 - h}" width="46" height="${h + 40}" fill="${[s.d, s.a, s.d, s.a, s.b][i]}"/>`).join('') + `<path d="M40 150 118 112l62 22 118-98" fill="none" stroke="${s.c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  health: s => `<circle cx="180" cy="130" r="112" fill="${s.d}"/><path d="M148 50h64v48h48v64h-48v48h-64v-48h-48V98h48Z" fill="${s.b}"/><path d="M0 132h118l18-36 30 74 24-52 12 14h158" fill="none" stroke="${s.c}" stroke-width="7" stroke-linejoin="round"/>`,
  school: s => `<path d="M180 78C140 48 84 44 36 58v150c48-14 104-10 144 20Z" fill="${s.a}"/><path d="M180 78c40-30 96-34 144-20v150c-48-14-104-10-144 20Z" fill="${s.b}"/><path d="M64 96c32-6 62-2 88 12M64 128c32-6 62-2 88 12M208 108c26-14 56-18 88-12M208 140c26-14 56-18 88-12" fill="none" stroke="${s.d}" stroke-width="6" stroke-linecap="round"/>${star(180, 36, 20, s.c)}`,
  capitol: s => `<path d="M180 24 320 92H40Z" fill="${s.b}"/><rect x="40" y="100" width="280" height="16" fill="${s.a}"/>${[62, 122, 182, 242].map(x => `<rect x="${x}" y="124" width="36" height="92" fill="${s.a}"/>`).join('')}<rect x="34" y="224" width="292" height="18" fill="${s.b}"/><rect x="14" y="248" width="332" height="40" fill="${s.d}"/>${star(180, 70, 15, s.c)}`,
  speech: s => `<path d="M46 44h176a24 24 0 0 1 24 24v74a24 24 0 0 1-24 24H118l-44 40v-40H46a24 24 0 0 1-24-24V68a24 24 0 0 1 24-24Z" fill="${s.a}"/><path d="M166 104h148a24 24 0 0 1 24 24v62a24 24 0 0 1-24 24h-14v36l-40-36h-94a24 24 0 0 1-24-24v-62a24 24 0 0 1 24-24Z" fill="${s.b}"/><path d="M176 144h122M176 174h78" stroke="${s.d}" stroke-width="9" stroke-linecap="round"/>`,
  border: s => `<circle cx="262" cy="84" r="46" fill="${s.b}"/><path d="M0 180 90 110l70 56 60-44 140 96v70H0Z" fill="${s.d}"/><path d="M0 230c90-50 180 30 360-34v90H0Z" fill="${s.a}"/><path d="M178 288c-10-40 34-46 8-84" fill="none" stroke="${s.c}" stroke-width="9" stroke-linecap="round"/>`,
  justice: s => `<rect x="173" y="44" width="14" height="184" fill="${s.b}"/><rect x="112" y="228" width="136" height="18" fill="${s.b}"/><path d="M70 74h220" stroke="${s.b}" stroke-width="12" stroke-linecap="round"/><path d="M70 74 30 158h80ZM290 74l-40 84h80Z" fill="none" stroke="${s.c}" stroke-width="5" stroke-linejoin="round"/><path d="M22 158h96a48 40 0 0 1-96 0ZM242 158h96a48 40 0 0 1-96 0Z" fill="${s.a}"/>`,
  tech: s => { const p = [[60, 60], [180, 40], [300, 76], [92, 160], [206, 136], [310, 190], [150, 230]]; const e = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [2, 5], [4, 5], [3, 6], [4, 6]]; return e.map(([a, b]) => `<path d="M${p[a]}L${p[b]}" stroke="${s.d}" stroke-width="7"/>`).join('') + p.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${i === 4 ? 34 : 18}" fill="${i === 4 ? s.b : i % 3 ? s.a : s.c}"/>`).join(''); },
  trade: s => `<path d="M0 214h360v70H0Z" fill="${s.d}"/><path d="M34 170h292l-34 54H70Z" fill="${s.a}"/>${[[78, 122, s.b], [142, 122, s.c], [206, 122, s.b], [110, 78, s.c], [174, 78, s.b], [142, 34, s.a]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="58" height="40" fill="${c}"/>`).join('')}<path d="M0 246c30-14 60 14 90 0s60 14 90 0 60 14 90 0 60 14 90 0" fill="none" stroke="${s.a}" stroke-width="6"/>`,
  people: s => `<path d="M0 288V210c40-30 90-30 120 0 34-40 86-40 120 0 30-30 80-30 120 0v78Z" fill="${s.a}"/>${[[60, 158, 30, s.d], [180, 138, 38, s.b], [300, 158, 30, s.d], [120, 186, 22, s.c], [240, 186, 22, s.c]].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}<path d="M40 60h280M80 30h200" stroke="${s.d}" stroke-width="10" stroke-linecap="round"/>`,
  shield: s => `<path d="M180 22 70 62v78c0 62 44 102 110 126 66-24 110-64 110-126V62Z" fill="${s.a}"/><path d="M180 22v244C114 242 70 202 70 140V62Z" fill="${s.d}"/><path d="m126 140 40 40 74-82" fill="none" stroke="${s.b}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`,
  flag: s => `${[0, 1, 2, 3, 4, 5].map(i => `<path d="M0 ${64 + i * 44}c90-34 180 34 360 0" fill="none" stroke="${i % 2 ? s.b : s.d}" stroke-width="20"/>`).join('')}<circle cx="84" cy="88" r="58" fill="${s.a}"/>${star(84, 88, 38, s.c)}`
};
const MATCH = [
  [/foreign policy|war|defense|veteran/, 'shield'], [/field skills|voter|canvass/, 'people'],
  [/energ|climate|oil|gas|grid|permit|environment/, 'energy'], [/health|medic|care|drug|hospital/, 'health'],
  [/educat|school|student|college|learn/, 'school'], [/speech|first amend|expression|censor|press|donor|priva/, 'speech'],
  [/immigra|border|dreamer|asylum/, 'border'], [/justice|crime|police|sentenc|prison|court/, 'justice'],
  [/tech|ai\b|artificial|internet|innovat|data|antitrust/, 'tech'], [/trade|tariff|import|export/, 'trade'],
  [/tax|spend|budget|debt|econom|inflat|business|jobs|labor|work|housing|welfare|poverty|corporate/, 'money'],
  [/regulat|government|congress|agenc|constitution|state|federal|elect/, 'capitol'],
  [/secur|assess|safety/, 'shield'], [/event|volunteer|people|training|community|grassroots/, 'people']
];
const img = (image, alt) => `<img class="cover" src="${image.replace(/&/g, '&amp;').replace(/"/g, '%22')}" alt="${String(alt).replace(/[<>"&]/g, '')}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
export function cover({ seed = '', topic = '', image = '', alt = '' } = {}) {
  const t = String(topic).toLowerCase(), m = (MATCH.find(([r]) => r.test(t)) || [0, 'flag'])[1];
  const s = SCHEMES[hash(seed || t) % SCHEMES.length];
  const art = `<svg class="cover" viewBox="0 0 360 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="280" fill="${s.bg}"/>${M[m](s)}</svg>`;
  if (/^images\//.test(image)) return img(image, alt);
  // A photo from another site sits on top of the drawing, so if it can't load the drawing shows instead (see app.js).
  return /^https:\/\//.test(image) ? `${art}${img(image, alt)}` : art;
}
