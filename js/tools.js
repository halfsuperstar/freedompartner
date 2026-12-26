import { icon } from './icons.js';
import { store } from './store.js';
import { $, D, esc, iso, addDays, nice, full, isDate, sheet, closeSheet, toast, copy, download, saved, confirmDelete, formData, back, item, empty, plural, slug, steps, more, pills } from './util.js';
import { newEvent } from './calendar.js';
import { planItem } from './planner.js';

export const TOOLS = [
  { href: '#ideas', ic: 'bulb', name: 'Event Ideas', long: 'Event Idea Generator', sub: 'Plan', text: 'Answer four questions and get events to run.' },
  { href: '#checklists', ic: 'checks', name: 'Checklist', long: 'Event checklist', sub: 'Plan', text: 'What to do and when.' },
  { href: '#assess-event', ic: 'shield', name: 'Event Security', long: 'Event security', sub: 'Stay safe', text: 'Find your risk level and what to do.' },
  { href: '#assess-office', ic: 'building', name: 'Office Security', long: 'Office security', sub: 'Stay safe', text: 'Check your office, room by room.' },
  { href: '#learn', ic: 'quiz', name: 'Policy Quizzer', long: 'Policy Quizzer', sub: 'Learn', text: 'Quizzes and games on our positions.' }
];
const KIND = { event: 'shield', venue: 'pin', office: 'building' };
const done = c => { const n = c.items.filter(i => i.done).length; return [n, c.items.length, Math.round(100 * n / (c.items.length || 1))]; };
export const questions = kind => (D.assess[kind]?.sections || []).flatMap((s, i) => s.q.map((q, j) => ({ ...q, k: `${i}-${j}`, part: i, sec: s.name })));
const answered = a => { const q = questions(a.kind); return [q.filter(x => a.ans[x.k]?.v).length, q.length]; };
const checkItem = c => { const [n, m] = done(c); return item('#checklist-' + c.id, 'checks', c.name, `${n} of ${m} done`); };
const assessItem = a => item('#assessment-' + a.id, KIND[a.kind], a.name, status(a));
function status(a) {
  const [n, m] = answered(a), title = D.assess[a.kind]?.title || '';
  if (n < m) return `${title}, ${n} of ${m} answered`;
  const r = riskLevel(a); return r ? `${title}, ${r.level.toLowerCase()} risk` : `${title}, ${plural(gaps(a).length, 'thing')} to fix`;
}

export function toolsPage() {
  const work = [...store.list('plans').map(planItem), ...store.list('checklists').map(checkItem), ...store.list('assessments').map(assessItem)];
  return `<div class="stack"><h1 class="t20">Tools</h1><div class="cols"><section>${TOOLS.map(t => item(t.href, t.ic, t.long, t.text)).join('')}${item('#calendar', 'calendar', 'Calendar', 'Events, trainings and deadlines.')}</section><div class="stack"><section class="s8"><h2 class="t16">Your work</h2>${work.length ? `<div>${work.join('')}</div>${saved()}` : '<p class="sub">Anything you start is saved here.</p>'}</section>${more('Back up my work', `<p class="sub">Your work is saved on this device only, for now. Save a copy to keep it safe or move it to another device.</p><div class="row"><button class="btn alt small" data-act="backup">Save a copy</button><button class="btn alt small" data-act="restore">Load a copy</button></div><input type="file" id="restore-file" accept=".json,application/json" aria-label="Choose your saved copy" hidden>`)}</div></div></div>`;
}

/* Event checklist */
export function checklistsPage() {
  const l = store.list('checklists').sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="stack narrow">${back('#tools', 'Event checklist')}${l.length ? `<div>${l.map(checkItem).join('')}</div>` : empty('checks', 'No checklists yet', 'Tell us the date and we\'ll list what to do and when.')}<button class="btn wide" data-act="new-checklist">New checklist</button>${l.length ? saved() : ''}</div>`;
}
export const newChecklist = (p = {}) => sheet('New checklist', `<form data-form="checklist" class="s16"><input type="hidden" name="plan" value="${esc(p.id || '')}"><label class="f">Event name<input name="name" id="c-name" required maxlength="100" value="${esc(p.title || '')}"></label><label class="f">Event date<input type="date" name="date" id="c-date" required value="${esc(p.date || addDays(iso(), 42))}"></label><fieldset><legend class="f">Tick what's true</legend>${D.checklist.features.map(f => `<label class="chk"><input type="checkbox" name="${f.id}" id="c-${f.id}"><span>${esc(f.label)}</span></label>`).join('')}</fieldset><button class="btn wide">Make my checklist</button></form>`);
let view = 'todo';
// To-do is grouped by when, so the next thing to do is always on top.
function groups(c) {
  const t = iso(), g = { 'Past due': [], 'This week': [], 'Coming up': [], 'Event day': [], 'After the event': [] };
  for (const i of c.items.filter(i => !i.done).sort((a, b) => a.due.localeCompare(b.due))) g[i.due < t ? 'Past due' : i.due > c.date ? 'After the event' : i.due === c.date ? 'Event day' : i.due <= addDays(t, 7) ? 'This week' : 'Coming up'].push(i);
  return Object.entries(g).filter(([, l]) => l.length);
}
const task = (c, i) => { const k = c.items.indexOf(i); return `<div class="lrow"><label class="chk"><input type="checkbox" data-change="tick" data-id="${esc(c.id)}" data-i="${k}"${i.done ? ' checked' : ''}><span>${esc(i.t)}${i.hint ? `<small>${esc(i.hint)}</small>` : ''}</span></label><button class="who" data-act="task" data-id="${esc(c.id)}" data-i="${k}" aria-label="Change date or person for ${esc(i.t)}"><b class="${!i.done && i.due < iso() ? 'late' : ''}">${esc(nice(i.due))}</b>${esc(i.owner || 'Edit')}</button></div>`; };
export function checklistPage(id) {
  const c = store.get('checklists', id);
  if (!c) return `<div class="stack">${back('#checklists', 'Checklist not found')}<p class="sub">It may be on another device.</p></div>`;
  const [n, m, p] = done(c), fin = c.items.filter(i => i.done);
  return `<div class="stack narrow">${back('#checklists', c.name, `<button class="round" data-act="ask-del-checklist" data-id="${esc(id)}" aria-label="Delete checklist">${icon('trash', 20)}</button>`)}<div class="s8"><p class="meta"><span>${esc(nice(c.date, { weekday: 'short', month: 'short', day: 'numeric' }))}</span><span>${n} of ${m} done</span></p><div class="bar" role="progressbar" aria-label="Done" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div></div>
  ${pills([['todo', 'To do'], ['done', 'Done']], view, 'cl-view', 'Show tasks')}
  ${view === 'todo' ? groups(c).map(([g, l]) => `<section><h2 class="t16">${g}</h2>${l.map(i => task(c, i)).join('')}</section>`).join('') || '<p class="t16">All done. Nice work.</p>' : fin.length ? `<section>${fin.map(i => task(c, i)).join('')}</section>` : '<p class="sub">Tasks you tick move here.</p>'}
  <div class="row"><button class="btn" data-act="add-task" data-id="${esc(id)}">Add a task</button><button class="btn alt" data-act="copy-checklist" data-id="${esc(id)}">Copy list</button></div>${saved()}</div>`;
}

/* Security: event, venue and office share one flow. One part to a screen, then the result. */
export function assessPage(kind) {
  const T = D.assess[kind]; if (!T) return `<div class="stack">${back('#tools', 'Not available')}</div>`;
  const l = store.list('assessments').filter(a => a.kind === kind).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="stack narrow">${back(kind === 'venue' ? '#assess-event' : '#tools', T.title)}<p class="prose">${esc(T.intro)} It takes about ${T.minutes} minutes.</p><form data-form="assess" class="s16"><input type="hidden" name="kind" value="${esc(kind)}"><label class="f">${kind === 'office' ? 'Which office?' : 'Which event?'}<input name="name" id="a-name" required maxlength="120"></label><button class="btn wide">Start</button></form>
  ${l.length ? `<section><h2 class="t16">Past checks</h2>${l.map(assessItem).join('')}</section>` : ''}
  ${kind === 'event' ? `<section><h2 class="t16">At the venue</h2>${item('#assess-venue', 'pin', 'Venue check', 'Exits, doors and emergency plans')}</section>` : ''}
  <p class="note">${esc(T.draft || 'This is a checklist, not a professional security review.')} In danger right now? Call 911.</p>${T.sources.length ? more('Where these questions come from', `<div class="sources">${T.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join('')}</div>`) : ''}</div>`;
}
const PRIO = { 3: 'Fix first', 2: 'Fix soon', 1: 'Nice to have' };
const gaps = a => D.assess[a.kind]?.risk ? [] : questions(a.kind).filter(q => a.ans[q.k]?.v === 'no').sort((x, y) => y.w - x.w);
// Risk level for an event. Nothing shows until every question is answered, and an answer that names a
// specific threat sets a floor, so a known plan to disrupt an event can never come out Low.
export function riskLevel(a) {
  const T = D.assess[a.kind], q = questions(a.kind); if (!T?.risk || q.some(x => !a.ans[x.k]?.v)) return null;
  const yes = q.filter(x => a.ans[x.k].v === 'yes'), at = l => T.levels.findIndex(x => x.level === l);
  let i = T.levels.reduce((r, l, k) => yes.length >= l.min ? k : r, 0); const floor = yes.filter(x => x.floor && at(x.floor) > i).sort((x, y) => at(y.floor) - at(x.floor))[0];
  if (floor) i = at(floor.floor);
  return { ...T.levels[i], i, yes, raised: floor?.t || '', actions: T.levels.slice(0, i + 1).reverse().flatMap(l => l.actions) };
}
export function assessmentPage(id) {
  const a = store.get('assessments', id);
  if (!a) return `<div class="stack">${back('#tools', 'Check not found')}<p class="sub">It may be on another device.</p></div>`;
  const T = D.assess[a.kind], S = T.sections, p = a.part || 0;
  if (p >= S.length) return result(a);
  return `<div class="stack narrow">${back('#assess-' + a.kind, a.name)}${steps(p + 1, S.length)}<h2 class="t20">${esc(S[p].name)}</h2><div>${S[p].q.map((q, j) => qRow(a, q, `${p}-${j}`)).join('')}</div>
  <div class="row"><button class="btn" data-act="part" data-id="${esc(id)}" data-n="1">${p + 1 < S.length ? 'Next' : 'See the result'}</button>${p ? `<button class="btn alt" data-act="part" data-id="${esc(id)}" data-n="-1">Back</button>` : ''}</div></div>`;
}
const qRow = (a, q, k) => { const r = a.ans[k] || {}, risk = D.assess[a.kind].risk; return `<fieldset class="q${risk ? ' risk' : ''}" data-q="${k}"><legend class="vh">${esc(q.t)}</legend><p>${esc(q.t)}${q.hint ? `<small>${esc(q.hint)}</small>` : ''}</p><div class="seg">${[['yes', 'Yes'], ['no', 'No'], ['na', 'Doesn\'t apply']].map(([v, t]) => `<label class="${v}"><input type="radio" name="q${k}" value="${v}" data-change="answer" data-id="${esc(a.id)}" data-k="${k}"${r.v === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><div data-fix>${fix(a, q, k)}</div></fieldset>`; };
const fix = (a, q, k) => !D.assess[a.kind].risk && a.ans[k]?.v === 'no' ? `<div class="s8"><p class="tip">${esc(q.f)}</p><label class="f"><span class="vh">Note</span><input data-change="note" data-id="${esc(a.id)}" data-k="${k}" id="n${k}" maxlength="300" placeholder="Who will fix it, and by when?" value="${esc(a.ans[k].note || '')}"></label></div>` : '';
function result(a) {
  const T = D.assess[a.kind], left = questions(a.kind).filter(q => !a.ans[q.k]?.v), r = riskLevel(a), g = gaps(a), first = g.filter(q => q.w === 3).length;
  const top = left.length ? `<div class="pov"><h2 class="t20">${plural(left.length, 'question')} left</h2><p class="prose">${T.risk ? 'You\'ll get a risk level once every question is answered.' : 'Finish these to see everything that needs fixing.'}</p></div><button class="btn wide" data-act="part-go" data-id="${esc(a.id)}" data-v="${left[0].part}">Finish the questions</button>`
    : r ? `<div class="pov"><p class="sub">Risk level</p><h2 class="big">${esc(r.level)}</h2><p class="prose">${esc(r.headline)}.</p>${r.raised ? `<p class="deeper">It's ${esc(r.level.toLowerCase())} because you said yes to: ${esc(r.raised)}</p>` : ''}</div>`
      : `<div class="pov"><h2 class="big">${g.length ? plural(g.length, 'thing') + ' to fix' : 'Nothing to fix'}</h2><p class="prose">${first ? `Do the ${first === 1 ? 'one' : first} marked Fix first ${a.kind === 'venue' ? 'before you open the doors' : 'right away'}.` : g.length ? 'None of them is urgent.' : 'Every answer looks good.'}</p></div>`;
  return `<div class="stack narrow">${back('#assess-' + a.kind, a.name, `<button class="round" data-act="ask-del-assess" data-id="${esc(a.id)}" aria-label="Delete check">${icon('trash', 20)}</button>`)}${top}${T.draft && r ? `<p class="note">${esc(T.draft)}</p>` : ''}
  ${r ? `<section class="s16"><h2 class="t16">What to do</h2><ul class="dots">${r.actions.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  ${g.length ? `<section><h2 class="t16">What to fix</h2>${g.map(q => `<div class="q"><span class="prio p${q.w}">${PRIO[q.w]}</span><p>${esc(q.f)}</p>${a.ans[q.k].note ? `<span class="sub">${esc(a.ans[q.k].note)}</span>` : ''}</div>`).join('')}</section>` : ''}
  <div class="row"><button class="btn${left.length ? ' alt' : ''}" data-act="copy-assess" data-id="${esc(a.id)}">Copy report</button><button class="btn alt" data-act="save-assess" data-id="${esc(a.id)}">Download</button><button class="btn alt" data-act="part-go" data-id="${esc(a.id)}" data-v="0">Change answers</button></div>${saved()}</div>`;
}
export function report(a) {
  const [n, m] = answered(a), g = gaps(a), qs = questions(a.kind), T = D.assess[a.kind], r = riskLevel(a), out = [T.title, a.name, [full(a.date), a.place, a.count && a.count + ' people'].filter(Boolean).join(', '), ''], list = (h, l) => l.length ? out.push(h, ...l, '') : 0;
  if (T.risk) {
    out.push(r ? `Risk level: ${r.level}. ${r.headline}.` : `Not finished: ${n} of ${m} answered, so there is no risk level yet.`);
    if (r?.raised) out.push(`It's ${r.level.toLowerCase()} because of a yes to: ${r.raised}`);
    out.push(T.draft, ''); list('Answered yes', qs.filter(q => a.ans[q.k]?.v === 'yes').map(q => '- ' + q.t)); if (r) list('What to do', r.actions.map(x => '- ' + x));
  } else { out.push(`${n} of ${m} answered, ${plural(g.length, 'thing')} to fix`, ''); for (const w of [3, 2, 1]) list(PRIO[w], g.filter(q => q.w === w).map(q => `- ${q.t}\n  Fix: ${q.f}${a.ans[q.k].note ? `\n  Note: ${a.ans[q.k].note}` : ''}`)); }
  if (n < m) list('Not answered', qs.filter(q => !a.ans[q.k]?.v).map(q => '- ' + q.t));
  return out.join('\n').trim() + '\n';
}
const newAssess = o => { const a = store.put('assessments', { date: iso(), part: 0, ans: {}, ...o }); location.hash = '#assessment-' + a.id; };
export const startAssess = (p, kind) => newAssess({ kind, name: p.title, place: p.location, count: p.count || '', plan: p.id });

const list = id => store.get('checklists', id), check = id => store.get('assessments', id);
export const toolActs = render => ({
  'new-checklist': () => newChecklist(),
  'cl-view': el => { view = el.dataset.v; render(); $(`[data-act=cl-view][data-v=${view}]`)?.focus(); },
  'add-task': el => sheet('Add a task', `<form data-form="task" class="s16"><input type="hidden" name="id" value="${esc(el.dataset.id)}"><label class="f">Task<input name="t" id="o-t" maxlength="160" required></label><label class="f">Due<input type="date" name="due" id="o-due" required value="${esc(list(el.dataset.id).date)}"></label><label class="f">Who will do it?<input name="owner" id="o-name" maxlength="60"></label><button class="btn wide">Add task</button></form>`),
  task: el => { const i = list(el.dataset.id).items[+el.dataset.i]; sheet(i.t, `<form data-form="task" class="s16"><input type="hidden" name="id" value="${esc(el.dataset.id)}"><input type="hidden" name="i" value="${+el.dataset.i}"><label class="f">Who will do it?<input name="owner" id="o-name" maxlength="60" value="${esc(i.owner || '')}"></label><label class="f">Due<input type="date" name="due" id="o-due" required value="${esc(i.due)}"></label><div class="row"><button class="btn">Save</button><button type="button" class="btn danger" data-act="del-task" data-id="${esc(el.dataset.id)}" data-i="${+el.dataset.i}">Remove task</button></div></form>`); },
  'del-task': el => { const c = list(el.dataset.id); c.items.splice(+el.dataset.i, 1); store.put('checklists', c); closeSheet(); render(); toast('Task removed'); },
  'ask-del-checklist': el => confirmDelete(list(el.dataset.id).name, 'del-checklist', el.dataset.id),
  'del-checklist': el => { store.remove('checklists', el.dataset.id); closeSheet(); location.hash = '#checklists'; },
  'copy-checklist': el => { const c = list(el.dataset.id); copy(`${c.name}\n${full(c.date)}\n\n` + [...c.items].sort((a, b) => a.due.localeCompare(b.due)).map(i => `[${i.done ? 'x' : ' '}] ${nice(i.due)}: ${i.t}${i.owner ? ` (${i.owner})` : ''}`).join('\n')); },
  part: el => { const a = check(el.dataset.id); a.part = Math.max(0, (a.part || 0) + +el.dataset.n); store.put('assessments', a); render(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); },
  'part-go': el => { const a = check(el.dataset.id); a.part = +el.dataset.v; store.put('assessments', a); render(); scrollTo(0, 0); },
  'ask-del-assess': el => confirmDelete(check(el.dataset.id).name, 'del-assess', el.dataset.id),
  'del-assess': el => { const k = check(el.dataset.id).kind; store.remove('assessments', el.dataset.id); closeSheet(); location.hash = '#assess-' + k; },
  'copy-assess': el => copy(report(check(el.dataset.id)), 'Report copied'),
  'save-assess': el => { const a = check(el.dataset.id); download(`${slug(a.name) || 'security'}-check.txt`, report(a)); }
});
export const toolForms = render => ({
  checklist: f => {
    const d = formData(f); if (!isDate(d.date) || !d.name) return;
    const items = D.checklist.sections.flatMap(p => p.items.filter(i => !i.if || d[i.if]).map(i => ({ t: i.t, hint: i.hint || '', d: i.d, due: addDays(d.date, -i.d), done: false })));
    const c = store.put('checklists', { name: d.name, date: d.date, plan: d.plan, items }); view = 'todo'; closeSheet(); location.hash = '#checklist-' + c.id;
  },
  task: f => { const d = formData(f), c = list(d.id); if (d.i === undefined) { if (!d.t) return; c.items.push({ t: d.t, hint: '', due: d.due, owner: d.owner, done: false }); } else { const i = c.items[+d.i]; if (i.due !== d.due) delete i.d; Object.assign(i, { owner: d.owner, due: d.due }); } store.put('checklists', c); closeSheet(); render(); toast('Saved'); },
  assess: f => { const d = formData(f); if (d.name) newAssess(d); }
});
export const toolChanges = render => ({
  tick: el => { const c = list(el.dataset.id), i = c.items[+el.dataset.i]; i.done = el.checked; store.put('checklists', c); const y = scrollY; render(); scrollTo(0, y); toast(i.done ? 'Done' : 'Back on your list'); },
  answer: el => { const a = check(el.dataset.id), k = el.dataset.k; a.ans[k] = { ...a.ans[k], v: el.value }; store.put('assessments', a); el.closest('[data-q]').querySelector('[data-fix]').innerHTML = fix(a, questions(a.kind).find(q => q.k === k), k); },
  note: el => { const a = check(el.dataset.id); a.ans[el.dataset.k].note = el.value.trim(); store.put('assessments', a); }
});
export const checklistDue = () => store.list('checklists').flatMap(c => { const o = c.items.filter(i => !i.done && i.due <= addDays(iso(), 7)); return o.length ? [{ href: '#checklist-' + c.id, name: c.name, n: o.length, late: o.filter(i => i.due < iso()).length }] : []; });
