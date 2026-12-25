// Event Idea Generator: four taps, then events that fit. A kept event fills in the checklist and security questions.
import { icon } from './icons.js';
import { store } from './store.js';
import { $, D, esc, iso, addDays, full, nice, shuffle, time, toast, copy, saved, confirmDelete, closeSheet, formData, back, item, empty, issue, issueName, shortName, plural, sheet, more, steps } from './util.js';
import { cover } from './covers.js';
import { newEvent } from './calendar.js';

const blank = () => ({ audience: '', topic: '', teacher: '', where: '' });
let t = blank(), page = 0;
const formats = () => D.ideas.formats || [], fmt = id => formats().find(f => f.id === id);
const lower = s => s.replace(/^([A-Z])(?=[a-z])/, c => c.toLowerCase());
const fill = (s, id) => esc(s.replaceAll('{issue}', id ? lower(issueName(id)) : 'your issue'));
const pick = l => shuffle(l)[0];
const STEPS = [
  { k: 'audience', q: 'Who is it for?', own: 'Someone else', list: () => D.planner.audiences.map(a => [a.name, a.name]) },
  { k: 'topic', q: 'What is it about?', list: () => fitFirst(D.issues.map(i => i.id), D.planner.audiences.find(a => a.name === t.audience)?.issues).map(id => [id, shortName(id)]) },
  { k: 'teacher', q: 'Who should speak?', own: 'Someone else', list: () => { const l = D.planner.teachers.filter(x => !t.topic || x.issues.includes(t.topic)); return (l.length ? l : D.planner.teachers).map(a => [a.name, a.name]); } },
  { k: 'where', q: 'Where will it be?', list: () => D.ideas.settings.map(s => [s, s]) }
];
const fitFirst = (all, fit) => fit ? [...fit.filter(i => all.includes(i)), ...all.filter(i => !fit.includes(i))] : all;
const chosen = () => [t.audience, shortName(t.topic), t.teacher, t.where].filter(Boolean);

// #ideas starts over, #ideas-1 to #ideas-4 ask the questions, #ideas-pick shows the events.
export function ideasPage(arg) {
  if (arg === 'pick') return pickPage();
  if (issue(arg)) { t = { ...blank(), topic: arg }; arg = '1'; }
  const n = Math.min(4, Math.max(1, +arg || 1)); if (!arg) t = blank();
  const s = STEPS[n - 1], list = s.list(), mine = t[s.k] && !list.some(([v]) => v === t[s.k]), plans = store.list('plans');
  return `<div class="stack narrow">${back(n > 1 ? `#ideas-${n - 1}` : '#tools', 'Event Idea Generator')}${steps(n, 4)}<h2 class="t20">${s.q}</h2>
  <div class="pills wrap">${list.map(([v, l]) => `<button class="pill big" data-act="idea-set" data-k="${s.k}" data-n="${n}" data-v="${esc(v)}" aria-pressed="${t[s.k] === v}">${esc(l)}</button>`).join('')}${mine ? `<button class="pill big" aria-pressed="true" data-act="idea-own" data-k="${s.k}" data-n="${n}">${esc(t[s.k])}</button>` : ''}${s.own ? `<button class="pill big" data-act="idea-own" data-k="${s.k}" data-n="${n}">${s.own}</button>` : ''}</div>
  <div class="row"><button class="btn alt" data-act="idea-skip" data-n="${n}">Skip</button><button class="btn alt" data-act="idea-any">${icon('bulb', 20)}Surprise me</button></div>
  ${n === 1 && plans.length ? `<section><h2 class="t16">Your events</h2>${plans.map(planItem).join('')}</section>` : ''}</div>`;
}
export const planItem = p => item('#plan-' + p.id, 'flag', p.title, p.date ? nice(p.date) : 'No date yet');
const fitting = () => { const l = formats().filter(f => !t.where || f.settings.includes(t.where)); return l.length ? l : formats(); };
const eventCard = x => `<a class="card" href="#format-${esc(x.id)}"><div class="pic">${cover({ seed: x.id + t.topic, topic: t.topic ? issueName(t.topic) : 'event' })}<b>${esc(x.settings.includes(t.where) ? t.where : x.settings[0])}</b></div><div class="body"><p class="meta"><span>${esc(D.ideas.sizes[x.size[0]])} people</span></p><h3>${esc(x.name)}</h3><p class="src">Plan ${plural(x.weeks, 'week')} ahead</p></div></a>`;
function pickPage() {
  const l = fitting(), show = l.slice(page * 4, page * 4 + 4);
  return `<div class="stack narrow">${back('#ideas-4', 'Pick an event')}${chosen().length ? `<p class="sub">${esc(chosen().join(', '))}</p>` : ''}<div class="s20">${show.map(eventCard).join('')}</div><div class="row">${l.length > 4 ? '<button class="btn alt" data-act="idea-more">Show others</button>' : ''}<a class="btn alt" href="#ideas">Start over</a></div></div>`;
}
const body = (x, topic, open) => {
  const I = issue(topic);
  return more('How it runs', `<ol class="steps">${x.run.map(r => `<li><span>${fill(r, topic)}</span></li>`).join('')}</ol>`, open) + (I ? more('What to say', `<p class="prose">${esc(I.summary)}</p><ul class="dots">${(I.points || []).slice(0, 3).map(p => `<li>${esc(p.text || p)}</li>`).join('')}</ul><a class="link" href="#pov-${esc(I.id)}">See our full position</a>`) : '') + more('What you need', `<ul class="dots">${x.need.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`) + more('Afterward', `<p class="prose">${esc(x.after)}</p>`);
};
export function formatPage(id) {
  const x = fmt(id); if (!x) return `<div class="stack">${back('#ideas', 'Event not found')}</div>`;
  return `<div class="stack narrow">${back('#ideas-pick', x.name)}<p class="prose">${fill(x.hook, t.topic)}</p><button class="btn wide" data-act="idea-keep" data-id="${esc(id)}">Use this event</button><div>${body(x, t.topic, true)}</div></div>`;
}

/* One kept event */
const crm = p => [['Title', p.title], ['Target audience', p.audience], ['Issue focus', issueName(p.topic)], ['Ideal messenger', p.teacher], ['Format', fmt(p.format)?.name], ['Date', p.date ? full(p.date) : ''], ['Location', p.location]].filter(([, v]) => v);
const job = (a, id, ic, title, sub, k = '') => `<button class="item" data-act="${a}" data-id="${esc(id)}" data-k="${k}"><span class="ic">${icon(ic)}</span><span class="g"><h3>${title}</h3><p>${esc(sub)}</p></span>${icon('next', 20)}</button>`;
export function planPage(id) {
  const p = store.get('plans', id), x = p && fmt(p.format);
  if (!x) return `<div class="stack">${back('#tools', 'Event not found')}<p class="sub">It may be on another device.</p></div>`;
  const cl = store.list('checklists').find(c => c.plan === id), as = store.list('assessments').filter(a => a.plan === id), sec = k => as.find(a => a.kind === k);
  const check = (k, title, sub) => sec(k) ? item('#assessment-' + sec(k).id, 'shield', title, 'Started ' + nice(sec(k).date)) : job('plan-assess', id, 'shield', title, sub, k);
  return `<div class="stack narrow">${back('#tools', 'Your event', `<button class="round" data-act="ask-del-plan" data-id="${esc(id)}" aria-label="Delete event">${icon('trash', 20)}</button>`)}<div class="hero">${cover({ seed: p.id, topic: p.topic ? issueName(p.topic) : 'event' })}<span class="tag">${esc(x.name)}</span><p class="by">${esc([p.audience && 'For ' + lower(p.audience), p.teacher && 'with ' + lower(p.teacher)].filter(Boolean).join(', '))}</p><h2>${esc(p.title)}</h2><p class="meta">${[p.date && nice(p.date, { weekday: 'short', month: 'short', day: 'numeric' }), time(p.start), p.location].filter(Boolean).map(m => `<span>${esc(m)}</span>`).join('')}</p></div>
  <button class="btn alt wide" data-act="plan-edit" data-id="${esc(id)}">Change details</button>
  <section><h2 class="t16">Next steps</h2>${cl ? item('#checklist-' + cl.id, 'checks', 'Checklist', `${cl.items.filter(i => i.done).length} of ${cl.items.length} done`) : job('plan-check', id, 'checks', 'Make the checklist', 'Every task, with a due date')}${check('event', 'Event security', '16 quick questions')}${check('venue', 'Venue check', 'For when you visit')}${job('plan-cal', id, 'calendar', 'Add it to the calendar', p.date ? nice(p.date) : 'Pick a date first')}</section>
  <div>${body(x, p.topic)}${more('Copy for i360 or AI', `<dl class="facts">${crm(p).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="row"><button class="btn alt small" data-act="plan-crm" data-id="${esc(id)}">Copy for i360</button><button class="btn alt small" data-act="plan-prompt" data-id="${esc(id)}">Make an AI prompt</button></div>`)}${p.notes ? more('Notes', `<p class="prose">${esc(p.notes)}</p>`) : ''}</div>${saved()}</div>`;
}
const editPlan = p => sheet('Event details', `<form data-form="plan" class="s16"><input type="hidden" name="id" value="${esc(p.id)}"><label class="f">Name<input name="title" id="p-title" maxlength="120" required value="${esc(p.title)}"></label><div class="two"><label class="f">Date<input type="date" name="date" id="p-date" value="${esc(p.date)}"></label><label class="f">Start<input type="time" name="start" id="p-start" value="${esc(p.start || '')}"></label></div><label class="f">Place<input name="location" id="p-loc" maxlength="160" value="${esc(p.location || '')}"></label><label class="f">Who it's for<input name="audience" id="p-aud" maxlength="80" value="${esc(p.audience)}"></label><label class="f">Speaker<input name="teacher" id="p-tea" maxlength="80" value="${esc(p.teacher)}"></label><label class="f">How many people<input name="count" id="p-count" inputmode="numeric" maxlength="6" value="${esc(p.count || '')}"></label><label class="f">Notes<textarea name="notes" id="p-notes" maxlength="2000">${esc(p.notes || '')}</textarea></label><button class="btn wide">Save</button></form>`);

/* AI prompt. The style decides which parts are asked for, so a quick brief stays quick. */
const PARTS = { 'Quick Brief': [], 'Marketing Pack': ['Promo Copy', 'Invite Email', 'Social Posts'], 'Speaker Prep': ['Talking Points', 'Objection Responses'] };
const ABOUT = { 'Full Planner': 'Agenda, talking points and promo copy', 'Quick Brief': 'A short overview and three points', 'Marketing Pack': 'Flyer words, invite email and posts', 'Speaker Prep': 'Talking points and tough questions' };
export function prompt(p, style) {
  const P = D.prompt, S = P.styles.find(s => s.name === style) || P.styles[0], I = issue(p.topic), names = PARTS[S.name] || P.outputs.filter(o => o.on).map(o => o.name);
  const parts = P.outputs.filter(o => names.includes(o.name)).map((o, i) => `${i + 1}. ${o.line}`);
  let s = P.template.replace('{audience}', p.audience || 'Open').replace('{topic}', I?.title || 'Open').replace('{speaker}', p.teacher || 'Open').replace('{format}', fmt(p.format)?.name || 'Open').replace('{outputs}', parts.length ? parts.join('\n') : 'A 2-paragraph overview and 3 talking points').replace('{style}', S.text);
  if (I) s += `\n\nAFP'S POSITION. USE ONLY THIS AND DON'T ADD OTHER POSITIONS.\n${I.summary}\n${(I.points || []).map(x => '• ' + (x.text || x)).join('\n')}`;
  return s;
}

const go = n => { location.hash = n > 4 ? '#ideas-pick' : '#ideas-' + n; };
export const planActs = (render, startChecklist, startAssess) => ({
  'idea-set': el => { t[el.dataset.k] = el.dataset.v; page = 0; go(+el.dataset.n + 1); },
  'idea-own': el => sheet(STEPS[el.dataset.n - 1].q, `<form data-form="idea-own" class="s16"><input type="hidden" name="k" value="${esc(el.dataset.k)}"><input type="hidden" name="n" value="${esc(el.dataset.n)}"><label class="f">Type it here<input name="v" id="own-v" maxlength="80" required></label><button class="btn wide">Next</button></form>`),
  'idea-skip': el => { t[STEPS[el.dataset.n - 1].k] = ''; page = 0; go(+el.dataset.n + 1); },
  'idea-any': () => { const a = t.audience && D.planner.audiences.find(x => x.name === t.audience) || pick(D.planner.audiences); t.audience ||= a.name; t.topic ||= pick(a.issues.filter(issue)); t.teacher ||= pick(D.planner.teachers.filter(x => x.issues.includes(t.topic)))?.name || ''; t.where ||= pick(D.ideas.settings); page = 0; go(5); },
  'idea-more': () => { page = (page + 1) * 4 >= fitting().length ? 0 : page + 1; render(); scrollTo(0, 0); },
  'idea-keep': el => { const x = fmt(el.dataset.id), p = store.put('plans', { title: x.name + (t.topic ? ': ' + shortName(t.topic) : ''), format: x.id, audience: t.audience, topic: t.topic, teacher: t.teacher, date: addDays(iso(), Math.max(x.weeks, 1) * 7), start: '', location: '', notes: '' }); t = blank(); location.hash = '#plan-' + p.id; toast('Saved. Now set the date and place.'); },
  'plan-edit': el => editPlan(store.get('plans', el.dataset.id)),
  'plan-check': el => startChecklist(store.get('plans', el.dataset.id)),
  'plan-assess': el => startAssess(store.get('plans', el.dataset.id), el.dataset.k),
  'plan-cal': el => { const p = store.get('plans', el.dataset.id); newEvent({ title: p.title, date: p.date || iso(), start: p.start, location: p.location }); },
  'plan-crm': el => copy(crm(store.get('plans', el.dataset.id)).map(([k, v]) => `${k}: ${v}`).join('\n')),
  'plan-prompt': el => sheet('What should the AI write?', `<p class="sub">Pick one, then paste it into the AI tool your team uses. Our position on the issue is included.</p><div>${D.prompt.styles.map(s => `<button class="item" data-act="prompt-copy" data-id="${esc(el.dataset.id)}" data-v="${esc(s.name)}"><span class="ic">${icon('copy', 20)}</span><span class="g"><h3>${esc(s.name)}</h3><p>${esc(ABOUT[s.name] || '')}</p></span></button>`).join('')}</div>`),
  'prompt-copy': el => { closeSheet(); copy(prompt(store.get('plans', el.dataset.id), el.dataset.v), 'Copied. Paste it into your AI tool.'); },
  'ask-del-plan': el => confirmDelete(store.get('plans', el.dataset.id).title, 'del-plan', el.dataset.id),
  'del-plan': el => { store.remove('plans', el.dataset.id); closeSheet(); location.hash = '#tools'; }
});
export const planForms = render => ({
  'idea-own': f => { const d = formData(f); if (!d.v) return; t[d.k] = d.v; page = 0; closeSheet(); go(+d.n + 1); },
  plan: f => { const d = formData(f); store.put('plans', { ...store.get('plans', d.id), ...d }); const c = store.list('checklists').find(c => c.plan === d.id); if (c && d.date && c.date !== d.date) { c.date = d.date; c.items.forEach(i => { if (i.d !== undefined) i.due = addDays(d.date, -i.d); }); store.put('checklists', c); toast('Saved. Your checklist dates moved too.'); } else toast('Saved'); closeSheet(); render(); }
});
