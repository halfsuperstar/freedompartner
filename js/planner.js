// Event Planner: pick the Four T's, get formats that fit, keep the event, and carry it into the other tools.
import { icon } from './icons.js';
import { store } from './store.js';
import { $, D, esc, iso, addDays, full, nice, shuffle, time, toast, copy, deviceNote, confirmDelete, closeSheet, formData, back, item, empty, issue, issueName, plural, sheet } from './util.js';
import { newEvent } from './calendar.js';

const blank = () => ({ audience: '', topic: '', teacher: '', type: '', setting: '', size: '', budget: '' });
let t = blank(), shown = [], page = 0;
const formats = () => D.ideas.formats || [], fmt = id => formats().find(f => f.id === id);
const fits = (list, topic) => topic ? list.filter(x => x.issues.includes(topic)) : list;
const lower = s => s.replace(/^([A-Z])(?=[a-z])/, c => c.toLowerCase());
const about = id => id ? lower(issueName(id)) : 'the issue you choose';
const fill = (s, id) => esc(s.replaceAll('{issue}', about(id)));

function rank() {
  return formats().map((x, i) => {
    let s = 1;
    if (t.setting) s += x.settings.includes(t.setting) ? 3 : -5;
    if (t.size !== '') { const k = x.size.indexOf(+t.size); s += k < 0 ? -3 : 2 - k * .5; }
    if (t.budget !== '') s += Math.min(...x.budget) > +t.budget ? -5 : 1.5;
    return { x, s, i };
  }).filter(r => r.s > 0).sort((a, b) => b.s - a.s || a.i - b.i).map(r => r.x);
}
const dice = (k, label) => `<button type="button" class="round" data-act="t-roll" data-v="${k}" aria-label="Suggest ${label}">${icon('bulb', 20)}</button>`;
export function plannerPage(arg) {
  if (issue(arg)) t.topic = arg;
  const P = D.planner, o = D.ideas, sel = (k, list, any, idx) => `<option value="">${any}</option>${(list || []).map((l, i) => { const v = idx ? String(i) : l; return `<option value="${esc(v)}"${t[k] === v ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}`;
  const T = (k, title, ask, body) => `<div class="tee"><label class="f" for="t-${k}">${title}<small>${ask}</small></label><div class="row">${body}${dice(k, title.toLowerCase())}</div></div>`;
  const plans = store.list('plans');
  return `<div class="stack">${back('#tools', 'Event Planner')}<div class="cols"><form data-form="planner" class="s16 panel">
  ${T('audience', 'Target audience', 'Who is this event for?', `<input class="line-in" id="t-audience" name="audience" list="l-aud" maxlength="80" value="${esc(t.audience)}"><datalist id="l-aud">${(P.audiences || []).map(a => `<option value="${esc(a.name)}">`).join('')}</datalist>`)}
  ${T('topic', 'Topic', 'Which issue will drive the conversation?', `<select class="line-in" id="t-topic" name="topic"><option value="">Choose an issue</option>${D.issues.map(i => `<option value="${esc(i.id)}"${t.topic === i.id ? ' selected' : ''}>${esc(i.title)}</option>`).join('')}</select>`)}
  ${T('teacher', 'Teacher', 'Who should deliver the message?', `<input class="line-in" id="t-teacher" name="teacher" list="l-tea" maxlength="80" value="${esc(t.teacher)}"><datalist id="l-tea">${(P.teachers || []).map(a => `<option value="${esc(a.name)}">`).join('')}</datalist>`)}
  ${T('type', 'Type of event', 'Leave this open to compare formats.', `<select class="line-in" id="t-type" name="type"><option value="">Suggest formats for me</option>${formats().map(f => `<option value="${esc(f.id)}"${t.type === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`)}
  <div class="two"><label class="f">Where?<select name="setting" id="t-setting">${sel('setting', o.settings, 'Anywhere')}</select></label><label class="f">How many people?<select name="size" id="t-size">${sel('size', o.sizes, 'Any size', true)}</select></label></div>
  <label class="f">Budget<select name="budget" id="t-budget">${sel('budget', o.budgets, 'Any budget', true)}</select></label>
  <div class="row"><button class="btn">Show me events</button><button type="button" class="btn alt" data-act="t-all">${icon('bulb', 20)}Surprise me</button></div></form>
  <section class="s16"><div id="plan-out" class="s16" aria-live="polite">${out()}</div>${plans.length ? `<div><h2 class="t16">Your events</h2>${plans.map(planItem).join('')}</div>` : ''}${deviceNote('Events you keep are saved')}</section></div></div>`;
}
export const planItem = p => item('#plan-' + p.id, 'flag', p.title, [p.date ? nice(p.date) : 'No date yet', issueName(p.topic)].filter(Boolean).join(', '));
function out() {
  if (!shown.length) return empty('bulb', 'Four T\'s, then a plan', 'Target, topic, teacher and type. Fill in what you know, and the light bulb suggests the rest from choices that fit together.');
  return shown.map(x => `<article class="panel s8"><p class="meta"><span>${esc(x.settings[0])}</span><span>Plan ${plural(x.weeks, 'week')} ahead</span></p><h3 class="t16">${esc(x.name)}</h3><p class="sub">${fill(x.hook, t.topic)}</p><div class="row"><button class="btn small" data-act="t-keep" data-id="${esc(x.id)}">Plan this event</button><a class="btn alt small" href="#format-${esc(x.id)}">See how it runs</a></div></article>`).join('') + (shown.length > 1 ? '<div class="row"><button class="btn alt" data-act="t-more">Show other formats</button></div>' : '');
}
const read = () => { const f = $('[data-form=planner]'); if (f) t = { ...t, ...formData(f) }; };
const pick = l => shuffle(l)[0];
function roll(k) {
  const P = D.planner;
  if (k === 'audience') t.audience = pick(fits(P.audiences, t.topic).filter(a => a.name !== t.audience))?.name || t.audience;
  if (k === 'topic') { const a = P.audiences.find(x => x.name === t.audience), tc = P.teachers.find(x => x.name === t.teacher); let l = (a || tc || { issues: D.issues.map(i => i.id) }).issues; if (a && tc) { const both = l.filter(i => tc.issues.includes(i)); if (both.length) l = both; } t.topic = pick(l.filter(i => i !== t.topic && issue(i))) || t.topic; }
  if (k === 'teacher') t.teacher = pick(fits(P.teachers, t.topic).filter(a => a.name !== t.teacher))?.name || t.teacher;
  if (k === 'type') { const l = rank(); t.type = pick((l.length ? l : formats()).filter(f => f.id !== t.type)).id; }
}

/* How one format runs, shared by the preview and a kept event */
const body = (x, topic) => {
  const I = issue(topic);
  return `<section class="s16"><h2 class="t16">How it runs</h2><ol class="steps">${x.run.map(r => `<li><span>${fill(r, topic)}</span></li>`).join('')}</ol></section>
  ${I ? `<section class="s16"><h2 class="t16">What to say about ${esc(I.title)}</h2><p class="prose">${esc(I.summary)}</p><ul class="dots">${(I.points || []).slice(0, 3).map(p => `<li>${esc(p.text || p)}</li>`).join('')}</ul><a class="link" href="#pov-${esc(I.id)}">Read the full position</a></section>` : ''}
  <section class="s16"><h2 class="t16">What you need</h2><ul class="dots">${x.need.map(r => `<li>${esc(r)}</li>`).join('')}</ul></section><section class="panel s8"><h2 class="t16">Afterward</h2><p class="prose">${esc(x.after)}</p></section>`;
};
export function formatPage(id) {
  const x = fmt(id); if (!x) return `<div class="stack">${back('#planner', 'Format not found')}</div>`;
  return `<div class="stack narrow">${back('#planner', x.name)}<p class="prose">${fill(x.hook, t.topic)}</p>${body(x, t.topic)}<div class="row"><button class="btn" data-act="t-keep" data-id="${esc(id)}">Plan this event</button></div></div>`;
}
const crm = p => [['Title', p.title], ['Target audience', p.audience], ['Issue focus', issueName(p.topic)], ['Ideal messenger', p.teacher], ['Format', fmt(p.format)?.name], ['Date', p.date ? full(p.date) : ''], ['Location', p.location]].filter(([, v]) => v);
export function planPage(id) {
  const p = store.get('plans', id), x = p && fmt(p.format);
  if (!x) return `<div class="stack">${back('#planner', 'Event not found')}<p class="sub">It may have been made on another device.</p></div>`;
  const cl = store.list('checklists').find(c => c.plan === id), as = store.list('assessments').filter(a => a.plan === id);
  return `<div class="stack">${back('#planner', 'Event', `<button class="round" data-act="ask-del-plan" data-id="${esc(id)}" aria-label="Delete event">${icon('trash')}</button>`)}<div class="cols"><div class="stack"><div class="s8"><h2 class="t20">${esc(p.title)}</h2><p class="meta">${[p.date ? full(p.date) : '', time(p.start), p.location, x.name].filter(Boolean).map(m => `<span>${esc(m)}</span>`).join('')}</p></div>${body(x, p.topic)}</div>
  <div class="stack"><section><h2 class="t16">Next steps</h2>${cl ? item('#checklist-' + cl.id, 'checks', 'Checklist', `${cl.items.filter(i => i.done).length} of ${cl.items.length} done`) : act('plan-check', id, 'checks', 'Build the checklist', 'Due dates count back from the event date')}${['event', 'venue'].map(k => { const a = as.find(a => a.kind === k), n = k === 'event' ? 'security assessment' : 'venue walk-through'; return a ? item('#assessment-' + a.id, 'shield', n[0].toUpperCase() + n.slice(1), 'Started ' + nice(a.date)) : act('plan-assess', id, 'shield', `Start the ${n}`, 'Your event details are filled in', k); }).join('')}${act('plan-cal', id, 'calendar', 'Put it on the calendar', p.date ? nice(p.date) : 'Pick a date first')}</section>
  <section class="s16 panel"><h2 class="t16">Details</h2><form data-form="plan" class="s16"><input type="hidden" name="id" value="${esc(id)}"><label class="f">Event title<input name="title" id="p-title" maxlength="120" required value="${esc(p.title)}"></label><div class="two"><label class="f">Date<input type="date" name="date" id="p-date" value="${esc(p.date)}"></label><label class="f">Start<input type="time" name="start" id="p-start" value="${esc(p.start || '')}"></label></div><label class="f">Place<input name="location" id="p-loc" maxlength="160" value="${esc(p.location || '')}"></label><div class="two"><label class="f">Audience<input name="audience" id="p-aud" maxlength="80" value="${esc(p.audience)}"></label><label class="f">Teacher<input name="teacher" id="p-tea" maxlength="80" value="${esc(p.teacher)}"></label></div><label class="f">Expected attendance<input name="count" id="p-count" inputmode="numeric" maxlength="6" value="${esc(p.count || '')}"></label><label class="f">Notes<textarea name="notes" id="p-notes" maxlength="2000">${esc(p.notes || '')}</textarea></label><button class="btn">Save details</button></form></section>
  <section class="s8"><h2 class="t16">For i360</h2><dl class="facts">${crm(p).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="row"><button class="btn alt small" data-act="plan-crm" data-id="${esc(id)}">${icon('copy', 18)}Copy for i360</button><button class="btn alt small" data-act="plan-prompt" data-id="${esc(id)}">Make an AI prompt</button></div></section>${deviceNote('This event is saved')}</div></div></div>`;
}
const act = (a, id, ic, title, sub, k = '') => `<button class="item" style="width:100%;text-align:left" data-act="${a}" data-id="${esc(id)}" data-k="${k}"><span class="ic">${icon(ic)}</span><span class="g"><h3>${title}</h3><p>${esc(sub)}</p></span>${icon('next', 20)}</button>`;

/* The style decides which parts are asked for, so a quick brief stays quick. */
const STYLE_PARTS = { 'Quick Brief': [], 'Marketing Pack': ['Promo Copy', 'Invite Email', 'Social Posts'], 'Speaker Prep': ['Talking Points', 'Objection Responses'] };
export function prompt(p, style, names) {
  const P = D.prompt, S = P.styles.find(s => s.name === style) || P.styles[0], I = issue(p.topic);
  const parts = P.outputs.filter(o => names.includes(o.name)).map((o, i) => `${i + 1}. ${o.line}`);
  let s = P.template.replace('{audience}', p.audience || 'Open').replace('{topic}', I?.title || 'Open').replace('{speaker}', p.teacher || 'Open').replace('{format}', fmt(p.format)?.name || 'Open').replace('{outputs}', parts.length ? parts.join('\n') : 'A 2-paragraph overview and 3 talking points').replace('{style}', S.text);
  if (I) s += `\n\nAFP'S POSITION, USE ONLY THIS AND DON'T ADD POSITIONS\n${I.summary}\n${(I.points || []).map(x => '• ' + (x.text || x)).join('\n')}`;
  return s;
}
const promptSheet = (p, style = 'Full Planner') => {
  const on = STYLE_PARTS[style] || D.prompt.outputs.filter(o => o.on).map(o => o.name);
  sheet('AI prompt', `<form data-form="prompt" class="s16"><input type="hidden" name="id" value="${esc(p.id)}"><label class="f">Style<select name="style" id="pr-style" data-change="prompt-style" data-id="${esc(p.id)}">${D.prompt.styles.map(s => `<option${s.name === style ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><fieldset><legend class="f">Ask for</legend>${D.prompt.outputs.map((o, i) => `<label class="chk"><input type="checkbox" name="o${i}" id="pr-${i}"${on.includes(o.name) ? ' checked' : ''}><span>${esc(o.name)}</span></label>`).join('')}</fieldset><p class="note">Paste it into the AI tool your team is allowed to use. Our position on the issue is included, and the prompt says to add no others.</p><button class="btn">${icon('copy', 18)}Copy prompt</button></form>`);
};

export const planActs = (render, startChecklist, startAssess) => ({
  't-roll': el => { read(); roll(el.dataset.v); render(); $(`[data-act=t-roll][data-v=${el.dataset.v}]`)?.focus(); },
  't-all': () => { read(); t = { ...t, audience: '', topic: '', teacher: '', type: '' };['audience', 'topic', 'teacher', 'type'].forEach(roll); shown = [fmt(t.type)]; render(); if (innerWidth < 900) $('#plan-out').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  't-more': () => { const l = rank(); page = (page + 1) * 3 >= l.length ? 0 : page + 1; shown = l.slice(page * 3, page * 3 + 3); $('#plan-out').innerHTML = out(); },
  't-keep': el => { read(); const x = fmt(el.dataset.id), p = store.put('plans', { title: x.name + (t.topic ? ': ' + issueName(t.topic) : ''), format: x.id, audience: t.audience, topic: t.topic, teacher: t.teacher, date: addDays(iso(), Math.max(x.weeks, 1) * 7), start: '', location: '', notes: '' }); t = blank(); shown = []; location.hash = '#plan-' + p.id; toast('Event kept. Add the date and place next.'); },
  'plan-check': el => startChecklist(store.get('plans', el.dataset.id)),
  'plan-assess': el => startAssess(store.get('plans', el.dataset.id), el.dataset.k),
  'plan-cal': el => { const p = store.get('plans', el.dataset.id); newEvent({ title: p.title, date: p.date || iso(), start: p.start, location: p.location, notes: [p.audience && 'For ' + p.audience, p.teacher && 'With ' + p.teacher].filter(Boolean).join('\n') }); },
  'plan-crm': el => copy(crm(store.get('plans', el.dataset.id)).map(([k, v]) => `${k}: ${v}`).join('\n')),
  'plan-prompt': el => promptSheet(store.get('plans', el.dataset.id)),
  'ask-del-plan': el => confirmDelete(store.get('plans', el.dataset.id).title, 'del-plan', el.dataset.id),
  'del-plan': el => { store.remove('plans', el.dataset.id); closeSheet(); location.hash = '#planner'; }
});
export const planForms = render => ({
  planner: () => { read(); page = 0; const l = rank(); shown = t.type ? [fmt(t.type)] : l.slice(0, 3); if (!shown.length) { shown = formats().slice(0, 3); toast('Nothing fits every choice, so here are three to start from'); } $('#plan-out').innerHTML = out(); if (innerWidth < 900) $('#plan-out').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  plan: f => { const d = formData(f); store.put('plans', { ...store.get('plans', d.id), ...d }); const c = store.list('checklists').find(c => c.plan === d.id); if (c && d.date && c.date !== d.date) { c.date = d.date; c.items.forEach(i => { if (i.d !== undefined) i.due = addDays(d.date, -i.d); }); store.put('checklists', c); toast('Saved, and the checklist dates moved with it'); } else toast('Details saved'); render(); },
  prompt: f => { const d = formData(f), names = D.prompt.outputs.filter((o, i) => d['o' + i]).map(o => o.name), p = store.get('plans', d.id); closeSheet(); copy(prompt(p, d.style, names), 'Prompt copied'); }
});
export const planChanges = { 'prompt-style': el => promptSheet(store.get('plans', el.dataset.id), el.value) };
