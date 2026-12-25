import { icon } from './icons.js';
import { store } from './store.js';
import { $, D, esc, iso, day, addDays, nice, full, time, isDate, sheet, closeSheet, toast, download, deviceNote, confirmDelete, formData, back } from './util.js';

export const TYPES = { event: 'Event', training: 'Training', deadline: 'Deadline', meeting: 'Meeting', away: 'Out of office', holiday: 'Holiday' };
let month = iso().slice(0, 7), picked = iso(), hidden = new Set();

// US federal holidays, worked out by rule for any year.
const nth = (y, m, wd, n) => { const d = new Date(y, m, 1); d.setDate(1 + (wd - d.getDay() + 7) % 7 + (n - 1) * 7); return iso(d); };
const last = (y, m, wd) => { const d = new Date(y, m + 1, 0); d.setDate(d.getDate() - (d.getDay() - wd + 7) % 7); return iso(d); };
const holidays = y => [[`${y}-01-01`, 'New Year\'s Day'], [nth(y, 0, 1, 3), 'Martin Luther King Jr. Day'], [nth(y, 1, 1, 3), 'Presidents\' Day'], [last(y, 4, 1), 'Memorial Day'], [`${y}-06-19`, 'Juneteenth'], [`${y}-07-04`, 'Independence Day'], [nth(y, 8, 1, 1), 'Labor Day'], [nth(y, 9, 1, 2), 'Columbus Day'], [`${y}-11-11`, 'Veterans Day'], [nth(y, 10, 4, 4), 'Thanksgiving Day'], [`${y}-12-25`, 'Christmas Day']].map(([date, title]) => ({ id: 'h' + date, date, title, type: 'holiday', fixed: true }));

export function events(from, to) {
  const ys = []; for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) ys.push(y);
  const all = [...D.events.map(e => ({ ...e, fixed: true })), ...store.list('events'), ...ys.flatMap(holidays)];
  return all.filter(e => isDate(e.date) && e.date <= to && (e.end || e.date) >= from).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
}
const cls = e => 'ev-' + (TYPES[e.type] ? e.type : 'event');
const on = (e, d) => e.date <= d && (e.end || e.date) >= d;

export const eventRow = (e, withDay = true) => `<button class="evt ${cls(e)}" data-act="event" data-id="${esc(e.id)}"><span class="when">${withDay ? `<b>${esc(nice(e.date))}</b>` : ''}${withDay ? esc(time(e.start) || 'All day') : `<b>${esc(time(e.start) || 'All day')}</b>${esc(time(e.finish))}`}</span><span class="bar2"></span><span><h3>${esc(e.title)}</h3><p>${esc([TYPES[e.type] || 'Event', e.location, e.end && e.end !== e.date ? 'until ' + nice(e.end) : ''].filter(Boolean).join(', '))}</p></span></button>`;

export function calendarPage() {
  const first = day(month + '-01'), start = addDays(month + '-01', -first.getDay());
  const lastDay = iso(new Date(first.getFullYear(), first.getMonth() + 1, 0));
  const weeks = Math.ceil((first.getDay() + day(lastDay).getDate()) / 7), end = addDays(start, weeks * 7 - 1);
  const list = events(start, end).filter(e => !hidden.has(TYPES[e.type] ? e.type : 'event'));
  let cells = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i), ev = list.filter(e => on(e, d));
    cells += `<button class="day${d.slice(0, 7) !== month ? ' out' : ''}${d === iso() ? ' today' : ''}" data-act="pick-day" data-d="${d}" aria-pressed="${d === picked}" aria-label="${esc(full(d))}, ${ev.length ? ev.length + (ev.length > 1 ? ' entries' : ' entry') : 'nothing planned'}"><span class="n">${+d.slice(8)}</span><span class="marks">${ev.slice(0, 3).map(e => `<i class="${cls(e)}"></i>`).join('')}</span>${ev.slice(0, 3).map(e => `<span class="ev ${cls(e)}">${esc(e.title)}</span>`).join('')}${ev.length > 3 ? `<span class="more">${ev.length - 3} more</span>` : ''}</button>`;
  }
  const today = list.filter(e => on(e, picked)), rest = list.filter(e => e.date > picked && e.date <= lastDay && !on(e, picked));
  return `<div class="stack"><div class="calbar"><h1 class="t20">${first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h1><button class="pill" data-act="cal-today">Today</button><button class="round" data-act="cal-move" data-n="-1" aria-label="Previous month">${icon('back')}</button><button class="round" data-act="cal-move" data-n="1" aria-label="Next month">${icon('next')}</button></div>
  <div class="pills" role="group" aria-label="Show on the calendar">${Object.entries(TYPES).map(([k, t]) => `<button class="pill" data-act="cal-type" data-v="${k}" aria-pressed="${!hidden.has(k)}">${t}</button>`).join('')}</div>
  <div class="cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<div class="wd">${w}</div>`).join('')}${cells}</div>
  <div class="cols"><section class="s8"><div class="head"><h2 class="t16">${esc(nice(picked, { weekday: 'long', month: 'long', day: 'numeric' }))}</h2><button data-act="new-event" data-d="${picked}">Add entry</button></div><div>${today.length ? today.map(e => eventRow(e, false)).join('') : '<p class="sub">Nothing planned. Add the first entry.</p>'}</div></section>
  <section class="s8"><h2 class="t16">Later this month</h2><div>${rest.length ? rest.map(e => eventRow(e)).join('') : '<p class="sub">Nothing else this month.</p>'}</div></section></div>
  <div class="row"><button class="btn alt small" data-act="cal-export">${icon('save', 20)}Export to Outlook or Google</button></div>${deviceNote('Entries you add are saved')}</div>`;
}

function form(e) {
  sheet(e.id ? 'Edit entry' : 'New calendar entry', `<form data-form="event" class="s16"><input type="hidden" name="id" value="${esc(e.id || '')}">
  <label class="f">Title<input name="title" id="ev-title" required maxlength="120" value="${esc(e.title || '')}"></label>
  <label class="f">Type<select name="type" id="ev-type">${Object.entries(TYPES).filter(([k]) => k !== 'holiday').map(([k, t]) => `<option value="${k}"${k === e.type ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <div class="two"><label class="f">Starts<input type="date" name="date" id="ev-date" required value="${esc(e.date || iso())}"></label><label class="f">Ends<input type="date" name="end" id="ev-end" value="${esc(e.end || '')}"></label></div>
  <div class="two"><label class="f">From<input type="time" name="start" id="ev-start" value="${esc(e.start || '')}"></label><label class="f">To<input type="time" name="finish" id="ev-finish" value="${esc(e.finish || '')}"></label></div>
  <label class="f">Place<input name="location" id="ev-loc" maxlength="160" value="${esc(e.location || '')}"></label>
  <label class="f">Notes<textarea name="notes" id="ev-notes" maxlength="2000">${esc(e.notes || '')}</textarea></label>
  <p class="late" id="ev-err" role="alert"></p><div class="row"><button class="btn">Save entry</button>${e.id ? `<button type="button" class="btn danger" data-act="ask-del-event" data-id="${esc(e.id)}">Delete</button>` : ''}</div></form>`);
}
export const newEvent = (e = {}) => form({ date: picked >= iso() ? picked : iso(), type: 'event', ...e });

const icsText = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
export function ics(list) {
  const c = s => s.replace(/[-:]/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Freedom Partner//Hub//EN'];
  for (const e of list) {
    out.push('BEGIN:VEVENT', `UID:${e.id}@freedom-partner`, `DTSTAMP:${stamp}`);
    if (e.start) out.push(`DTSTART:${c(e.date)}T${c(e.start)}00`, `DTEND:${c(e.end || e.date)}T${c(e.finish || e.start)}00`);
    else out.push(`DTSTART;VALUE=DATE:${c(e.date)}`, `DTEND;VALUE=DATE:${c(addDays(e.end || e.date, 1))}`);
    out.push(`SUMMARY:${icsText(e.title)}`); if (e.location) out.push(`LOCATION:${icsText(e.location)}`); if (e.notes) out.push(`DESCRIPTION:${icsText(e.notes)}`);
    out.push('END:VEVENT');
  }
  // Calendar files wrap long lines at 75 bytes.
  const fold = l => { let r = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { r += '\r\n '; n = 1; } r += ch; n += b; } return r; };
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

const find = id => store.get('events', id) || events(addDays(picked, -800), addDays(picked, 800)).find(e => e.id === id);
export const calendarActs = (render) => ({
  'cal-move': el => { const d = day(month + '-01'); d.setMonth(d.getMonth() + +el.dataset.n); month = iso(d).slice(0, 7); picked = month === iso().slice(0, 7) ? iso() : month + '-01'; render(); },
  'cal-today': () => { picked = iso(); month = picked.slice(0, 7); render(); },
  'pick-day': el => { picked = el.dataset.d; month = picked.slice(0, 7); render(); $(`[data-d="${picked}"]`)?.focus(); },
  'cal-type': el => { const v = el.dataset.v; hidden.has(v) ? hidden.delete(v) : hidden.add(v); render(); },
  'new-event': el => newEvent(el.dataset.d ? { date: el.dataset.d } : {}),
  event: el => {
    const e = find(el.dataset.id); if (!e) return;
    if (!e.fixed) return form(e);
    sheet(e.title, `<p class="sub">${esc([full(e.date), time(e.start), e.location].filter(Boolean).join(', '))}</p>${e.notes ? `<p class="prose">${esc(e.notes)}</p>` : ''}${e.type === 'holiday' ? '<p class="sub">US federal holiday</p>' : ''}<div class="row"><button class="btn alt small" data-act="event-ics" data-id="${esc(e.id)}">Export this entry</button></div>`);
  },
  'event-ics': el => download('calendar-entry.ics', ics([find(el.dataset.id)]), 'text/calendar'),
  'ask-del-event': el => confirmDelete(store.get('events', el.dataset.id)?.title || 'This entry', 'del-event', el.dataset.id),
  'del-event': el => { store.remove('events', el.dataset.id); closeSheet(); render(); toast('Entry deleted'); },
  'cal-export': () => { const l = [...D.events, ...store.list('events')]; l.length ? download('freedom-partner-calendar.ics', ics(l), 'text/calendar') : toast('Add an entry first, then export'); }
});
export const calendarForms = render => ({
  event: f => {
    const e = formData(f), err = m => { $('#ev-err').textContent = m; };
    if (!e.title) return err('Give the entry a title.');
    if (e.end && e.end < e.date) return err('The end date is before the start date.');
    if (e.start && e.finish && (!e.end || e.end === e.date) && e.finish < e.start) return err('The end time is before the start time.');
    if (!e.start) e.finish = '';
    if (!e.id) delete e.id;
    store.put('events', e); picked = e.date; month = e.date.slice(0, 7); closeSheet(); render(); toast('Entry saved');
  }
});
