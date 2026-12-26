import { icon } from './icons.js';
import { cover } from './covers.js';
import { store } from './store.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slug = v => String(v ?? '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const safeUrl = u => /^https:\/\/[^\s"<>]+$/i.test(u || '') ? u : /^papers\/[\w .()-]+$/.test(u || '') ? encodeURI(u) : '';
export const paras = t => (Array.isArray(t) ? t : String(t || '').split(/\n{2,}/)).map(p => `<p>${esc(p)}</p>`).join('');
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Dates are local calendar days written YYYY-MM-DD.
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const day = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const isDate = s => /^\d{4}-\d\d-\d\d/.test(s || '');
export const nice = (s, o = { month: 'short', day: 'numeric' }) => isDate(s) ? day(s).toLocaleDateString('en-US', o) : '';
export const full = s => nice(s, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const ago = s => !isDate(s) ? '' : s.slice(0, 10) === iso() ? 'Today' : s.slice(0, 10) === addDays(iso(), -1) ? 'Yesterday' : nice(s, day(s).getFullYear() === new Date().getFullYear() ? undefined : { month: 'short', day: 'numeric', year: 'numeric' });
export const time = t => { if (!/^\d\d:\d\d$/.test(t || '')) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; };
export const readTime = (...t) => `${Math.max(1, Math.round(t.join(' ').split(/\s+/).length / 220))} min read`;

// Everything loaded from the data folder.
export const D = { issues: [], stories: [], papers: [], videos: [], events: [], questions: [], quizzes: [], decks: [], courses: [], contacts: {}, ideas: {}, planner: {}, prompt: {}, checklist: {}, assess: {} };
export const issue = id => D.issues.find(i => i.id === id);
export const issueName = id => issue(id)?.title || '';
export const shortName = id => issue(id)?.short || issueName(id);

// Building blocks from the template.
export const initials = s => String(s || '?').replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
export const search = (q = '', ph = 'Search', id = 'q') => `<label class="search">${icon('search')}<span class="vh">${esc(ph)}</span><input id="${id}" type="search" value="${esc(q)}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
export const card = c => `<a class="card" href="${c.href}"${c.ext ? ' target="_blank" rel="noopener"' : ''}><div class="pic">${cover(c.cover)}${c.tag ? `<b>${esc(c.tag)}</b>` : ''}</div><div class="body"><p class="meta">${(c.meta || []).filter(Boolean).map(m => `<span>${esc(m)}</span>`).join('')}</p><h3>${esc(c.title)}</h3>${c.src ? `<p class="src"><i aria-hidden="true">${esc(initials(c.src))}</i>${esc(c.src)}</p>` : ''}</div></a>`;
export const hero = (c, tag = 'h2') => `${c.href ? `<a class="hero" href="${esc(c.href)}"${c.ext ? ' target="_blank" rel="noopener"' : ''}>` : '<div class="hero">'}${cover(c.cover)}${c.tag ? `<span class="tag">${esc(c.tag)}</span>` : ''}<p class="by">${esc(c.by || '')}</p><${tag}>${esc(c.title)}</${tag}><p class="meta">${(c.meta || []).filter(Boolean).map(m => `<span>${esc(m)}</span>`).join('')}</p>${c.href ? '</a>' : '</div>'}`;
export const head = (t, href, big) => `<div class="head"><h2 class="${big ? 't20' : 't16'}">${esc(t)}</h2>${href ? `<a href="${href}">See All<span class="vh"> ${esc(t)}</span></a>` : ''}</div>`;
export const pills = (list, on, act, label) => `<div class="pills" role="group" aria-label="${esc(label)}">${list.map(([v, t]) => `<button class="pill" data-act="${act}" data-v="${esc(v)}" aria-pressed="${v === on}">${esc(t)}</button>`).join('')}</div>`;
export const item = (href, ic, title, sub, right = icon('next', 20)) => `<a class="item" href="${href}"><span class="ic">${icon(ic)}</span><div class="g"><h3>${esc(title)}</h3><p>${esc(sub)}</p></div>${right}</a>`;
export const empty = (ic, title, text, extra = '') => `<div class="empty"><span class="ic">${icon(ic)}</span><h3 class="t16">${esc(title)}</h3><p class="sub">${esc(text)}</p>${extra}</div>`;
export const back = (href, title, right = '') => `<div class="back"><a class="round" href="${href}" aria-label="Back">${icon('back')}</a><h1 class="t20">${esc(title)}</h1>${right}</div>`;
export const saved = () => store.shared ? '' : '<p class="note">Saved on this device only, for now.</p>';
// A row that opens to show more, so a long page starts short.
export const more = (title, html, open) => `<details class="more"${open ? ' open' : ''}><summary><h2 class="t16">${esc(title)}</h2>${icon('next', 20)}</summary><div class="s16">${html}</div></details>`;
export const steps = (n, of) => `<div class="s8"><p class="sub">${n} of ${of}</p><div class="bar" role="progressbar" aria-label="Step" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${of}"><i style="width:${100 * n / of}%"></i></div></div>`;
export const poc = id => {
  const c = D.contacts[id];
  return `<p class="deeper">To dive deeper, please contact your Policy POC on this issue.${c?.name ? ` <b>${esc(c.name)}</b>${/^[^\s@<>"]+@[^\s@<>"]+$/.test(c.email || '') ? `, <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}` : ''}</p>`;
};

let tt;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }
export function sheet(title, html) {
  const d = $('#sheet');
  d.innerHTML = `<div class="sheet"><div class="head"><h2 class="t20" id="sheet-title">${esc(title)}</h2><button class="round" data-act="close-sheet" aria-label="Close">${icon('close')}</button></div>${html}</div>`;
  if (!d.open) d.showModal();
}
export const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };
export async function copy(text, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { sheet('Copy this text', `<label class="f">Select all and copy<textarea class="line-in" rows="12" readonly>${esc(text)}</textarea></label>`); $('#sheet textarea').select(); }
}
export async function download(filename, text, type = 'text/plain') {
  try {
    if (window.claude?.use) {
      const d = await window.claude.use('downloads');
      if (!d) return copy(text, 'This preview can\'t save files, so the text was copied');
      await d.save({ filename, data: new Blob([text], { type }) });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch { toast('The file wasn\'t saved'); }
}
// Asks once before something is deleted.
export function confirmDelete(what, act, id) {
  sheet('Delete this?', `<p class="prose">${esc(what)} will be removed. This can't be undone.</p><div class="row"><button class="btn danger" data-act="${act}" data-id="${esc(id)}">Delete</button><button class="btn alt" data-act="close-sheet">Keep it</button></div>`);
}
export const formData = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
