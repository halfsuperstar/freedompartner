import { icon } from './icons.js';
import { cover } from './covers.js';
import { store } from './store.js';
import { $, D, esc, slug, safeUrl, paras, iso, addDays, nice, ago, readTime, issue, issueName, shortName, search, card, hero, head, pills, item, empty, back, saved as savedNote, more, poc, toast, sheet, closeSheet, copy, download, confirmDelete, formData, initials, plural } from './util.js';
import { calendarPage, calendarActs, calendarForms, events, eventRow } from './calendar.js';
import { TOOLS, toolsPage, newChecklist, startAssess, checklistsPage, checklistPage, assessPage, assessmentPage, toolActs, toolForms, toolChanges, checklistDue } from './tools.js';
import { ideasPage, formatPage, planPage, planActs, planForms } from './planner.js';
import { installPage, installRow, installActs, setAsk, keepOnPhone } from './install.js';
import { quizRun, scoresPage, watchPage, videoPage, coursePage, videos, reel, learnPage, gamePage, stopGame, learnActs, learnForms, setVq } from './learn.js';

const me = () => store.get('profile', 'me') || { id: 'me' };
const saved = (kind, id) => !!store.get('saved', `${kind}-${slug(id)}`);
const papers = () => [...D.papers, ...store.list('papers').map(p => ({ ...p, own: true }))];
const saveBtn = (kind, id, title) => `<button class="round" data-act="save" data-kind="${kind}" data-id="${esc(id)}" data-title="${esc(title)}" aria-pressed="${saved(kind, id)}" aria-label="Save">${icon('bookmark', 20)}</button>`;
const pt = p => typeof p === 'string' ? p : p?.text || '';

/* Cards */
const storyCard = s => ({ href: '#story-' + slug(s.id), cover: { seed: s.id, topic: issueName(s.issue) || s.category || s.headline, image: s.image }, tag: shortName(s.issue) || s.category, title: s.headline, meta: [ago(s.date), readTime(s.blurb || '', s.pov || '')], src: s.source });
const storyHero = s => ({ ...storyCard(s), by: s.source ? `From ${s.source}` : '' });
const povCard = i => ({ href: '#pov-' + i.id, cover: { seed: i.id, topic: `${i.title} ${i.category || ''}` }, tag: i.short || i.category, title: i.title, meta: ['Our position'] });
const paperCard = p => ({ href: '#paper-' + slug(p.id || p.title), cover: { seed: p.title, topic: issueName(p.issue) || p.title }, tag: shortName(p.issue) || 'Paper', title: p.title, meta: [p.date ? nice(p.date, { month: 'short', year: 'numeric' }) : 'Policy paper'], src: p.author });
const EMPTY_NEWS = () => empty('news', 'No headlines yet', 'Check back soon.');

/* Home, from template screen 1 */
let newsCat = 'all';
const catOf = s => shortName(s.issue) || s.category || 'More';
const newsPills = () => { const c = [...new Set(D.stories.map(catOf))]; return c.length > 1 ? pills([['all', 'All'], ...c.map(x => [x, x])], c.includes(newsCat) ? newsCat : 'all', 'news-cat', 'Filter headlines by issue') : ''; };
const newsShown = () => { const l = D.stories.filter(s => newsCat === 'all' || catOf(s) === newsCat); return l.length ? l : D.stories; };
function alerts() {
  const a = iso(), z = addDays(a, 7);
  return { ev: events(a, z).filter(e => e.type !== 'holiday'), due: checklistDue() };
}
const searchLink = () => `<a class="search" href="#search">${icon('search')}<span class="ph">Search</span></a>`;
function home() {
  const h = new Date().getHours(), p = me(), a = alerts(), n = newsShown(), up = events(iso(), addDays(iso(), 45)).slice(0, 3), c = a.ev.length + a.due.length;
  return `<div class="stack"><div class="s16"><div class="top"><div><h1 class="t20">${h < 12 ? 'Good Morning!' : h < 18 ? 'Good Afternoon!' : 'Good Evening!'}</h1><p class="sub">${p.name ? esc(p.name) : '<a href="#profile">Add your name</a>'}</p></div><a class="round" href="#alerts" aria-label="This week${c ? ', ' + plural(c, 'reminder') : ''}">${icon('bell')}${c ? '<span class="dot"></span>' : ''}</a></div>
  <div class="s20">${searchLink()}${newsPills()}</div></div>
  <div class="cols"><div class="stack">${n.length ? hero(storyHero(n[0])) : EMPTY_NEWS()}${n.length > 1 ? `<section class="s16">${head('Recent News', '#news', true)}<div class="s20">${n.slice(1, 5).map(s => card(storyCard(s))).join('')}</div></section>` : ''}</div>
  <div class="stack">${installRow()}<section class="s16">${head('Staff Tools', '#tools', true)}${circles()}</section><section class="s8">${head('Coming Up', '#calendar', true)}<div>${up.map(e => eventRow(e)).join('') || '<p class="sub">Nothing coming up.</p>'}</div></section></div></div></div>`;
}
const circles = () => `<div class="circles">${TOOLS.map(t => `<a class="circle" href="${t.href}"><span>${icon(t.ic, 30)}</span><b>${esc(t.name)}</b><em>${esc(t.sub)}</em></a>`).join('')}</div>`;

/* Headlines */
const newsPage = () => `<div class="stack">${back('#home', 'Headlines')}${newsPills()}${D.stories.length ? `<div class="grid">${newsShown().map(s => card(storyCard(s))).join('')}</div>` : EMPTY_NEWS()}</div>`;
function storyPage(id) {
  const s = D.stories.find(x => slug(x.id) === id); if (!s) return `<div class="stack">${back('#news', 'Story not found')}</div>`;
  const u = safeUrl(s.url), I = issue(s.issue), more = D.stories.filter(x => x !== s && x.issue === s.issue).slice(0, 3);
  return `<div class="stack narrow">${back('#news', 'Headline', saveBtn('story', s.id, s.headline))}${hero({ ...storyHero(s), href: u, ext: true }, 'h2')}${s.image && s.credit ? `<p class="note">Photo: ${esc(s.credit)}</p>` : ''}
  <div class="prose">${paras(s.blurb)}</div>${u ? `<a class="link" href="${esc(u)}" target="_blank" rel="noopener">Read the full story${s.site || s.source ? ' at ' + esc(s.site || s.source) : ''}</a>` : ''}
  ${s.pov ? `<section class="pov"><h2>Quick POV analysis</h2><div class="prose">${paras(s.pov)}</div>${poc(s.issue)}</section>${s.status === 'draft' ? '<p class="note">Draft. The policy team has not approved this yet.</p>' : ''}<div class="row"><button class="btn alt small" data-act="copy-story" data-id="${esc(id)}">Copy</button>${I ? `<a class="btn alt small" href="#pov-${esc(I.id)}">Our full position</a>` : ''}</div>` : ''}
  ${more.length ? `<section class="s16"><h2 class="t16">More like this</h2><div class="s20">${more.map(x => card(storyCard(x))).join('')}</div></section>` : ''}</div>`;
}

/* Explore, from template screen 2 */
function explore() {
  const vs = videos(), ps = papers();
  return `<div class="stack"><div class="s16"><h1 class="t20">What\'s happening?</h1>${searchLink()}</div>
  <section class="s16">${head('Our Issues', '#povs')}<div class="pills wrap">${D.issues.slice(0, 7).map(i => `<a class="pill" href="#pov-${esc(i.id)}">#${esc((i.short || i.title).replace(/[^A-Za-z0-9 ]/g, '').split(' ').map(w => w[0] ? w[0].toUpperCase() + w.slice(1) : '').join(''))}</a>`).join('')}</div></section>
  <section class="s16">${head('Staff Tools', '#tools')}${circles()}</section>
  <section class="s16">${head('Learning Videos', '#watch')}<div class="reels">${vs.slice(0, 8).map(reel).join('')}</div></section>
  <div class="cols"><section class="s16">${head('Policy Papers', '#papers')}${ps.length ? `<div class="s20">${ps.slice(0, 3).map(p => card(paperCard(p))).join('')}</div>` : NO_PAPERS()}</section>
  <section class="s8"><h2 class="t16">More</h2><div>${item('#calendar', 'calendar', 'Calendar', 'Events, trainings and deadlines')}${item('#learn', 'quiz', 'Quizzes and Games', 'Learn our positions')}${item('#news', 'news', 'Headlines', 'The news and our view on it')}</div></section></div></div>`;
}
const NO_PAPERS = () => empty('doc', 'No papers yet', 'Policy papers and booklets will be here.');

/* Points of view */
let povCat = 'all';
function povsPage() {
  const c = [...new Set(D.issues.map(i => i.category).filter(Boolean))], l = D.issues.filter(i => povCat === 'all' || i.category === povCat);
  return `<div class="stack">${back('#explore', 'Our Issues')}${c.length > 1 ? pills([['all', 'All'], ...c.map(x => [x, x])], povCat, 'pov-cat', 'Filter by topic') : ''}${l.length ? `<div class="grid">${l.map(i => card(povCard(i))).join('')}</div>` : empty('flag', 'No issues yet', 'Our positions will be here.')}</div>`;
}
const bullets = l => `<ul class="dots">${l.map(x => `<li>${esc(pt(x))}</li>`).join('')}</ul>`;
const section = (t, l) => l?.length ? `<section class="s16"><h2 class="t16">${t}</h2>${bullets(l)}</section>` : '';
function povPage(id) {
  const i = issue(id); if (!i) return `<div class="stack">${back('#povs', 'Issue not found')}</div>`;
  const st = D.stories.filter(s => s.issue === id).slice(0, 3), ps = papers().filter(p => p.issue === id).slice(0, 3), src = (i.sources || []).filter(s => safeUrl(s.url));
  const check = [...(i.inferred || []), ...(i.gaps || [])];
  return `<div class="stack">${back('#povs', 'Our position', saveBtn('pov', i.id, i.title))}<div class="cols"><div class="stack">${hero({ ...povCard(i), href: '', by: '', meta: [] })}
  <p class="lead">${esc(i.summary)}</p>${section('Why', i.points)}${section('We support', i.supports)}${section('We oppose', i.opposes)}
  <div class="row"><button class="btn small" data-act="copy-pov" data-id="${esc(id)}">Copy</button><button class="btn alt small" data-act="issue-quiz" data-v="${esc(id)}">Quiz me</button><a class="btn alt small" href="#ideas-${esc(id)}">Plan an event</a></div>${poc(id).replace('class="deeper"', 'class="prose"')}</div>
  <div class="stack"><div>${i.states?.length ? more('In the states', bullets(i.states)) : ''}${i.changes?.length ? more('What has changed', bullets(i.changes)) : ''}${check.length ? more('Check before you use', bullets(check)) : ''}${src.length ? more(`Sources (${src.length})`, `<div class="sources">${src.map(s => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.title || s.url)}${s.date ? ` <span class="sub">${esc(nice(s.date, { month: 'short', year: 'numeric' }))}</span>` : ''}</a>`).join('')}</div>`) : ''}</div>
  ${st.length ? `<section class="s16"><h2 class="t16">In the news</h2><div class="s20">${st.map(s => card(storyCard(s))).join('')}</div></section>` : ''}${ps.length ? `<section class="s16"><h2 class="t16">Papers</h2><div class="s20">${ps.map(p => card(paperCard(p))).join('')}</div></section>` : ''}${D.draft ? '<p class="note">Draft. The policy team has not approved this yet.</p>' : ''}</div></div></div>`;
}

/* Policy papers */
let paperCat = 'all';
function papersPage() {
  const all = papers(), c = [...new Set(all.map(p => p.issue).filter(issueName))], l = all.filter(p => paperCat === 'all' || p.issue === paperCat);
  return `<div class="stack">${back('#explore', 'Policy Papers', `<button class="round" data-act="new-paper" aria-label="Add a paper">${icon('plus', 20)}</button>`)}${c.length > 1 ? pills([['all', 'All'], ...c.map(x => [x, issueName(x)])], paperCat, 'paper-cat', 'Filter by issue') : ''}${l.length ? `<div class="grid">${l.map(p => card(paperCard(p))).join('')}</div>` : NO_PAPERS()}</div>`;
}
function paperPage(id) {
  const p = papers().find(x => slug(x.id || x.title) === id); if (!p) return `<div class="stack">${back('#papers', 'Paper not found')}</div>`;
  const u = safeUrl(p.url);
  return `<div class="stack narrow">${back('#papers', 'Policy paper', saveBtn('paper', p.id || p.title, p.title))}${hero({ ...paperCard(p), href: '', by: p.author || '' })}${p.summary ? `<div class="prose">${paras(p.summary)}</div>` : ''}<div class="row">${u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Read it</a>` : ''}${issue(p.issue) ? `<a class="btn alt" href="#pov-${esc(p.issue)}">Our position</a>` : ''}${p.own ? `<button class="btn danger" data-act="ask-del-paper" data-id="${esc(p.id)}">Remove</button>` : ''}</div></div>`;
}
const newPaper = () => sheet('Add a paper', `<form data-form="paper" class="s16"><label class="f">Title<input name="title" id="p-title" required maxlength="160"></label><label class="f">Link<input name="url" id="p-url" type="url" required placeholder="https://"></label>${D.issues.length ? `<label class="f">Issue<select name="issue" id="p-issue"><option value="">No single issue</option>${D.issues.map(i => `<option value="${esc(i.id)}">${esc(i.title)}</option>`).join('')}</select></label>` : ''}<label class="f">What is it about?<textarea name="summary" id="p-sum" maxlength="1200"></textarea></label><p class="late" id="p-err" role="alert"></p><button class="btn wide">Add paper</button>${savedNote()}</form>`);

/* Search */
let q = '';
function results() {
  const s = q.trim().toLowerCase(); if (s.length < 2) return `<p class="sub">Try an issue, a tool, a video or an event.</p>`;
  const words = s.split(/\s+/), hit = (...t) => { const x = t.flat().map(pt).join(' ').toLowerCase(); return words.every(w => x.includes(w)); };
  const g = [
    ['Our issues', D.issues.filter(i => hit(i.title, i.category, i.summary, i.points || [], i.supports || [], i.opposes || [])).map(i => item('#pov-' + i.id, 'flag', i.title, i.summary || 'Position'))],
    ['Headlines', D.stories.filter(x => hit(x.headline, x.blurb, x.pov, x.source)).map(x => item('#story-' + slug(x.id), 'news', x.headline, [x.source, ago(x.date)].filter(Boolean).join(', ')))],
    ['Policy papers', papers().filter(p => hit(p.title, p.summary, p.author)).map(p => item('#paper-' + slug(p.id || p.title), 'doc', p.title, issueName(p.issue) || 'Paper'))],
    ['Learning videos', videos().filter(v => hit(v.title, v.about, v.category)).map(v => item('#video-' + slug(v.id), 'tv', v.title, v.category || 'Video'))],
    ['Tools', TOOLS.filter(t => hit(t.long, t.text)).map(t => item(t.href, t.ic, t.long, t.text))],
    ['Your work', [...store.list('checklists').filter(c => hit(c.name, c.items.map(i => i.t))).map(c => item('#checklist-' + c.id, 'checks', c.name, 'Checklist')), ...store.list('plans').filter(p => hit(p.title, p.location, p.notes)).map(p => item('#plan-' + p.id, 'flag', p.title, 'Event')), ...store.list('assessments').filter(a => hit(a.name)).map(a => item('#assessment-' + a.id, 'shield', a.name, 'Security assessment'))]],
    ['Calendar', events(iso(), addDays(iso(), 365)).filter(e => hit(e.title, e.location, e.notes)).map(e => eventRow(e))]
  ].filter(([, l]) => l.length);
  return g.length ? g.map(([t, l]) => `<section><h2 class="t16">${t}</h2>${l.slice(0, 8).join('')}</section>`).join('') : `<p class="sub">Nothing found for “${esc(q)}”. Try one word.</p>`;
}
const searchPage = () => `<div class="stack narrow">${back('#home', 'Search')}${search(q)}<div class="stack" id="results" aria-live="polite">${results()}</div></div>`;

/* This week */
function alertsPage() {
  const { ev, due } = alerts();
  return `<div class="stack narrow">${back('#home', 'This week')}${due.length ? `<section><h2 class="t16">To do</h2>${due.map(d => item(d.href, 'checks', d.name, d.late ? `${d.late} past due` : `${plural(d.n, 'task')} due`)).join('')}</section>` : ''}${ev.length ? `<section><h2 class="t16">On the calendar</h2>${ev.map(e => eventRow(e)).join('')}</section>` : ''}${!ev.length && !due.length ? empty('bell', 'Nothing this week', 'Events and tasks due in the next 7 days show here.') : ''}</div>`;
}

/* My Profile */
function profile() {
  const p = me(), sv = store.list('saved'), love = videos().filter(v => store.get('watch', slug(v.id))?.love), work = ['plans', 'checklists', 'assessments'].reduce((n, k) => n + store.list(k).length, 0);
  const ic = { story: 'news', pov: 'flag', paper: 'doc' }, what = { story: 'Headline', pov: 'Issue', paper: 'Paper' };
  return `<div class="stack narrow"><div class="top"><div class="who-am"><span class="face">${p.name ? esc(initials(p.name)) : icon('user', 30)}</span><div><h1 class="t20">${esc(p.name || 'My Profile')}</h1><p class="sub">${esc([p.role, p.team].filter(Boolean).join(', ')) || 'Add your name if you like'}</p></div></div><button class="round" data-act="edit-me" aria-label="Edit your details">${icon('pen', 20)}</button></div>
  <section>${item('#tools', 'checks', 'My work', work ? plural(work, 'item') : 'Events, checklists and security checks')}${item('#scores', 'quiz', 'My scores', 'Quizzes you\'ve taken')}${item('#install', 'plus', 'Add to your phone', 'Open the hub like any app')}</section>
  <section class="s8"><h2 class="t16">Saved</h2>${sv.length + love.length ? `<div>${sv.map(s => item(`#${s.kind}-${slug(s.ref)}`, ic[s.kind] || 'bookmark', s.title, what[s.kind] || '')).join('')}${love.map(v => item('#video-' + slug(v.id), 'tv', v.title, 'Video')).join('')}</div>` : '<p class="sub">Tap the bookmark on anything to keep it here.</p>'}</section>
  ${more('Back up my work', `<p class="sub">Your work is saved on this device only, for now. Save a copy to keep it safe or move it to another device.</p><div class="row"><button class="btn alt small" data-act="backup">Save a copy</button><button class="btn alt small" data-act="restore">Load a copy</button></div><input type="file" id="restore-file" accept=".json,application/json" aria-label="Choose your saved copy" hidden>`)}</div>`;
}
const editMe = () => { const p = me(); sheet('Your details', `<form data-form="profile" class="s16"><label class="f">Name<input name="name" id="me-name" maxlength="80" autocomplete="name" value="${esc(p.name || '')}"></label><label class="f">Job<input name="role" id="me-role" maxlength="80" value="${esc(p.role || '')}"></label><label class="f">State or team<input name="team" id="me-team" maxlength="80" value="${esc(p.team || '')}"></label><button class="btn wide">Save</button></form>`); };

/* Routes */
const R = {
  home, news: newsPage, story: storyPage, explore, povs: povsPage, pov: povPage, papers: papersPage, paper: paperPage,
  tools: toolsPage, ideas: ideasPage, format: formatPage, plan: planPage, checklists: checklistsPage, checklist: checklistPage, assess: assessPage, assessment: assessmentPage,
  learn: learnPage, game: gamePage, scores: scoresPage, play: quizRun, watch: watchPage, video: videoPage, course: coursePage, calendar: calendarPage, search: searchPage, alerts: alertsPage, profile, install: installPage
};
const PARENT = { news: 'home', story: 'home', alerts: 'home', search: 'home', watch: 'watch', video: 'watch', course: 'watch', calendar: 'home', profile: 'profile', install: 'profile', home: 'home' };
const SIDE = { news: 'news', story: 'news', povs: 'povs', pov: 'povs', papers: 'papers', paper: 'papers', tools: 'tools', ideas: 'tools', format: 'tools', plan: 'tools', checklists: 'tools', checklist: 'tools', assess: 'tools', assessment: 'tools', learn: 'learn', game: 'learn', scores: 'learn', play: 'learn', video: 'watch', course: 'watch' };
const parse = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'home', k = h.indexOf('-'), n = k < 0 ? h : h.slice(0, k); return R[n] ? [n, k < 0 ? '' : h.slice(k + 1)] : ['home', '']; };
function nav(n) {
  const tab = PARENT[n] || 'explore', side = SIDE[n] || n, cur = c => c ? ' aria-current="page"' : '';
  $('#tabs').innerHTML = [['home', 'Home', tab === 'home' ? 'home' : 'homeOff'], ['explore', 'Explore', tab === 'explore' ? 'compassOn' : 'compass'], ['watch', 'Watch', 'tv'], ['profile', 'My Profile', 'user']].map(([k, t, i]) => `<a href="#${k}"${cur(k === tab)}>${icon(i)}<span>${t}</span></a>`).join('');
  $('#side').innerHTML = `<a class="logo" href="#home">${icon('flag', 26)}Freedom Partner</a>` + [['home', 'Home', 'home'], ['explore', 'Explore', 'compass'], ['watch', 'Watch', 'tv'], ['profile', 'My Profile', 'user'], 0, ['news', 'Headlines', 'news'], ['povs', 'Our Issues', 'flag'], ['papers', 'Policy Papers', 'doc'], ['tools', 'Staff Tools', 'tools'], ['learn', 'Quizzes and Games', 'quiz'], ['calendar', 'Calendar', 'calendar']].map(x => x ? `<a class="n" href="#${x[0]}"${cur(x[0] === side)}>${icon(x[2], 22)}${x[1]}</a>` : '<div class="gap"></div>').join('');
}
function render() {
  const [n, arg] = parse();
  try { $('#view').innerHTML = R[n](arg); } catch (e) { console.error(e); $('#view').innerHTML = `<div class="stack">${back('#home', 'Something went wrong')}<p class="sub">Go back and try again. Your work is safe.</p></div>`; }
  nav(n);
  document.body.classList.toggle('nofab', !['home', 'explore', 'tools', 'calendar', 'news', 'povs'].includes(n));
}
let lastRoute = '';
function route() {
  closeSheet(); if (parse()[0] !== 'game') stopGame(); render(); scrollTo(0, 0);
  const [n] = parse(); if (n === 'search') $('#q')?.focus(); else if (lastRoute) $('#view').focus({ preventScroll: true });
  lastRoute = n;
  const h = $('#view h1'); document.title = n === 'home' || !h ? 'Freedom Partner' : `${h.textContent}, Freedom Partner`;
}

/* Actions */
const acts = {
  ...installActs, 'no-install': () => { installActs['no-install'](); render(); },
  skip: () => $('#view').focus(), 'close-sheet': closeSheet,
  create: () => sheet('Start something', `<div>${[['go-ideas', 'bulb', 'Event idea', 'Answer four questions'], ['new-checklist', 'checks', 'Event checklist', 'Tasks with dates'], ['new-event', 'calendar', 'Calendar entry', 'Event, training or deadline'], ['go-assess-event', 'shield', 'Event security', '16 quick questions'], ['go-assess-office', 'building', 'Office security', 'Check your office']].map(([a, i, t, s]) => `<button class="item" data-act="${a}"><span class="ic">${icon(i)}</span><span class="g"><h3>${t}</h3><p>${s}</p></span></button>`).join('')}</div>`),
  'edit-me': editMe,
  'go-assess-event': () => { location.hash = '#assess-event'; closeSheet(); }, 'go-assess-office': () => { location.hash = '#assess-office'; closeSheet(); }, 'go-ideas': () => { location.hash = '#ideas'; closeSheet(); },
  'news-cat': el => { newsCat = el.dataset.v; render(); }, 'pov-cat': el => { povCat = el.dataset.v; render(); }, 'paper-cat': el => { paperCat = el.dataset.v; render(); },
  save: el => { const { kind, id, title } = el.dataset, k = `${kind}-${slug(id)}`; if (store.get('saved', k)) { store.remove('saved', k); toast('Removed from saved'); } else { store.put('saved', { id: k, kind, ref: id, title }); toast('Saved'); } el.setAttribute('aria-pressed', saved(kind, id)); },
  'copy-story': el => { const s = D.stories.find(x => slug(x.id) === el.dataset.id); copy(`${s.headline}\n\n${s.pov}`, 'Copied'); },
  'copy-pov': el => { const i = issue(el.dataset.id); copy(`${i.title}\n${i.summary || ''}\n\n${[['Why', i.points], ['We support', i.supports], ['We oppose', i.opposes]].filter(([, l]) => l?.length).map(([t, l]) => t + '\n' + l.map(p => '- ' + pt(p)).join('\n')).join('\n\n')}`, 'Copied'); },
  'new-paper': newPaper, 'ask-del-paper': el => confirmDelete(store.get('papers', el.dataset.id).title, 'del-paper', el.dataset.id), 'del-paper': el => { store.remove('papers', el.dataset.id); closeSheet(); location.hash = '#papers'; },
  backup: () => download(`freedom-partner-backup-${iso()}.json`, store.dump(), 'application/json'), restore: () => $('#restore-file').click(),
  ...calendarActs(render), ...toolActs(render), ...planActs(render, newChecklist, startAssess), ...learnActs(render)
};
const forms = {
  profile: f => { store.put('profile', { id: 'me', ...formData(f) }); render(); closeSheet(); toast('Saved'); },
  paper: f => { const d = formData(f); if (!/^https:/.test(d.url) || !safeUrl(d.url)) { $('#p-err').textContent = 'Use a full link that starts with https://'; return; } store.put('papers', { ...d, date: iso() }); closeSheet(); render(); toast('Paper added'); },
  ...calendarForms(render), ...toolForms(render), ...planForms(render), ...learnForms(render)
};
const changes = toolChanges(render);
addEventListener('click', e => { const el = e.target.closest?.('[data-act]'); if (!el) { if (e.target.id === 'sheet') closeSheet(); return; } if (el.tagName === 'A') e.preventDefault(); acts[el.dataset.act]?.(el, e); });
addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); forms[f.dataset.form]?.(f); });
addEventListener('change', async e => {
  if (e.target.id === 'restore-file') { try { const n = store.restore(await e.target.files[0].text()); render(); toast('Your work is back'); } catch { toast('That isn\'t one of our saved copies'); } return; }
  changes[e.target.dataset.change]?.(e.target);
});
addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#results').innerHTML = results(); } else if (e.target.dataset.input === 'vq') setVq(e.target.value); });
addEventListener('hashchange', route);
addEventListener('error', e => { if (e.target?.matches?.('img.cover')) e.target.remove(); }, true); // the drawing under it shows instead

/* Start */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); setAsk(e); if (parse()[0] === 'install') render(); });
addEventListener('appinstalled', () => setAsk(null));
async function data(name) { try { const r = await fetch(`data/${name}.json`); if (!r.ok) throw r.status; return await r.json(); } catch (e) { console.warn('Could not load', name, e); return null; } }
async function start() {
  $('#fab').innerHTML = icon('pen');
  store.onError(() => toast('This didn\'t save. Your browser may be blocking it.'));
  const names = ['positions', 'news', 'papers', 'videos', 'events', 'quiz', 'contacts', 'ideas', 'checklist', 'security-event', 'security-office', 'security-venue', 'planner', 'prompt'];
  const [pos, news, pap, vid, eve, qui, con, ide, chk, se, so, sv, pla, pro] = await Promise.all([...names.map(data)]);
  await store.init();
  D.draft = /draft/i.test(pos?.status || '');
  D.issues = (pos?.issues || []).map(i => ({ ...i, id: slug(i.id || i.title) }));
  D.stories = (news?.stories || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))); D.newsUpdated = news?.updated;
  D.papers = pap?.papers || []; D.videos = vid?.videos || []; D.events = eve?.events || []; D.courses = vid?.courses || []; D.questions = qui?.questions || []; D.decks = qui?.decks || []; D.quizzes = qui?.courses || []; D.planner = pla || {}; D.prompt = pro || {}; D.contacts = con?.contacts || {};
  D.ideas = ide || {}; D.checklist = chk || { sections: [], features: [] }; D.assess = { event: se, office: so, venue: sv };
  if ([pos, news, ide, se].every(x => !x)) { $('#view').innerHTML = '<p class="loading">This didn\'t load. Check your connection and try again.</p>'; nav('home'); return; }
  route();
}
start();
keepOnPhone();
