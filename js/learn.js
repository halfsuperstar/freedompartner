import { icon } from './icons.js';
import { cover } from './covers.js';
import { store } from './store.js';
import { $, D, esc, iso, shuffle, sheet, closeSheet, toast, copy, back, item, empty, head, issue, issueName, plural, nice, pills, initials, deviceNote, confirmDelete, formData, safeUrl, slug } from './util.js';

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
const titleOf = o => o.kind === 'course' ? D.quizzes.find(z => z.id === o.id)?.title : o.kind === 'deck' ? D.decks.find(d => d.id === o.id)?.title : o.kind === 'missed' ? 'What you missed' : o.kind === 'daily' ? 'Daily five' : o.id ? issueName(o.id) : 'Every issue';
const startQuiz = o => { const qs = build(o); if (!qs.length) { toast('No questions for that yet'); return false; } quiz = { o, qs, i: 0, picks: [] }; return true; };
const goPlay = render => location.hash === '#play' ? render() : location.hash = '#play';
const best = (kind, id) => Math.max(0, ...store.list('quiz').filter(r => r.kind === kind && r.ref === id).map(r => Math.round(100 * r.right / r.total)));
function mastery() {
  const m = store.list('mastery').filter(x => issue(x.id) && x.total >= 3).sort((a, b) => a.right / a.total - b.right / b.total);
  return m.length ? `<section class="s16"><h2 class="t16">How well you know each issue</h2><div class="s16">${m.slice(0, 8).map(x => { const p = Math.round(100 * x.right / x.total); return `<a class="mast" href="#quiz-${esc(x.id)}"><span>${esc(issueName(x.id))}</span><b>${p}%</b><span class="bar"><i style="width:${p}%"></i></span></a>`; }).join('')}</div></section>` : '';
}
const deckCard = d => { const own = ownQs(d.id).length, on = playable(d), b = best('deck', d.id); return `<button class="deck" data-act="deck" data-v="${esc(d.id)}"${on ? '' : ' disabled'}><span class="pic">${cover({ seed: d.id, topic: d.title })}</span><b>${esc(d.title)}</b><em>${!on ? `${d.count} questions coming` : b ? `Best ${b}%` : own >= d.count ? plural(own, 'question') : 'Rounds of 10'}</em></button>`; };
export function quizPage(arg) {
  const res = store.list('quiz').sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)), miss = missed().length;
  if (D.issues.length < 4 && !D.questions.length) return `<div class="stack">${back('#learn', 'Policy Quizzer')}${empty('quiz', 'Questions are on the way', 'The quizzer fills in once the position guide is loaded.')}</div>`;
  const loaded = D.questions.filter(q => !q.quiz).length, total = D.decks.find(d => d.issues?.includes('*'))?.count || 0;
  return `<div class="stack">${back('#learn', 'Policy Quizzer')}<div class="cols"><div class="stack"><section>${[['daily', 'calendar', 'Daily five', dayDone() ? `Done today, ${dayDone().right} of 5. Come back tomorrow.` : 'Five questions from anywhere in the guide'], ...(miss ? [['missed', 'clock', 'Practice what you missed', plural(miss, 'question') + ' to win back']] : [])].map(([k, ic, t, s]) => `<button class="item" style="width:100%;text-align:left" data-act="quick" data-v="${k}"><span class="ic">${icon(ic)}</span><span class="g"><h3>${t}</h3><p>${s}</p></span>${icon('next', 20)}</button>`).join('')}</section>
  <section class="s16"><h2 class="t16">Policy decks</h2><div class="decks">${D.decks.map(deckCard).join('')}</div>${loaded < total ? `<p class="note">${loaded} of your ${total} original questions are loaded. Until the rest arrive, rounds draw on the position guide.</p>` : ''}</section></div>
  <div class="stack"><form data-form="quiz" class="panel s16"><h2 class="t16">Practice one issue</h2><label class="f">Issue<select name="issue" id="z-issue"><option value="">A mix of every issue</option>${D.issues.map(i => `<option value="${esc(i.id)}"${i.id === arg ? ' selected' : ''}>${esc(i.title)}</option>`).join('')}</select></label><label class="f">Length<select name="n" id="z-n"><option value="5">5 questions</option><option value="10" selected>10 questions</option><option value="20">20 questions</option></select></label><button class="btn">Start quiz</button></form>
  ${mastery()}<section class="s8"><h2 class="t16">Your results</h2>${res.length ? `<div>${res.slice(0, 6).map(r => `<div class="item"><span class="ic"><b>${Math.round(100 * r.right / r.total)}</b></span><div class="g"><h3>${esc(titleOf({ kind: r.kind, id: r.ref }) || 'Quiz')}</h3><p>${r.right} of ${r.total} right, ${esc(nice(r.at))}</p></div></div>`).join('')}</div>` : '<p class="sub">Take a quiz and your scores show here.</p>'}${deviceNote('Scores are saved')}</section></div></div></div>`;
}
const streak = () => { let n = 0; for (let k = quiz.picks.length - 1; k >= 0 && quiz.picks[k] === quiz.qs[k].answer; k--) n++; return n; };
export function quizRun() {
  if (!quiz) return quizPage();
  const { qs, i, picks, o } = quiz, course = o.kind === 'course' && D.quizzes.find(z => z.id === o.id), home = course ? '#course-' + course.course : '#quiz';
  if (i >= qs.length) {
    const right = picks.filter((p, k) => p === qs[k].answer).length, miss = qs.filter((q, k) => picks[k] !== q.answer), pass = course && 100 * right / qs.length >= course.pass;
    return `<div class="stack narrow">${back(home, titleOf(o) || 'Your score')}<div class="pov"><h2 class="t20">${right} of ${qs.length} right</h2><p class="prose">${course ? pass ? `You passed. The mark is ${course.pass}%.` : `The pass mark is ${course.pass}%. Go over the ones below and try again.` : right === qs.length ? 'Every one. Try another deck or a longer round.' : right / qs.length >= .7 ? 'Strong. Win back the ones you missed.' : 'Read the answers below, then practice what you missed.'}</p></div>
    ${miss.length ? `<section class="s16"><h2 class="t16">What you missed</h2>${miss.map(q => `<div class="panel s8"><p class="t16">${esc(q.q)}</p><p class="prose">${esc(q.options[q.answer])}</p>${q.why ? `<p class="sub">${esc(q.why)}</p>` : ''}${issue(q.issue) ? `<a class="link" href="#pov-${esc(q.issue)}">Read our position on ${esc(issueName(q.issue))}</a>` : ''}</div>`).join('')}</section>` : ''}<div class="row">${miss.length ? '<button class="btn" data-act="quiz-missed">Practice these</button>' : ''}<button class="btn${miss.length ? ' alt' : ''}" data-act="quiz-again">Go again</button><a class="btn alt" href="${home}">${course ? 'Back to the course' : 'All decks'}</a></div></div>`;
  }
  const q = qs[i], p = picks[i], done = p !== undefined;
  return `<div class="stack narrow">${back(home, `Question ${i + 1} of ${qs.length}`)}<div class="bar"><i style="width:${100 * (i + done) / qs.length}%"></i></div><p class="meta"><span>${esc(issueName(q.issue) || titleOf(o) || 'Policy')}</span>${streak() > 1 ? `<span>${streak()} right in a row</span>` : ''}</p><h2 class="t20">${esc(q.q)}</h2><div class="s8">${q.options.map((x, k) => `<button class="opt${done && k === q.answer ? ' right' : done && k === p ? ' wrong' : ''}" data-act="quiz-pick" data-k="${k}"${done ? ' disabled' : ''}><i>${done && k === q.answer ? icon('check', 16) : done && k === p ? icon('close', 14) : 'ABCDEF'[k]}</i><span>${esc(x)}</span></button>`).join('')}</div>
  <div aria-live="polite" class="s16">${done ? `<p class="t16">${p === q.answer ? 'Right.' : `Not this one. The answer is ${'ABCDEF'[q.answer]}.`}</p>${q.why ? `<p class="prose">${esc(q.why)}</p>` : ''}<div class="row"><button class="btn" id="quiz-next" data-act="quiz-next">${i + 1 < qs.length ? 'Next question' : 'See my score'}</button>${issue(q.issue) ? `<a class="link" href="#pov-${esc(q.issue)}">Read the position</a>` : ''}</div>` : ''}</div></div>`;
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
export const reel = v => { const s = st(v.id), ready = src(v.url); return `<a class="reel" href="#video-${esc(slug(v.id))}">${cover({ seed: v.id, topic: topicOf(v), image: v.image })}<span class="tag live${ready || s.seen ? '' : ' soon'}">${icon(s.seen ? 'check' : 'tv', 14)}${s.seen ? 'Watched' : ready ? esc(v.length || 'Video') : 'Soon'}</span><span class="play">${icon('play', 18)}</span><h3>${esc(v.title)}</h3></a>`; };
const prog = c => { const n = c.lessons.filter(l => st(l.id).seen).length; return [n, c.lessons.length, Math.round(100 * n / c.lessons.length)]; };
let vcat = 'all', vq = '';
const nextUp = () => { const l = lessons().filter(v => src(v.url) && !st(v.id).seen); return l.find(v => st(v.id).at) || l[0]; };
export function watchPage() {
  const all = videos(), next = nextUp();
  return `<div class="stack"><div class="top"><h1 class="t20">Learning videos</h1><button class="round" data-act="new-video" aria-label="Add a video">${icon('plus', 20)}</button></div>
  ${all.length ? `<label class="search">${icon('search')}<span class="vh">Search videos</span><input id="vq" type="search" value="${esc(vq)}" placeholder="Search videos" autocomplete="off" data-input="vq"></label>${D.courses.length > 1 ? pills([['all', 'All'], ...D.courses.map(c => [c.id, c.category])], vcat, 'vcat', 'Courses') : ''}
  ${next ? `<section class="s16"><h2 class="t16">${st(next.id).at ? 'Pick up where you left off' : 'Start here'}</h2><a class="hero" href="#video-${esc(slug(next.id))}">${cover({ seed: next.id, topic: topicOf(next) })}<span class="tag">${esc(next.length || 'Video')}</span><p class="by">${esc(next.category || '')}</p><h2>${esc(next.title)}</h2></a></section>` : ''}<div id="vlist">${vlist()}</div>` : empty('tv', 'Training videos go here', 'Add a YouTube or Vimeo link, or a link to a video file, and it plays inside the hub.', '<button class="btn" data-act="new-video">Add the first video</button>')}</div>`;
}
export function vlist() {
  const q = vq.toLowerCase(), hit = v => !q || `${v.title} ${v.about || ''} ${v.category || ''}`.toLowerCase().includes(q), L = lessons();
  const rows = D.courses.filter(c => vcat === 'all' || c.id === vcat).map(c => { const l = L.filter(v => v.course.id === c.id && hit(v)), [n, m] = prog(c); return l.length ? `<section class="s16"><div class="head"><h2 class="t16">${esc(c.title)}</h2><a href="#course-${esc(c.id)}">Open course</a></div><p class="sub" style="margin-top:-12px">${plural(m, 'lesson')}, ${n} watched</p><div class="reels">${l.map(reel).join('')}</div></section>` : ''; });
  const rest = vcat === 'all' ? videos().filter(v => !v.course && hit(v)) : [];
  if (rest.length) rows.push(`<section class="s16"><h2 class="t16">More videos</h2><div class="reels">${rest.map(reel).join('')}</div></section>`);
  return `<div class="stack">${rows.join('') || '<p class="sub">No videos match that.</p>'}</div>`;
}
export const setVq = v => { vq = v; $('#vlist').innerHTML = vlist(); };
export function coursePage(id) {
  const c = D.courses.find(x => x.id === id); if (!c) return `<div class="stack">${back('#watch', 'Course not found')}</div>`;
  const [n, m, p] = prog(c), z = D.quizzes.find(q => q.id === c.quiz), b = z ? best('course', z.id) : 0, wait = c.lessons.filter(l => !src(l.url));
  return `<div class="stack">${back('#watch', 'Course')}<div class="cols"><div class="stack"><div class="hero">${cover({ seed: c.id, topic: c.category + ' ' + c.title })}<span class="tag">${esc(c.category)}</span><p class="by">${plural(m, 'lesson')}</p><h2>${esc(c.title)}</h2><p class="meta"><span>${n} of ${m} watched</span></p></div><p class="prose">${esc(c.about)}</p>
  ${wait.length ? `<p class="note">${icon('tv', 18)}<span>${wait[0].waiting === 'move' ? 'These videos play on the test portal and are being moved here.' : 'These videos haven\'t been recorded yet.'}</span></p>` : ''}</div>
  <div class="stack"><section class="s8"><h2 class="t16">Lessons</h2><div class="bar" role="progressbar" aria-label="Lessons watched" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div><div>${c.lessons.map((l, i) => item('#video-' + slug(l.id), st(l.id).seen ? 'check' : 'play', `${i + 1}. ${l.title}`, src(l.url) ? l.length : 'Video coming soon')).join('')}</div></section>
  ${z ? `<section class="panel s16"><h2 class="t16">${esc(z.title)}</h2><p class="sub">${plural(D.questions.filter(q => q.quiz === z.id).length, 'question')}, ${z.pass}% to pass.${b ? ` Your best is ${b}%${b >= z.pass ? ', passed' : ''}.` : ''}</p><button class="btn" data-act="course-quiz" data-id="${esc(z.id)}">${b ? 'Take it again' : 'Take the quiz'}</button></section>` : ''}</div></div></div>`;
}
export function videoPage(id) {
  const v = videos().find(x => slug(x.id) === id); if (!v) return `<div class="stack">${back('#watch', 'Video not found')}</div>`;
  const s = st(v.id), y = yt(v.url), vm = vimeo(v.url), url = src(v.url), name = store.get('profile', 'me')?.name || 'You', c = v.course, nx = c?.lessons[v.n];
  const file = /\.(mp4|webm|m4v|mov)(\?|$)/i.test(url), open = `<a class="btn alt" href="${esc(url)}" target="_blank" rel="noopener">${icon('play', 20)}Open the video</a>`;
  const player = !url ? '<p class="t16">Video coming soon</p>' : file ? `<video src="${esc(url)}" controls playsinline preload="metadata" data-id="${esc(v.id)}"></video>` : framed ? open : y ? `<iframe src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(v.title)}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>` : vm ? `<iframe src="https://player.vimeo.com/video/${vm}" title="${esc(v.title)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>` : open;
  return `<div class="watch">${cover({ seed: v.id, topic: topicOf(v), image: v.image })}<div class="wtop"><span class="ava">${cover({ seed: v.id, topic: topicOf(v) })}</span><div class="g"><h1>${esc(v.title)}</h1><span class="tag">${esc(c ? `Lesson ${v.n} of ${c.lessons.length}` : [v.category, v.length].filter(Boolean).join(', ') || 'Learning video')}</span></div><a class="glass" href="${c ? '#course-' + esc(c.id) : '#watch'}" aria-label="Close video">${icon('close')}</a></div>
  <div class="stage"><div class="frame">${player}</div></div>
  <div class="wbot"><div class="notes">${v.about ? `<p class="prose" style="font-size:14px">${esc(v.about)}</p>` : ''}${(s.notes || []).slice(-6).map(n => `<div class="n1"><i aria-hidden="true">${esc(initials(name))}</i><div><b>${esc(name)}</b>${esc(n)}</div></div>`).join('')}${nx ? `<a class="btn alt small" style="align-self:flex-start" href="#video-${esc(slug(nx.id))}">Next: ${esc(nx.title)}</a>` : ''}<form data-form="vnote"><input type="hidden" name="id" value="${esc(v.id)}"><input name="t" id="vnote" aria-label="Your notes" placeholder="Type a note to yourself..." maxlength="500" autocomplete="off"><button aria-label="Save note">${icon('send')}</button></form></div>
  <div class="acts">${url ? `<div><button class="glass solid" data-act="vshare" data-id="${esc(v.id)}" aria-label="Copy link">${icon('share')}</button>Share</div><div><button class="glass" data-act="vseen" data-id="${esc(v.id)}" aria-pressed="${!!s.seen}" aria-label="Mark as watched">${icon('check')}</button>Watched</div>` : ''}<button class="glass love" data-act="vlove" data-id="${esc(v.id)}" aria-pressed="${!!s.love}" aria-label="Save video">${icon('heart')}</button>${v.own ? `<button class="glass" data-act="ask-del-video" data-id="${esc(v.id)}" aria-label="Delete video">${icon('trash')}</button>` : ''}</div></div></div>`;
}
// Video files remember where you stopped and mark themselves watched at the end. Media events don't bubble, so listen on the way down.
let lastSave = 0;
addEventListener('loadedmetadata', e => { const at = e.target.dataset?.id && st(e.target.dataset.id).at; if (at && at < e.target.duration - 5) e.target.currentTime = at; }, true);
addEventListener('timeupdate', e => { const id = e.target.dataset?.id; if (!id || Date.now() - lastSave < 5000) return; lastSave = Date.now(); store.put('watch', { ...st(id), at: Math.floor(e.target.currentTime) }); }, true);
addEventListener('ended', e => { const id = e.target.dataset?.id; if (!id) return; store.put('watch', { ...st(id), at: 0, seen: true }); $('[data-act=vseen]')?.setAttribute('aria-pressed', 'true'); toast('Lesson complete'); }, true);
const newVideo = () => sheet('Add a video', `<form data-form="video" class="s16"><label class="f">Title<input name="title" id="v-title" required maxlength="140"></label><label class="f">Link<input name="url" id="v-url" type="url" required placeholder="https://"><small>YouTube, Vimeo or a link to a video file</small></label><label class="f">Topic<input name="category" id="v-cat" maxlength="40"></label><label class="f">What it covers<textarea name="about" id="v-about" maxlength="600"></textarea></label><p class="late" id="v-err" role="alert"></p><button class="btn">Add video</button>${deviceNote('Videos you add are saved')}</form>`);

/* ---------- Quizzes and games ---------- */
const GAMES = [
  { id: 'stance', ic: 'flag', name: 'Support or oppose', text: 'One minute. How many of our positions can you call?' },
  { id: 'match', ic: 'tools', name: 'Position match', text: 'Pair five issues with where we stand on them.' },
  { id: 'cards', ic: 'news', name: 'Flash cards', text: 'Read the issue, say our position out loud, then flip.' }
];
export function learnPage() {
  const top = id => store.get('games', id)?.best;
  return `<div class="stack">${back('#explore', 'Quizzes and games')}<a class="hero" href="#quiz">${cover({ seed: 'quizzer', topic: 'speech' })}<span class="tag">Quizzer</span><p class="by">Know our positions cold</p><h2>Policy Quizzer</h2><p class="meta"><span>${plural(D.decks.length, 'deck')}</span><span>Daily five</span><span>Practice what you missed</span></p></a>
  <section class="s8"><h2 class="t20">Games</h2>${D.issues.length >= 5 ? `<div>${GAMES.map(g => item('#game-' + g.id, g.ic, g.name, g.text + (top(g.id) ? ` Best: ${top(g.id)}.` : ''))).join('')}</div>` : empty('flag', 'Games are on the way', 'They open once the position guide is loaded.')}</section>${deviceNote('Best scores are saved')}</div>`;
}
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
    if (g.over) return `<div class="s16"><div class="pov"><h2>${g.right} right in a minute</h2><p class="prose">${g.beat ? 'That\'s your best yet.' : `Your best is ${store.get('games', 'stance')?.best || g.right}.`} You answered ${g.n}.</p></div>${g.missed.length ? `<section class="s8"><h3 class="t16">Ones to review</h3>${g.missed.slice(0, 6).map(m => `<a class="panel s8" href="#pov-${esc(m.i.id)}"><span class="prio ${m.yes ? '' : 'p3'}">We ${m.yes ? 'support' : 'oppose'} this</span><span class="prose">${esc(m.t)}</span></a>`).join('')}</section>` : ''}<button class="btn" data-act="game-new">Play again</button></div>`;
    if (!g.on) return `<div class="s16"><p class="prose">You'll see one idea at a time. Call it: do we support it or oppose it? The clock runs for 60 seconds.</p><button class="btn" data-act="stance-go">Start the clock</button></div>`;
    const c = g.list[g.n % g.list.length];
    return `<div class="s16"><div class="nums"><div><b id="secs">${g.left}</b>seconds left</div><div><b>${g.right}</b>right</div><div><b>${g.run}</b>in a row</div></div><div class="panel s8" style="min-height:150px"><p class="sub">${esc(c.i.title)}</p><p class="t20">${esc(c.t)}</p></div><div class="two"><button class="btn" data-act="stance" data-v="1">Support</button><button class="btn" style="background:#c9161a" data-act="stance" data-v="0">Oppose</button></div><p role="status" class="${g.last && !g.last.ok ? 'late' : 'sub'}">${g.last ? (g.last.ok ? 'Right.' : `We ${g.last.yes ? 'support' : 'oppose'} that one.`) : ''}</p></div>`;
  }
  if (g.id === 'match') {
    if (g.done.length === g.a.length) return `<div class="s16"><div class="pov"><h2>All five matched in ${plural(g.tries, 'try').replace(/trys$/, 'tries')}</h2><p class="prose">${g.tries === 5 ? 'A perfect round.' : 'Five is perfect. Go again with new issues.'}</p></div><button class="btn" data-act="game-new">New round</button></div>`;
    return `<div class="s16"><p class="sub" role="status">${g.msg || (g.pick ? `Now tap our position on ${esc(issueName(g.pick))}.` : 'Tap an issue, then tap our position on it.')}</p><div class="pills wrap">${g.a.map(i => `<button class="pill big" data-act="match-a" data-v="${esc(i.id)}" aria-pressed="${g.pick === i.id}"${g.done.includes(i.id) ? ' disabled' : ''}>${g.done.includes(i.id) ? icon('check', 16) : ''}${esc(i.title)}</button>`).join('')}</div><div class="s8">${g.b.map(i => `<button class="opt${g.done.includes(i.id) ? ' right' : g.bad === i.id ? ' wrong' : ''}" data-act="match-b" data-v="${esc(i.id)}"${g.done.includes(i.id) ? ' disabled' : ''}><span>${esc(i.summary)}</span></button>`).join('')}</div></div>`;
  }
  if (g.n >= g.list.length) return `<div class="s16"><div class="pov"><h2>You've been through every card</h2><p class="prose">Shuffle them and go again, or test yourself in the quizzer.</p></div><div class="row"><button class="btn" data-act="game-new">Shuffle and restart</button><a class="btn alt" href="#quiz">Open the quizzer</a></div></div>`;
  const c = g.list[g.n];
  return `<div class="s16"><p class="sub">Card ${g.n + 1} of ${g.list.length}</p><button class="flash${g.back ? ' back-side' : ''}" data-act="card-flip" aria-live="polite">${g.back ? `<span class="sub">${esc(c.title)}</span><b>${esc(c.summary)}</b>${c.points?.[0] ? `<span>${esc(pt(c.points[0]))}</span>` : ''}` : `<span class="sub">Where do we stand on</span><b>${esc(c.title)}</b><span class="sub">Tap to flip</span>`}</button><div class="row">${g.back ? '<button class="btn" data-act="card-next">I knew it</button><button class="btn alt" data-act="card-later">Show me again later</button>' : '<button class="btn" data-act="card-flip">Flip the card</button>'}<a class="link" href="#pov-${esc(c.id)}">Full position</a></div></div>`;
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
  vshare: el => { const v = videos().find(x => x.id === el.dataset.id); copy(new URL(src(v.url), location.href).href, 'Video link copied'); },
  'ask-del-video': el => confirmDelete(store.get('videos', el.dataset.id).title, 'del-video', el.dataset.id),
  'del-video': el => { store.remove('videos', el.dataset.id); closeSheet(); location.hash = '#watch'; }
});
export const learnForms = render => ({
  quiz: f => { const d = formData(f); if (startQuiz({ kind: 'issue', id: d.issue, n: +d.n })) goPlay(render); },
  video: f => { const d = formData(f); if (!safeUrl(d.url) || !/^https:/.test(d.url)) { $('#v-err').textContent = 'Use a full link that starts with https://'; return; } store.put('videos', d); closeSheet(); location.hash = '#watch'; render(); toast('Video added'); },
  vnote: f => { const d = formData(f); if (!d.t) return; const s = st(d.id); (s.notes ||= []).push(d.t); store.put('watch', s); render(); $('#vnote').focus(); }
});
