import { icon } from './icons.js';
import { store } from './store.js';
import { $, D, esc, iso, addDays, nice, full, isDate, sheet, closeSheet, toast, copy, download, deviceNote, confirmDelete, formData, back, item, empty, plural, slug } from './util.js';
import { newEvent } from './calendar.js';
import { planItem } from './planner.js';

export const TOOLS = [
  { href: '#planner', ic: 'bulb', name: 'Event Planner', long: 'Event Planner', sub: 'Ideas', text: 'Pick the Four T\'s, get event ideas that fit, and keep the one you like.' },
  { href: '#checklists', ic: 'checks', name: 'Checklist', long: 'Event checklist', sub: 'Events', text: 'Every task with a due date and an owner.' },
  { href: '#assess-event', ic: 'shield', name: 'Event Security', long: 'Event security assessment', sub: 'Safety', text: 'Sixteen questions, then a risk level and what to do about it.' },
  { href: '#assess-venue', ic: 'pin', name: 'Venue Walk', long: 'Venue walk-through', sub: 'Safety', text: 'Check exits, entrances and emergency plans on site.' },
  { href: '#assess-office', ic: 'building', name: 'Office Security', long: 'Office security assessment', sub: 'Safety', text: 'Doors, visitors, exits, devices and routines.' },
  { href: '#quiz', ic: 'quiz', name: 'Policy Quizzer', long: 'Policy Quizzer', sub: 'Learning', text: 'Practice our positions until you can explain them.' }
];

const KIND = { event: 'shield', venue: 'pin', office: 'building' }, T_ = k => D.assess[k]?.title || '';
const progress = c => { const n = c.items.filter(i => i.done).length; return [n, c.items.length, Math.round(100 * n / (c.items.length || 1))]; };
const answered = a => { const q = questions(a.kind); return [q.filter(x => a.ans[x.k]?.v).length, q.length]; };
export const questions = kind => (D.assess[kind]?.sections || []).flatMap((s, i) => s.q.map((q, j) => ({ ...q, k: `${i}-${j}`, sec: s.name })));

export function toolsPage() {
  const cl = store.list('checklists'), as = store.list('assessments'), pl = store.list('plans');
  return `<div class="stack">${back('#explore', 'Staff tools')}<div class="cols"><section>${TOOLS.map(t => item(t.href, t.ic, t.long, t.text)).join('')}</section>
  <section class="s16"><h2 class="t16">Your saved work</h2>${cl.length + as.length + pl.length ? `<div>${pl.map(planItem).join('')}${cl.map(c => { const [n, m] = progress(c); return item('#checklist-' + c.id, 'checks', c.name, `${n} of ${m} done${c.date ? ', event ' + nice(c.date) : ''}`); }).join('')}${as.map(a => { const [n, m] = answered(a); return item('#assessment-' + a.id, KIND[a.kind], a.name, `${T_(a.kind)}, ${n} of ${m} answered`); }).join('')}</div>` : '<p class="sub">Events, checklists and assessments you save will show here.</p>'}${deviceNote('Your work is saved')}</section></div></div>`;
}

/* Event checklist */
export function checklistsPage() {
  const l = store.list('checklists').sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  return `<div class="stack narrow">${back('#tools', 'Event checklists')}${l.length ? `<div>${l.map(c => { const [n, m] = progress(c); return item('#checklist-' + c.id, 'checks', c.name, `${n} of ${m} done${c.date ? ', event ' + nice(c.date) : ''}`); }).join('')}</div>` : empty('checks', 'No checklists yet', 'Start one with your event date, and every task gets a due date.')}<div class="row"><button class="btn" data-act="new-checklist">${icon('plus', 18)}New checklist</button></div>${deviceNote('Checklists are saved')}</div>`;
}
export const newChecklist = (p = {}) => sheet('New event checklist', `<form data-form="checklist" class="s16"><input type="hidden" name="plan" value="${esc(p.id || '')}"><label class="f">Event name<input name="name" id="c-name" required maxlength="100" value="${esc(p.title || '')}"></label><label class="f">Event date<input type="date" name="date" id="c-date" required value="${esc(p.date || addDays(iso(), 42))}"></label><fieldset class="s8"><legend class="f">What applies?</legend><div>${(D.checklist.features || []).map(f => `<label class="chk"><input type="checkbox" name="${f.id}" id="c-${f.id}"><span>${esc(f.label)}</span></label>`).join('')}</div></fieldset><button class="btn">Build my checklist</button></form>`);
let view = 'all';
export function checklistPage(id) {
  const c = store.get('checklists', id);
  if (!c) return `<div class="stack">${back('#checklists', 'Checklist not found')}<p class="sub">It may have been made on another device.</p></div>`;
  const [n, m, p] = progress(c), phases = [...new Set(c.items.map(i => i.phase))], today = iso();
  return `<div class="stack narrow">${back('#checklists', c.name, `<button class="round" data-act="ask-del-checklist" data-id="${esc(id)}" aria-label="Delete checklist">${icon('trash')}</button>`)}<div class="s8"><p class="meta"><span>${esc(full(c.date))}</span><span>${n} of ${m} done</span></p><div class="bar" role="progressbar" aria-label="Done" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div></div>
  <div class="pills" role="group" aria-label="Show tasks"><button class="pill" data-act="cl-view" data-v="all" aria-pressed="${view === 'all'}">All tasks</button><button class="pill" data-act="cl-view" data-v="soon" aria-pressed="${view === 'soon'}">Due this week</button><button class="pill" data-act="cl-view" data-v="open" aria-pressed="${view === 'open'}">Still open</button></div>
  ${phases.map(ph => { const it = c.items.filter(i => i.phase === ph && (view === 'all' || !i.done && (view === 'open' || i.due <= addDays(today, 7)))).sort((a, b) => a.due.localeCompare(b.due)); return it.length ? `<section><h2 class="t16">${esc(ph)}</h2>${it.map(i => { const k = c.items.indexOf(i); return `<div class="lrow"><label class="chk"><input type="checkbox" data-change="tick" data-id="${esc(id)}" data-i="${k}"${i.done ? ' checked' : ''}><span>${esc(i.t)}${i.hint ? `<small>${esc(i.hint)}</small>` : ''}</span></label><button class="who" data-act="cl-task" data-id="${esc(id)}" data-i="${k}" aria-label="Owner and due date for ${esc(i.t)}"><b class="${!i.done && i.due < today ? 'late' : ''}">${esc(nice(i.due))}</b>${esc(i.owner || 'Add owner')}</button></div>`; }).join('')}</section>` : ''; }).join('') || ''}${c.items.some(i => view === 'all' || !i.done && (view === 'open' || i.due <= addDays(today, 7))) ? '' : '<p class="sub">Nothing here. You\'re caught up.</p>'}
  <form data-form="add-item" class="s8"><input type="hidden" name="id" value="${esc(id)}"><label class="f" for="add-t">Add your own task</label><div class="row" style="flex-wrap:nowrap"><input class="line-in" id="add-t" name="t" maxlength="160" required><button class="btn small">Add</button></div></form>
  <div class="row"><button class="btn alt" data-act="copy-checklist" data-id="${esc(id)}">${icon('copy', 20)}Copy as text</button><button class="btn alt" data-act="checklist-cal" data-id="${esc(id)}">Put event on calendar</button></div>${deviceNote('This checklist is saved')}</div>`;
}

/* Security assessments */
export function assessPage(kind) {
  const T = D.assess[kind]; if (!T) return `<div class="stack">${back('#tools', 'Not available')}</div>`;
  const l = store.list('assessments').filter(a => a.kind === kind).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="stack narrow">${back('#tools', T.title)}<p class="prose">${esc(T.intro)}</p><form data-form="assess" class="panel s16"><input type="hidden" name="kind" value="${esc(kind)}"><label class="f">${kind === 'office' ? 'Office' : 'Event'}<input name="name" id="a-name" required maxlength="120"></label><div class="two"><label class="f">Date<input type="date" name="date" id="a-date" required value="${iso()}"></label><label class="f">Done by<input name="by" id="a-by" maxlength="80" value="${esc(store.get('profile', 'me')?.name || '')}"></label></div>${kind === 'event' ? '<div class="two"><label class="f">Place<input name="place" id="a-place" maxlength="160"></label><label class="f">Expected attendance<input name="count" id="a-count" inputmode="numeric" maxlength="6"></label></div>' : ''}<button class="btn">${kind === 'venue' ? 'Start walk-through' : 'Start assessment'}</button></form>${T.draft ? `<p class="fix">${esc(T.draft)}</p>` : ''}
  ${l.length ? `<section><h2 class="t16">Past assessments</h2>${l.map(a => { const [n, m] = answered(a), g = gaps(a).length; return item('#assessment-' + a.id, KIND[kind], a.name, `${nice(a.date)}, ${n} of ${m} answered, ${T.risk ? riskLevel(a)?.level ? riskLevel(a).level + ' risk' : 'not finished' : plural(g, 'open gap')}`); }).join('')}</section>` : ''}
  <p class="note">${icon('shield', 18)}<span>This is a working checklist, not a certified security review. Share the result with whoever handles security for your team. For immediate danger, call 911.</span></p>${deviceNote('Assessments are saved')}
  ${T.sources.length ? `<section class="sources"><h2 class="t16">Based on</h2>${T.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join('')}</section>` : ''}</div>`;
}
// Risk level for an event. Nothing shows until every question is answered, and an answer that names a
// specific threat sets a floor, so a known plan to disrupt an event can never come out Low.
export function riskLevel(a) {
  const T = D.assess[a.kind], q = questions(a.kind); if (!T?.risk || q.some(x => !a.ans[x.k]?.v)) return null;
  const yes = q.filter(x => a.ans[x.k].v === 'yes'), at = l => T.levels.findIndex(x => x.level === l);
  let i = T.levels.reduce((r, l, k) => yes.length >= l.min ? k : r, 0); const floor = yes.filter(x => x.floor && at(x.floor) > i).sort((x, y) => at(y.floor) - at(x.floor))[0];
  if (floor) i = at(floor.floor);
  return { ...T.levels[i], i, yes, raised: floor?.t || '', actions: T.levels.slice(0, i + 1).reverse().map(l => ({ level: l.level, list: l.actions })) };
}
const PRIO = { 3: 'Fix first', 2: 'Important', 1: 'Good practice' };
const gaps = a => D.assess[a.kind]?.risk ? [] : questions(a.kind).filter(q => a.ans[q.k]?.v === 'no').sort((x, y) => y.w - x.w);
const summary = a => {
  const [n, m] = answered(a), g = gaps(a), c = g.filter(x => x.w === 3).length;
  return `<div class="nums"><div><b>${n}/${m}</b>answered</div><div class="${c ? 'bad' : ''}"><b>${c}</b>fix first</div><div><b>${g.length - c}</b>other gaps</div></div>${c ? `<p class="fix">${a.kind === 'office' ? 'Start with the items marked Fix first.' : 'Close the items marked Fix first before you open the doors.'}</p>` : n === m ? `<p class="sub">Every question is answered${g.length ? '' : ' and there are no open gaps'}.</p>` : ''}`;
};
export function assessmentPage(id) {
  const a = store.get('assessments', id);
  if (!a) return `<div class="stack">${back('#tools', 'Assessment not found')}<p class="sub">It may have been made on another device.</p></div>`;
  const g = gaps(a), T = D.assess[a.kind];
  return `<div class="stack">${back('#assess-' + a.kind, a.name, `<button class="round" data-act="ask-del-assess" data-id="${esc(id)}" aria-label="Delete assessment">${icon('trash')}</button>`)}<div class="cols"><div class="s20">${T.sections.map((s, i) => `<section><h2 class="t16">${esc(s.name)}</h2>${s.q.map((q, j) => qRow(a, q, `${i}-${j}`)).join('')}</section>`).join('')}</div>
  <aside class="s16" id="a-sum">${sumBlock(a, g)}</aside></div></div>`;
}
const riskBlock = a => { const T = D.assess[a.kind], r = riskLevel(a), [n, m] = answered(a); return `<h2 class="t16">Risk level</h2>${r ? `<div class="pov"><h2 class="t20">${esc(r.level)}</h2><p class="prose">${esc(r.headline)}</p><p class="deeper">${r.yes.length} of ${m} answered Yes.${r.raised ? ` Raised to ${esc(r.level)} because of: ${esc(r.raised.toLowerCase())}.` : ''}</p></div><p class="fix">${esc(T.draft)}</p>${r.actions.map((x, i) => `<section class="s8"><h3 class="t16">${i ? `Also, from ${esc(x.level)}` : 'What to do'}</h3><ul class="dots">${x.list.map(y => `<li>${esc(y)}</li>`).join('')}</ul></section>`).join('')}` : `<div class="bar"><i style="width:${100 * n / m}%"></i></div><p class="sub">${n} of ${m} answered. The level shows after the last question, so a half-finished form can't look safe.</p>`}<div class="row"><button class="btn small" data-act="copy-assess" data-id="${esc(a.id)}">${icon('copy', 18)}Copy report</button><button class="btn alt small" data-act="save-assess" data-id="${esc(a.id)}">Download</button></div>${deviceNote('This assessment is saved')}`; };
const sumBlock = (a, g = gaps(a)) => D.assess[a.kind].risk ? riskBlock(a) : `<h2 class="t16">Result</h2>${summary(a)}${g.length ? `<div>${g.map(q => `<div class="q"><span class="prio p${q.w}">${PRIO[q.w]}, ${esc(q.sec)}</span><p>${esc(q.f)}</p>${a.ans[q.k].note ? `<span class="sub">${esc(a.ans[q.k].note)}</span>` : ''}</div>`).join('')}</div>` : ''}<div class="row"><button class="btn small" data-act="copy-assess" data-id="${esc(a.id)}">${icon('copy', 18)}Copy report</button><button class="btn alt small" data-act="save-assess" data-id="${esc(a.id)}">Download</button></div>${deviceNote('This assessment is saved')}`;
const qRow = (a, q, k) => { const r = a.ans[k] || {}, risk = D.assess[a.kind].risk; return `<fieldset class="q${risk ? ' risk' : ''}" data-q="${k}"><legend class="vh">${esc(q.t)}</legend><p>${esc(q.t)}${q.hint ? `<small>${esc(q.hint)}</small>` : ''}</p><div class="seg">${[['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']].map(([v, t]) => `<label class="${v}"><input type="radio" name="q${k}" value="${v}" data-change="answer" data-id="${esc(a.id)}" data-k="${k}"${r.v === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><div data-fix>${fixBlock(a, q, k)}</div></fieldset>`; };
const fixBlock = (a, q, k) => !D.assess[a.kind].risk && a.ans[k]?.v === 'no' ? `<div class="s8"><p class="fix">${esc(q.f)}</p><label class="f"><span class="vh">Note</span><input data-change="note" data-id="${esc(a.id)}" data-k="${k}" id="n${k}" maxlength="300" placeholder="Add a note: who fixes it, by when" value="${esc(a.ans[k].note || '')}"></label></div>` : '';
export function report(a) {
  const [n, m] = answered(a), g = gaps(a), qs = questions(a.kind), T = D.assess[a.kind], top = [T.title, a.name, [full(a.date), a.place, a.count && a.count + ' expected', a.by && 'by ' + a.by].filter(Boolean).join(', '), ''];
  if (T.risk) { const r = riskLevel(a); return [...top, r ? `RISK LEVEL: ${r.level}. ${r.headline}` : `NOT FINISHED: ${n} of ${m} answered, so there is no level yet`, ...(r?.raised ? [`Raised because of: ${r.raised}`] : []), T.draft, '', 'ANSWERED YES', ...qs.filter(q => a.ans[q.k]?.v === 'yes').map(q => '- ' + q.t), ...(r ? r.actions.flatMap(x => ['', `ACTIONS, ${x.level.toUpperCase()}`, ...x.list.map(y => '- ' + y)]) : ['', 'NOT ANSWERED', ...qs.filter(q => !a.ans[q.k]?.v).map(q => '- ' + q.t)])].join('\n').trim() + '\n'; }
  return [...top, `${n} of ${m} answered, ${plural(g.length, 'open gap')}`, '', ...[3, 2, 1].flatMap(w => { const l = g.filter(q => q.w === w); return l.length ? [PRIO[w].toUpperCase(), ...l.map(q => `- ${q.t}\n  Fix: ${q.f}${a.ans[q.k].note ? `\n  Note: ${a.ans[q.k].note}` : ''}`), ''] : []; }), ...(n < m ? ['NOT ANSWERED', ...qs.filter(q => !a.ans[q.k]?.v).map(q => '- ' + q.t)] : [])].join('\n').trim() + '\n';
}

export const toolActs = render => ({
  'cl-view': el => { view = el.dataset.v; render(); $(`[data-act=cl-view][data-v=${view}]`)?.focus(); },
  'cl-task': el => { const c = store.get('checklists', el.dataset.id), i = c.items[+el.dataset.i]; sheet(i.t, `<form data-form="cl-task" class="s16"><input type="hidden" name="id" value="${esc(c.id)}"><input type="hidden" name="i" value="${+el.dataset.i}"><label class="f">Owner<input name="owner" id="o-name" maxlength="60" value="${esc(i.owner || '')}"></label><label class="f">Due<input type="date" name="due" id="o-due" required value="${esc(i.due)}"></label><div class="row"><button class="btn">Save</button>${i.own ? `<button type="button" class="btn danger" data-act="del-item" data-id="${esc(c.id)}" data-i="${+el.dataset.i}">Delete task</button>` : ''}</div></form>`); },
  'new-checklist': () => newChecklist(),
  'ask-del-checklist': el => confirmDelete(store.get('checklists', el.dataset.id).name, 'del-checklist', el.dataset.id),
  'del-checklist': el => { store.remove('checklists', el.dataset.id); closeSheet(); location.hash = '#checklists'; },
  'del-item': el => { const c = store.get('checklists', el.dataset.id); c.items.splice(+el.dataset.i, 1); store.put('checklists', c); closeSheet(); render(); },
  'copy-checklist': el => { const c = store.get('checklists', el.dataset.id); copy(`${c.name}\n${full(c.date)}\n\n` + [...new Set(c.items.map(i => i.phase))].map(p => p + '\n' + c.items.filter(i => i.phase === p).map(i => `[${i.done ? 'x' : ' '}] ${i.t} (${nice(i.due)}${i.owner ? ', ' + i.owner : ''})`).join('\n')).join('\n\n')); },
  'checklist-cal': el => { const c = store.get('checklists', el.dataset.id); newEvent({ title: c.name, date: c.date }); },
  'ask-del-assess': el => confirmDelete(store.get('assessments', el.dataset.id).name, 'del-assess', el.dataset.id),
  'del-assess': el => { const k = store.get('assessments', el.dataset.id).kind; store.remove('assessments', el.dataset.id); closeSheet(); location.hash = '#assess-' + k; },
  'copy-assess': el => copy(report(store.get('assessments', el.dataset.id)), 'Report copied'),
  'save-assess': el => { const a = store.get('assessments', el.dataset.id); download(`${slug(a.name) || 'assessment'}-security.txt`, report(a)); }
});
export const toolForms = render => ({
  'cl-task': f => { const d = formData(f), c = store.get('checklists', d.id); Object.assign(c.items[+d.i], { owner: d.owner, due: d.due }); if (d.due) delete c.items[+d.i].d; store.put('checklists', c); closeSheet(); render(); },
  checklist: f => {
    const d = formData(f); if (!isDate(d.date) || !d.name) return;
    const items = D.checklist.sections.flatMap(p => p.items.filter(i => !i.if || d[i.if]).map(i => ({ t: i.t, hint: i.hint || '', phase: p.name, d: i.d, due: addDays(d.date, -i.d), done: false })));
    const c = store.put('checklists', { name: d.name, date: d.date, plan: d.plan, items }); closeSheet(); location.hash = '#checklist-' + c.id;
  },
  'add-item': f => { const d = formData(f), c = store.get('checklists', d.id); if (!d.t) return; c.items.push({ t: d.t, phase: 'Your own tasks', hint: '', due: c.date, done: false, own: true }); store.put('checklists', c); render(); $('#add-t').focus(); },
  assess: f => { const d = formData(f); if (!d.name) return; const a = store.put('assessments', { ...d, ans: {} }); location.hash = '#assessment-' + a.id; }
});
export const toolChanges = render => ({
  tick: el => { const c = store.get('checklists', el.dataset.id); c.items[+el.dataset.i].done = el.checked; store.put('checklists', c); const y = scrollY; render(); scrollTo(0, y); $(`[data-change=tick][data-i="${el.dataset.i}"]`)?.focus(); },
  answer: el => { const a = store.get('assessments', el.dataset.id), k = el.dataset.k; a.ans[k] = { ...a.ans[k], v: el.value }; store.put('assessments', a); el.closest('[data-q]').querySelector('[data-fix]').innerHTML = fixBlock(a, questions(a.kind).find(q => q.k === k), k); $('#a-sum').innerHTML = sumBlock(a); },
  note: el => { const a = store.get('assessments', el.dataset.id); a.ans[el.dataset.k].note = el.value.trim(); store.put('assessments', a); $('#a-sum').innerHTML = sumBlock(a); }
});
export const startAssess = (p, kind) => { const a = store.put('assessments', { kind, name: p.title, date: iso(), by: store.get('profile', 'me')?.name || '', place: p.location, count: p.count || '', plan: p.id, ans: {} }); location.hash = '#assessment-' + a.id; };
export const checklistDue = () => store.list('checklists').flatMap(c => { const o = c.items.filter(i => !i.done && i.due && i.due <= addDays(iso(), 7)); return o.length ? [{ href: '#checklist-' + c.id, name: c.name, n: o.length, late: o.filter(i => i.due < iso()).length }] : []; });
