import { icon } from './icons.js';
import { cover } from './covers.js';
import { store } from './store.js';
import { $, D, esc, iso, shuffle, sheet, closeSheet, toast, copy, back, item, empty, head, issue, issueName, plural, nice, pills, initials, saved, steps, confirmDelete, formData, safeUrl, slug } from './util.js';

/* ---------- Policy Quizzer ---------- */
const pt = p => typeof p === 'string' ? p : p?.text || '';
// Questions built straight from the position guide, so a new issue can be practiced the day it's added.
const stances = ids => D.issues.filter(i => !ids.length || ids.includes(i.id)).flatMap(i => [...(i.supports || []).map(t => ({ i, t: pt(t), yes: true })), ...(i.opposes || []).map(t => ({ i, t: pt(t), yes: false }))]);
const others = (i, n) => { const near = shuffle(D.issues.filter(x => x !== i && x.category === i.category)), far = shuffle(D.issues.filter(x => x.category !== i.category)); return [...near, ...far].slice(0, n); };
function guideQuestions(ids) {
  const I = D.issues.filter(i => i.summary && (!ids.length || ids.includes(i.id)));
  if (D.issues.length < 4) return [];
  return [
    ...I.map(i => ({ issue: i.id, q: `Which of these is our position on ${i.title}?`, options: [i.summary, ...others(i, 3).map(o => o.summary)], answer: 0, why: '' })),
    ...I.filter(i => i.points?.length).map(i => { const o = others(i, 3).filter(x => x.points?.length); return { issue: i.id, q: `Which reason do we give on ${i.title}?`, options: [pt(shuffle(i.points)[0]), ...o.map(x => pt(shuffle(x.points)[0]))], answer: 0, why: `The others are reasons we give on ${o.map(x => x.title).join('; ')}.` }; }),
    ...stances(ids).map(x => ({ issue: x.i.id, q: `Do we support or oppose this? ${x.t}`, options: ['We support it', 'We oppose it'], fixed: true, answer: x.yes ? 0 : 1, why: x.i.summary }))
  ];
}
const deckIssues = d => d.issues?.includes('*') ? D.issues.map(i => i.id) : d.issues || [];
const ownQs = id => D.questions.filter(q => q.deck === id && !q.quiz);
const playable = d => ownQs(d.id).length || deckIssues(d).length;
const missed = () => store.list('missed');
const key = q => slug(q.q).slice(0, 90);
const dayDone = () => store.get('daily', iso());
// kind: course quiz, deck, issue, missed or daily.
const pool = o => o.kind === 'course' ? D.questions.filter(q => q.quiz === o.id)
  : o.kind === 'deck' ? (d => [...ownQs(d.id), ...(deckIssues(d).length ? shuffle(guideQuestions(deckIssues(d))) : [])])(D.decks.find(d => d.id === o.id))
  : o.kind === 'missed' ? shuffle(missed().map(m => m.q)) : shuffle(guideQuestions(o.id ? [o.id] : []));
function build(o) {
  // A deck's own questions come first, then the position guide fills the round.
  const qs = pool(o).slice(0, o.n || 99);
  return (o.kind === 'course' ? qs : shuffle(qs)).map(q => { const order = q.fixed ? q.options.map((_, i) => i) : shuffle(q.options.map((_, i) => i)); return { ...q, src: q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) }; });
}
let quiz = null;
const titleOf = o => o.kind === 'course' ? D.quizzes.find(z => z.id === o.id)?.title : o.kind === 'deck' ? D.decks.find(d => d.id === o.id)?.title : o.kind === 'missed' ? 'Ones you missed' : o.kind === 'daily' ? 'Today\'s five' : o.id ? issueName(o.id) : 'Every issue';
const startQuiz = o => { const qs = build(o); if (!qs.length) { toast('No questions for that yet'); return false; } quiz = { o, qs, i: 0, picks: [] }; return true; };
const goPlay = render => location.hash === '#play' ? render() : location.hash = '#play';
const best = (kind, id) => Math.max(0, ...store.list('quiz').filter(r => r.kind === kind && r.ref === id).map(r => Math.round(100 * r.right / r.total)));
const byIssue = () => store.list('mastery').filter(x => issue(x.id) && x.total >= 3).sort((a, b) => a.right / a.total - b.right / b.total);
const deckCard = d => { const on = playable(d), b = best('deck', d.id); return `<button class="deck" data-act="deck" data-v="${esc(d.id)}"${on ? '' : ' disabled'}><span class="pic">${cover({ seed: d.id, topic: d.title })}${b ? `<b class="score">${b}%</b>` : ''}</span><b>${esc(d.title)}</b><em>${on ? '10 questions' : 'Coming soon'}</em></button>`; };
// One page for quizzes and games: today's five, topics, games, then progress.
export function learnPage() {
  const miss = missed().length, d = dayDone();
  if (D.issues.length < 5) return `<div class="stack">${back('#explore', 'Quizzes and Games')}${empty('quiz', 'Coming soon', 'Quizzes open once our positions are loaded.')}</div>`;
  return `<div class="stack">${back('#explore', 'Quizzes and Games')}<div class="cols"><div class="stack"><button class="hero" data-act="quick" data-v="daily">${cover({ seed: 'quizzer', topic: 'speech' })}<span class="tag">Policy Quizzer</span><p class="by">${d ? 'Done for today' : 'Takes about 2 minutes'}</p><h2>${d ? `You got ${d.right} of 5. Play again?` : 'Today\'s five questions'}</h2></button>
  ${miss ? `<button class="item" data-act="quick" data-v="missed"><span class="ic">${icon('clock')}</span><span class="g"><h3>Try the ones you missed</h3><p>${plural(miss, 'question')}</p></span>${icon('next', 20)}</button>` : ''}
  <section class="s16"><h2 class="t16">Pick a topic</h2><div class="decks">${D.decks.map(deckCard).join('')}</div></section></div>
  <div class="stack"><section><h2 class="t16">Games</h2>${GAMES.map(g => { const t = store.get('games', g.id)?.best; return item('#game-' + g.id, g.ic, g.name, g.text + (t ? ` Your best: ${t}.` : '')); }).join('')}</section>
  <section>${item('#scores', 'user', 'Your scores', 'See which issues to practice')}</section></div></div></div>`;
}
export function scoresPage() {
  const res = store.list('quiz').sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)), m = byIssue();
  if (!res.length) return `<div class="stack narrow">${back('#learn', 'Your scores')}${empty('quiz', 'No scores yet', 'Take a quiz and your score shows here.', '<a class="btn" href="#learn">Take a quiz</a>')}</div>`;
  return `<div class="stack narrow">${back('#learn', 'Your scores')}${m.length ? `<section class="s16"><h2 class="t16">Practice these first</h2>${m.slice(0, 8).map(x => { const p = Math.round(100 * x.right / x.total); return `<button class="mast" data-act="issue-quiz" data-v="${esc(x.id)}"><span>${esc(issueName(x.id))}</span><b>${p}%</b><span class="bar"><i style="width:${p}%"></i></span></button>`; }).join('')}</section>` : ''}<section><h2 class="t16">Recent quizzes</h2>${res.slice(0, 10).map(r => `<div class="item"><span class="ic"><b>${r.right}</b></span><div class="g"><h3>${esc(titleOf({ kind: r.kind, id: r.ref }) || 'Quiz')}</h3><p>${r.right} of ${r.total} right, ${esc(nice(r.at))}</p></div></div>`).join('')}</section>${saved()}</div>`;
}
export function quizRun() {
  if (!quiz) return learnPage();
  const { qs, i, picks, o } = quiz, course = o.kind === 'course' && D.quizzes.find(z => z.id === o.id), home = course ? '#course-' + course.course : '#learn';
  if (i >= qs.length) {
    const right = picks.filter((p, k) => p === qs[k].answer).length, miss = qs.filter((q, k) => picks[k] !== q.answer), pass = course && 100 * right / qs.length >= course.pass;
    return `<div class="stack narrow">${back(home, titleOf(o) || 'Your score')}<div class="pov"><h2 class="t20">${right} of ${qs.length} right</h2><p class="prose">${course ? pass ? 'You passed.' : `You need ${course.pass}% to pass. Look over the ones below and try again.` : right === qs.length ? 'Perfect score.' : right / qs.length >= .7 ? 'Nice work. Try the ones you missed.' : 'Look over the answers below, then try them again.'}</p></div>
    ${miss.length ? `<section class="s16"><h2 class="t16">What you missed</h2>${miss.map(q => `<div class="panel s8"><p class="t16">${esc(q.q)}</p><p class="prose">${esc(q.options[q.answer])}</p>${q.why ? `<p class="sub">${esc(q.why)}</p>` : ''}${issue(q.issue) ? `<a class="link" href="#pov-${esc(q.issue)}">See our position</a>` : ''}</div>`).join('')}</section>` : ''}<div class="row">${miss.length ? '<button class="btn" data-act="quiz-missed">Try these again</button>' : ''}<button class="btn${miss.length ? ' alt' : ''}" data-act="quiz-again">New round</button><a class="btn alt" href="${home}">Done</a></div></div>`;
  }
  const q = qs[i], p = picks[i], done = p !== undefined;
  return `<div class="stack narrow">${back(home, titleOf(o) || 'Quiz')}${steps(i + 1, qs.length)}<h2 class="t20">${esc(q.q)}</h2><div class="s8">${q.options.map((x, k) => `<button class="opt${done && k === q.answer ? ' right' : done && k === p ? ' wrong' : ''}" data-act="quiz-pick" data-k="${k}"${done ? ' disabled' : ''}><i>${done && k === q.answer ? icon('check', 16) : done && k === p ? icon('close', 14) : 'ABCDEF'[k]}</i><span>${esc(x)}</span></button>`).join('')}</div>
  <div aria-live="polite" class="s16">${done ? `<p class="t16">${p === q.answer ? 'Right.' : `Not quite. The answer is ${'ABCDEF'[q.answer]}.`}</p>${q.why ? `<p class="prose">${esc(q.why)}</p>` : ''}<div class="row"><button class="btn" id="quiz-next" data-act="quiz-next">${i + 1 < qs.length ? 'Next' : 'See my score'}</button>${issue(q.issue) ? `<a class="link" href="#pov-${esc(q.issue)}">See our position</a>` : ''}</div>` : ''}</div></div>`;
}
function answer(k) {
  const q = quiz.qs[quiz.i], ok = k === q.answer; quiz.picks[quiz.i] = k;
  if (q.issue) { const m = store.get('mastery', q.issue) || { id: q.issue, right: 0, total: 0 }; m.total++; m.right += ok; store.put('mastery', m); }
  const id = key(q); if (ok) { if (store.get('missed', id)) store.remove('missed', id); } else store.put('missed', { id, q: { ...q.src, src: undefined } });
}
function finish() {
  const right = quiz.picks.filter((p, k) => p === quiz.qs[k].answer).length, { kind, id = '' } = quiz.o;
  store.put('quiz', { kind, ref: id, right, total: quiz.qs.length, at: iso() });
  if (kind === 'daily' && !dayDone()) store.put('daily', { id: iso(), right });
}

/* ---------- Learning Videos ---------- */
const lessons = () => D.courses.flatMap(c => c.lessons.map((l, i) => ({ ...l, n: i + 1, category: c.title, course: c })));
export const videos = () => [...lessons(), ...D.videos, ...store.list('videos').map(v => ({ ...v, own: true }))];
const yt = u => (/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u || '') || [])[1];
const vimeo = u => (/^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/.exec(u || '') || [])[1];
const src = u => safeUrl(u) || (/^videos\/[\w .()-]+$/.test(u || '') ? encodeURI(u) : '');
const framed = !!window.claude; // the preview page can't embed other sites
const st = id => store.get('watch', slug(id)) || { id: slug(id) };
const topicOf = v => v.course ? v.course.category + ' ' + v.title : v.category || v.title;
export const reel = v => { const s = st(v.id), ready = src(v.url); return `<a class="reel" href="#video-${esc(slug(v.id))}">${cover({ seed: v.id, topic: topicOf(v), image: v.image })}<span class="tag live${ready || s.seen ? '' : ' soon'}">${icon(s.seen ? 'check' : 'tv', 14)}${s.seen ? 'Watched' : ready ? esc(v.length || 'Video') : 'Soon'}</span>${ready ? `<span class="play">${icon('play', 18)}</span>` : ''}<h3>${esc(v.title)}</h3></a>`; };
const prog = c => { const n = c.lessons.filter(l => st(l.id).seen).length; return [n, c.lessons.length, Math.round(100 * n / c.lessons.length)]; };
let vcat = 'all', vq = '';
const nextUp = () => { const l = lessons().filter(v => src(v.url) && !st(v.id).seen); return l.find(v => st(v.id).at) || l[0]; };
export function watchPage() {
  const all = videos(), next = nextUp();
  return `<div class="stack"><div class="top"><h1 class="t20">Learning Videos</h1><button class="round" data-act="new-video" aria-label="Add a video">${icon('plus', 20)}</button></div>
  ${all.length ? `<label class="search">${icon('search')}<span class="vh">Search videos</span><input id="vq" type="search" value="${esc(vq)}" placeholder="Search videos" autocomplete="off" data-input="vq"></label>${D.courses.length > 1 ? pills([['all', 'All'], ...D.courses.map(c => [c.id, c.category])], vcat, 'vcat', 'Courses') : ''}
  ${next ? `<section class="s16"><h2 class="t16">${st(next.id).at ? 'Keep watching' : 'Start here'}</h2><a class="hero" href="#video-${esc(slug(next.id))}">${cover({ seed: next.id, topic: topicOf(next), image: next.image })}<span class="tag">${esc(next.length || 'Video')}</span><p class="by">${esc(next.category || '')}</p><h2>${esc(next.title)}</h2></a></section>` : ''}<div id="vlist">${vlist()}</div>` : empty('tv', 'Training videos go here', 'Add a YouTube or Vimeo link, or a link to a video file, and it plays inside the hub.', '<button class="btn" data-act="new-video">Add the first video</button>')}</div>`;
}
export function vlist() {
  const q = vq.toLowerCase(), hit = v => !q || `${v.title} ${v.about || ''} ${v.category || ''}`.toLowerCase().includes(q), L = lessons();
  const rows = D.courses.filter(c => vcat === 'all' || c.id === vcat).map(c => { const l = L.filter(v => v.course.id === c.id && hit(v)), [n, m] = prog(c); return l.length ? `<section class="s16"><div class="head"><h2 class="t16">${esc(c.title)}</h2><a href="#course-${esc(c.id)}">See All</a></div><div class="reels">${l.map(reel).join('')}</div></section>` : ''; });
  const rest = vcat === 'all' ? videos().filter(v => !v.course && hit(v)) : [];
  if (rest.length) rows.push(`<section class="s16"><h2 class="t16">More videos</h2><div class="reels">${rest.map(reel).join('')}</div></section>`);
  return `<div class="stack">${rows.join('') || '<p class="sub">No videos match that.</p>'}</div>`;
}
export const setVq = v => { vq = v; $('#vlist').innerHTML = vlist(); };
const lessonRow = (l, i) => { const on = src(l.url), s = st(l.id); return `<a class="card" href="#video-${esc(slug(l.id))}"><div class="pic">${cover({ seed: l.id, topic: l.title, image: l.image })}${s.seen ? '<b>Watched</b>' : ''}</div><div class="body"><p class="meta"><span>Lesson ${i + 1}</span><span>${on ? esc(l.length) : 'Coming soon'}</span></p><h3>${esc(l.title)}</h3></div></a>`; };
export function coursePage(id) {
  const c = D.courses.find(x => x.id === id); if (!c) return `<div class="stack">${back('#watch', 'Course not found')}</div>`;
  const [n, m, p] = prog(c), z = D.quizzes.find(q => q.id === c.quiz), b = z ? best('course', z.id) : 0;
  return `<div class="stack narrow">${back('#watch', c.title)}<p class="prose">${esc(c.about)}</p><div class="s8"><p class="sub">${n} of ${m} watched</p><div class="bar" role="progressbar" aria-label="Lessons watched" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div></div><div class="s20">${c.lessons.map(lessonRow).join('')}</div>
  ${z ? `<section class="panel s16"><h2 class="t16">Check what you learned</h2><p class="sub">${plural(D.questions.filter(q => q.quiz === z.id).length, 'question')}. ${b >= z.pass ? 'You passed.' : `You need ${z.pass}% to pass.`}</p><button class="btn wide" data-act="course-quiz" data-id="${esc(z.id)}">${b ? 'Take it again' : 'Take the quiz'}</button></section>` : ''}</div>`;
}
export function videoPage(id) {
  const v = videos().find(x => slug(x.id) === id); if (!v) return `<div class="stack">${back('#watch', 'Video not found')}</div>`;
  const s = st(v.id), y = yt(v.url), vm = vimeo(v.url), url = src(v.url), name = store.get('profile', 'me')?.name || 'You', c = v.course, nx = c?.lessons[v.n], file = /\.(mp4|webm|m4v|mov)(\?|$)/i.test(url);
  const link = y ? `https://www.youtube.com/watch?v=${y}` : url, poster = `<a class="poster" href="${esc(link)}" target="_blank" rel="noopener">${cover({ seed: v.id, topic: topicOf(v), image: v.image })}<span class="play">${icon('play', 28)}</span><span class="tag">${y ? 'Watch on YouTube' : 'Open the video'}</span></a>`;
  const player = !url ? '<p class="t16">Video coming soon</p>' : file ? `<video src="${esc(url)}" controls playsinline preload="metadata" data-id="${esc(v.id)}"></video>` : framed ? poster : y ? `<iframe id="yt" data-id="${esc(v.id)}" src="https://www.youtube-nocookie.com/embed/${y}?rel=0&enablejsapi=1${s.at ? '&start=' + s.at : ''}" title="${esc(v.title)}" allow="fullscreen; picture-in-picture; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` : vm ? `<iframe src="https://player.vimeo.com/video/${vm}" title="${esc(v.title)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>` : poster;
  return `<div class="watch">${cover({ seed: v.id, topic: topicOf(v), image: v.image })}<div class="wtop"><span class="ava">${cover({ seed: v.id, topic: topicOf(v) })}</span><div class="g"><h1>${esc(v.title)}</h1><span class="tag">${esc(c ? `Lesson ${v.n} of ${c.lessons.length}` : [v.category, v.length].filter(Boolean).join(', ') || 'Learning video')}</span></div><a class="glass" href="${c ? '#course-' + esc(c.id) : '#watch'}" aria-label="Close video">${icon('close')}</a></div>
  <div class="stage"><div class="frame">${player}</div></div>
  <div class="wbot"><div class="notes">${v.about ? `<p class="prose" style="font-size:14px">${esc(v.about)}</p>` : ''}${(s.notes || []).slice(-6).map(n => `<div class="n1"><i aria-hidden="true">${esc(initials(name))}</i><div><b>${esc(name)}</b>${esc(n)}</div></div>`).join('')}${nx ? `<a class="btn alt small" style="align-self:flex-start" href="#video-${esc(slug(nx.id))}">Next: ${esc(nx.title)}</a>` : ''}<form data-form="vnote"><input type="hidden" name="id" value="${esc(v.id)}"><input name="t" id="vnote" aria-label="Your notes" placeholder="Write a note to yourself..." maxlength="500" autocomplete="off"><button aria-label="Save note">${icon('send')}</button></form></div>
  <div class="acts">${url ? `<div><button class="glass solid" data-act="vshare" data-id="${esc(v.id)}" aria-label="Copy link">${icon('share')}</button>Share</div><div><button class="glass" data-act="vseen" data-id="${esc(v.id)}" aria-pressed="${!!s.seen}" aria-label="Mark as watched">${icon('check')}</button>Watched</div>` : ''}<button class="glass love" data-act="vlove" data-id="${esc(v.id)}" aria-pressed="${!!s.love}" aria-label="Save video">${icon('heart')}</button>${v.own ? `<button class="glass" data-act="ask-del-video" data-id="${esc(v.id)}" aria-label="Delete video">${icon('trash')}</button>` : ''}</div></div></div>`;
}
// The YouTube player reports its time and end by message once the page says it's listening.
const YT = 'https://www.youtube-nocookie.com';
addEventListener('load', e => { if (e.target.id === 'yt') e.target.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), YT); }, true);
addEventListener('message', e => {
  const f = $('#yt'); if (!f || e.origin !== YT || e.source !== f.contentWindow) return;
  let i; try { i = JSON.parse(e.data).info; } catch { return; } if (!i) return;
  const id = f.dataset.id; if (i.playerState === 0) complete(id); else if (i.currentTime > 5 && Date.now() - lastSave > 5000) { lastSave = Date.now(); store.put('watch', { ...st(id), at: Math.floor(i.currentTime) }); }
});
const complete = id => { if (st(id).seen) return; store.put('watch', { ...st(id), at: 0, seen: true }); $('[data-act=vseen]')?.setAttribute('aria-pressed', 'true'); toast('Lesson complete'); };
// Video files remember where you stopped and mark themselves watched at the end. Media events don't bubble, so listen on the way down.
let lastSave = 0;
addEventListener('loadedmetadata', e => { const at = e.target.dataset?.id && st(e.target.dataset.id).at; if (at && at < e.target.duration - 5) e.target.currentTime = at; }, true);
addEventListener('timeupdate', e => { const id = e.target.dataset?.id; if (!id || Date.now() - lastSave < 5000) return; lastSave = Date.now(); store.put('watch', { ...st(id), at: Math.floor(e.target.currentTime) }); }, true);
addEventListener('ended', e => { if (e.target.dataset?.id) complete(e.target.dataset.id); }, true);
const newVideo = () => sheet('Add a video', `<form data-form="video" class="s16"><label class="f">Title<input name="title" id="v-title" required maxlength="140"></label><label class="f">Link<input name="url" id="v-url" type="url" required placeholder="https://"><small>YouTube, Vimeo or a link to a video file</small></label><label class="f">Topic<input name="category" id="v-cat" maxlength="40"></label><label class="f">What is it about?<textarea name="about" id="v-about" maxlength="600"></textarea></label><p class="late" id="v-err" role="alert"></p><button class="btn wide">Add video</button>${saved()}</form>`);

/* ---------- Quizzes and games ---------- */
const GAMES = [
  { id: 'stance', ic: 'flag', name: 'Support or Oppose', text: 'Do we support it? You have one minute.' },
  { id: 'match', ic: 'tools', name: 'Match Up', text: 'Match five issues to our positions.' },
  { id: 'cards', ic: 'news', name: 'Flash Cards', text: 'Say our position, then flip the card.' }
];
let game = null, tick = null;
export const stopGame = () => { clearInterval(tick); tick = null; game = null; };
const record = (id, score) => { const g = store.get('games', id) || { id, best: 0 }; const beat = score > g.best; if (beat) store.put('games', { id, best: score }); return beat; };
function newGame(id) {
  clearInterval(tick);
  if (id === 'stance') game = { id, list: shuffle(stances([])), n: 0, right: 0, run: 0, left: 60, last: null, on: false };
  if (id === 'match') { const s = shuffle(D.issues.filter(i => i.summary)).slice(0, 5); game = { id, a: shuffle(s), b: shuffle(s), pick: null, done: [], tries: 0 }; }
  if (id === 'cards') game = { id, list: shuffle(D.issues.filter(i => i.summary)), n: 0, back: false, again: 0 };
}
export function gamePage(id) {
  const G = GAMES.find(g => g.id === id); if (!G || D.issues.length < 5) return learnPage();
  if (game?.id !== id) newGame(id);
  return `<div class="stack narrow">${back('#learn', G.name)}<div id="game">${gameBody()}</div></div>`;
}
function gameBody() {
  const g = game;
  if (g.id === 'stance') {
    if (g.over) return `<div class="s16"><div class="pov"><h2>${g.right} right in a minute</h2><p class="prose">${g.beat ? 'That\'s your best yet.' : `Your best is ${store.get('games', 'stance')?.best || g.right}.`}</p></div>${g.missed.length ? `<section class="s8"><h3 class="t16">Ones to review</h3>${g.missed.slice(0, 6).map(m => `<a class="panel s8" href="#pov-${esc(m.i.id)}"><span class="prio ${m.yes ? '' : 'p3'}">We ${m.yes ? 'support' : 'oppose'} this</span><span class="prose">${esc(m.t)}</span></a>`).join('')}</section>` : ''}<button class="btn" data-act="game-new">Play again</button></div>`;
    if (!g.on) return `<div class="s16"><p class="prose">You'll see one idea at a time. Do we support it or oppose it? You have 60 seconds.</p><button class="btn" data-act="stance-go">Start</button></div>`;
    const c = g.list[g.n % g.list.length];
    return `<div class="s16"><div class="nums"><div><b id="secs">${g.left}</b>seconds</div><div><b>${g.right}</b>right</div><div><b>${g.run}</b>in a row</div></div><div class="panel s8" style="min-height:150px"><p class="sub">${esc(c.i.title)}</p><p class="t20">${esc(c.t)}</p></div><div class="two"><button class="btn" data-act="stance" data-v="1">Support</button><button class="btn" style="background:#c9161a" data-act="stance" data-v="0">Oppose</button></div><p role="status" class="${g.last && !g.last.ok ? 'late' : 'sub'}">${g.last ? (g.last.ok ? 'Right.' : `We ${g.last.yes ? 'support' : 'oppose'} that one.`) : ''}</p></div>`;
  }
  if (g.id === 'match') {
    if (g.done.length === g.a.length) return `<div class="s16"><div class="pov"><h2>You matched all five</h2><p class="prose">${g.tries === 5 ? 'And you didn\'t miss once.' : `It took ${g.tries} tries. Five is perfect.`}</p></div><button class="btn" data-act="game-new">New round</button></div>`;
    return `<div class="s16"><p class="sub" role="status">${g.msg || (g.pick ? `Now tap our position on it.` : 'Tap an issue, then tap the position that goes with it.')}</p><div class="pills wrap">${g.a.map(i => `<button class="pill big" data-act="match-a" data-v="${esc(i.id)}" aria-pressed="${g.pick === i.id}"${g.done.includes(i.id) ? ' disabled' : ''}>${g.done.includes(i.id) ? icon('check', 16) : ''}${esc(i.title)}</button>`).join('')}</div><div class="s8">${g.b.map(i => `<button class="opt${g.done.includes(i.id) ? ' right' : g.bad === i.id ? ' wrong' : ''}" data-act="match-b" data-v="${esc(i.id)}"${g.done.includes(i.id) ? ' disabled' : ''}><span>${esc(i.summary)}</span></button>`).join('')}</div></div>`;
  }
  if (g.n >= g.list.length) return `<div class="s16"><div class="pov"><h2>That's every card</h2><p class="prose">Ready to test yourself?</p></div><div class="row"><button class="btn" data-act="game-new">Start over</button><a class="btn alt" href="#learn">Take a quiz</a></div></div>`;
  const c = g.list[g.n];
  return `<div class="s16">${steps(g.n + 1, g.list.length)}<button class="flash${g.back ? ' back-side' : ''}" data-act="card-flip" aria-live="polite">${g.back ? `<span class="sub">${esc(c.title)}</span><b>${esc(c.summary)}</b>${c.points?.[0] ? `<span>${esc(pt(c.points[0]))}</span>` : ''}` : `<span class="sub">Where do we stand on</span><b>${esc(c.title)}</b><span class="sub">Tap to flip</span>`}</button><div class="row">${g.back ? '<button class="btn" data-act="card-next">I knew it</button><button class="btn alt" data-act="card-later">Show it again</button>' : '<button class="btn" data-act="card-flip">Flip the card</button>'}<a class="link" href="#pov-${esc(c.id)}">See our position</a></div></div>`;
}
const draw = () => { const e = $('#game'); if (e) e.innerHTML = gameBody(); };
const gameActs = {
  'game-new': () => { newGame(game.id); draw(); },
  'stance-go': () => { Object.assign(game, { on: true, missed: [] }); draw(); clearInterval(tick); const end = Date.now() + 60000; tick = setInterval(() => { if (!$('#secs')) return stopGame(); game.left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); $('#secs').textContent = game.left; if (!game.left) { clearInterval(tick); game.over = true; game.beat = record('stance', game.right); draw(); } }, 250); },
  stance: el => { const c = game.list[game.n % game.list.length], ok = (el.dataset.v === '1') === c.yes; game.n++; ok ? (game.right++, game.run++) : (game.run = 0, game.missed.push(c)); game.last = { ok, yes: c.yes }; draw(); $(`[data-act=stance][data-v="${el.dataset.v}"]`)?.focus(); },
  'match-a': el => { game.pick = el.dataset.v; game.bad = null; game.msg = ''; draw(); $(`[data-act=match-a][data-v="${el.dataset.v}"]`)?.focus(); },
  'match-b': el => { const v = el.dataset.v; if (!game.pick) { game.msg = 'Pick an issue first.'; return draw(); } game.tries++; if (v === game.pick) { game.done.push(v); game.bad = null; game.msg = 'That\'s a match.'; } else { game.bad = v; game.msg = 'Not that one. Try another position.'; draw(); return; } game.pick = null; draw(); },
  'card-flip': () => { game.back = !game.back; draw(); $('.flash')?.focus(); },
  'card-next': () => { game.n++; game.back = false; draw(); }, 'card-later': () => { game.list.push(game.list[game.n]); game.n++; game.back = false; draw(); }
};

const flip = (id, k) => { const s = st(id); s[k] = !s[k]; store.put('watch', s); return s[k]; };
export const learnActs = render => ({
  ...gameActs,
  'issue-quiz': el => { if (startQuiz({ kind: 'issue', id: el.dataset.v, n: 10 })) goPlay(render); },
  deck: el => { if (startQuiz({ kind: 'deck', id: el.dataset.v, n: 10 })) goPlay(render); },
  quick: el => { if (startQuiz(el.dataset.v === 'daily' ? { kind: 'daily', n: 5 } : { kind: 'missed', n: 10 })) goPlay(render); },
  'course-quiz': el => { if (startQuiz({ kind: 'course', id: el.dataset.id })) goPlay(render); },
  'quiz-pick': el => { if (quiz.picks[quiz.i] !== undefined) return; answer(+el.dataset.k); render(); $('#quiz-next')?.focus(); },
  'quiz-next': () => { quiz.i++; if (quiz.i === quiz.qs.length) finish(); render(); scrollTo(0, 0); },
  'quiz-again': () => { startQuiz(quiz.o); render(); scrollTo(0, 0); },
  'quiz-missed': () => { startQuiz({ kind: 'missed', n: 10 }); render(); scrollTo(0, 0); },
  'new-video': newVideo,
  vcat: el => { vcat = el.dataset.v; render(); },
  vseen: el => { flip(el.dataset.id, 'seen') && toast('Marked as watched'); render(); },
  vlove: el => { flip(el.dataset.id, 'love') && toast('Saved to your profile'); render(); },
  vshare: el => { const v = videos().find(x => x.id === el.dataset.id), y = yt(v.url); copy(y ? 'https://youtu.be/' + y : new URL(src(v.url), location.href).href, 'Video link copied'); },
  'ask-del-video': el => confirmDelete(store.get('videos', el.dataset.id).title, 'del-video', el.dataset.id),
  'del-video': el => { store.remove('videos', el.dataset.id); closeSheet(); location.hash = '#watch'; }
});
export const learnForms = render => ({
  video: f => { const d = formData(f); if (!safeUrl(d.url) || !/^https:/.test(d.url)) { $('#v-err').textContent = 'Use a full link that starts with https://'; return; } store.put('videos', d); closeSheet(); location.hash = '#watch'; render(); toast('Video added'); },
  vnote: f => { const d = formData(f); if (!d.t) return; const s = st(d.id); (s.notes ||= []).push(d.t); store.put('watch', s); render(); $('#vnote').focus(); }
});
