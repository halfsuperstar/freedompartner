// Brings the content copied from the earlier test portal into the hub's data files.
//   node scripts/from-test-site.mjs path/to/test-site-review
// Run it again when the remaining game questions or video files arrive in the same shape.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const rd = f => JSON.parse(readFileSync(`${process.argv[2]}/${f}.json`, 'utf8'));
const save = (n, v) => writeFileSync(fileURLToPath(new URL(`../data/${n}.json`, import.meta.url)), JSON.stringify(v, null, 1) + '\n');
const V = rd('videos'), Q = rd('quizzes'), G = rd('games'), T = rd('tools');
const tidy = s => String(s).replace(/\s*[–—]\s*(?=\d)/g, ' to ').replace(/\s+[–—]\s+/g, ', ');

save('videos', { courses: V.courses.map(c => ({
  id: c.id, title: c.title, category: c.category, about: tidy(c.description), quiz: c.quiz_id,
  lessons: c.lessons.map(l => ({ id: `${c.id}-${l.n}`, title: l.title, length: l.length, url: l.video_url, waiting: l.video_url ? '' : l.video_status === 'plays' ? 'move' : 'record' }))
})), videos: [] });

// One line on why each answer is right. Written for the hub; the test portal had none.
const WHY = {
  'What is the primary purpose of voter contact for AFP?': 'Doors and calls start relationships, and relationships are what grassroots organizing is built on.',
  'When canvassing, the best way to open a conversation at the door is to:': 'People talk to someone they know the name of. An open question gets them talking first.',
  'Which tool do AFP field staff use to log every voter interaction?': 'i360 is where every contact is recorded, so the next person knows what was said.',
  'When phone banking, if someone is uninterested or hangs up, you should:': 'An accurate log stops a colleague from calling the same person again tomorrow.',
  "A compelling personal story in voter contact should:": 'A story lands when the listener sees their own week in it.',
  'Data from field shifts should be entered into i360:': 'Details fade overnight, and follow-up depends on them.',
  "What is AFP's primary mission?": 'Everything else staff do supports educating people and advocating for economic freedom.',
  'Which best describes a "Field Op" at AFP?': 'Field staff work in communities, organizing people face to face.',
  'When you have a question about policy, your first step should be to:': 'Asking first keeps every staff member giving the same, accurate answer.',
  'AFP stands for:': 'Watch for news credited to "AFP": that is usually Agence France-Presse, a news agency.',
  'What does "regulatory capture" mean?': 'The industry being regulated ends up shaping the rules, often to keep competitors out.',
  'A "talking point" is most effective when it:': 'People remember what touches their own lives, not jargon.'
};
const courseQs = Q.quizzes.flatMap(z => z.questions.map(q => ({ quiz: z.id, deck: z.title, q: q.question, options: q.options.map(tidy), answer: q.answer_index, why: q.explanation || WHY[q.question] || '' })));

// Which guide issues cover each deck, so a deck can be played before its own questions arrive.
const ISSUES = { 'criminal-justice': ['public-safety', 'cannabis'], 'economic-policy': ['cost-of-living', 'budget-debt', 'taxes', 'corporate-welfare', 'trade-tariffs', 'ai-tech'], 'foreign-policy': ['foreign-policy', 'veterans'], 'foundational-education': ['k12-education', 'student-debt'], 'free-speech': ['free-speech', 'privacy-surveillance'], 'future-of-work': ['jobs-labor'], 'government-reform-judicial': ['regulation', 'courts'], 'health-care': ['health-care', 'drug-prices', 'medicaid-welfare'], immigration: ['immigration'], libre: [], cva: ['veterans', 'foreign-policy'] };
const conv = (d, q) => q.type === 'true_false' ? { deck: d, q: q.question, options: ['True', 'False'], answer: q.answer ? 0 : 1, why: tidy(q.explanation || ''), fixed: true } : { deck: d, q: q.question, options: q.options.map(tidy), answer: q.answer_index, why: tidy(q.explanation || '') };
const name = t => t.replace(/^Policy: /, '').replace(/^Policy Land: ALL Issues$/, 'Policy Land: all issues');
save('quiz', {
  courses: Q.quizzes.map(z => ({ id: z.id, title: z.title, pass: z.pass_percent, course: z.course_id })),
  decks: G.decks.map(d => ({ id: d.id, title: name(d.title), count: d.question_count, issues: d.id === 'policy-land-all' ? ['*'] : ISSUES[d.id] || [] })),
  questions: [...courseQs, ...G.decks.flatMap(d => d.questions.map(q => conv(d.id, q))), ...(G.sample_questions || []).map(q => conv(q.seen_in, q))]
});

const cl = T.tools.find(t => t.id === 'event-checklist'), se = T.tools.find(t => t.id === 'event-security'), ai = T.tools.find(t => t.id === 'ai-prompt-builder');
// Days before the event each task is due (negative: after).
const DUE = { planning: [42, 42, 42, 35, 42, 42, 35], logistics: [35, 21, 14, 7, 10, 3, 7], promotion: [28, 21, 21, 3, 0, 10, 28], 'day-of': [0, 0, 0, 0, 0, 0, 0, 0], 'follow-up': [-1, -2, -2, -2, -3, -3, -7] };
const EXTRA = {
  planning: [{ t: 'Check with compliance before inviting an official or candidate', d: 42, if: 'officials' }, { t: 'Set the rules for minors: guardians, permission forms, supervision', d: 28, if: 'minors' }],
  logistics: [{ t: 'Check permit rules with the city or county', d: 42, if: 'outdoor' }, { t: 'Pick a backup date or an indoor space', d: 28, if: 'outdoor' }, { t: 'Run the event security assessment', d: 14 }, { t: 'Order a first aid kit and check who is trained to use it', d: 14 }],
  promotion: [{ t: 'Decide who may speak to the press and tell the team', d: 14, if: 'media' }],
  'day-of': [{ t: 'Walk the exits and show every volunteer the meeting point', d: 0 }, { t: 'Make the weather call at the agreed time', d: 0, if: 'outdoor' }, { t: 'Check food temperatures and allergy labels', d: 0, if: 'food' }]
};
save('checklist', {
  features: [{ id: 'outdoor', label: 'Outdoors' }, { id: 'food', label: 'Food or drink' }, { id: 'minors', label: 'Anyone under 18' }, { id: 'officials', label: 'Officials or candidates' }, { id: 'media', label: 'Press or filming' }],
  sections: cl.sections.map(s => ({ name: s.title.replace(/&/g, 'and').replace('Day-Of', 'Day-of'), items: [...s.tasks.map((t, i) => ({ t: tidy(t.task).replace(/ \(T\d\)/, ''), ...(t.hint ? { hint: tidy(t.hint) } : {}), d: DUE[s.id][i], ...(/^Order food/.test(t.task) ? { if: 'food' } : {}) })), ...(EXTRA[s.id] || [])] }))
});
// Two answers point to a specific threat, so they set a floor on the level however few other answers are Yes.
const FLOOR = { 'Social media activity indicating planned disruption': 'High', 'Known opposition groups active in this area': 'Medium', 'Prior security incidents at similar events locally': 'Medium' };
save('security-event', {
  id: 'event', title: 'Event security assessment', risk: true,
  intro: 'Sixteen questions on what could raise the risk at this event. The level appears once every question is answered.',
  draft: 'Draft scoring. AFP\'s security team hasn\'t approved these levels yet, so check the result with them before you rely on it.',
  levels: se.levels.map(l => ({ level: l.level, min: l.min_yes, headline: l.headline, actions: l.actions })),
  sources: [],
  sections: se.sections.map(s => ({ name: s.title, about: s.description, q: s.questions.map(q => ({ t: q.question, hint: q.hint || '', floor: FLOOR[q.question] || '' })) }))
});
const missing = Object.keys(FLOOR).filter(k => !se.sections.some(s => s.questions.some(q => q.question === k)));
if (missing.length) throw new Error('floor rule names a question that is not there: ' + missing);
save('prompt', { template: ai.prompt_template.replace(/\s*—\s*/g, ', '), outputs: ai.outputs.map(o => ({ name: o.name, line: tidy(o.line).replace(/, not/, ', not'), on: o.default })), styles: ai.styles });
