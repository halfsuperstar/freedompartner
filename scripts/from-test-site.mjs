// Brings the content copied from the earlier test portal into the hub's data files.
//   node scripts/from-test-site.mjs path/to/test-site-review
// Run it again when the remaining game questions or video files arrive in the same shape.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const rd = f => JSON.parse(readFileSync(`${process.argv[2]}/${f}.json`, 'utf8'));
const save = (n, v) => writeFileSync(fileURLToPath(new URL(`../data/${n}.json`, import.meta.url)), JSON.stringify(v, null, 1) + '\n');
const V = rd('videos'), Q = rd('quizzes'), G = rd('games'), T = rd('tools');
const tidy = s => String(s).replace(/\s*[–—]\s*(?=\d)/g, ' to ').replace(/\s+[–—]\s+/g, ', ');

// The Voter Contact lessons play from AFP's YouTube playlist, "Vote Contact Series" (PLdSOGKMMlmmaknRKLfoALyptlQBxp_KBD).
// The playlist is out of order there, so this follows the numbers in the video titles. A lesson not listed shows "Coming soon".
const YOUTUBE = { 'voter-contact': ['GFyYTTouq3c', 'L_2wF3IfD80', 'yMIjD5aEolQ', '15VR-I4U1Lo', 'mVqNmORkzLs', '_BFGTRm_6fo', 'HoWv5sI5z-w', 'JUDC8CxEECg', 'Wb9IYj48jnw', 'w0iuSpDK6Ps', 'g4pqPOQkdsE'] };
// The series and video descriptions were written for the hub and live in data/videos.json, so a rerun keeps them.
const had = JSON.parse(readFileSync(new URL('../data/videos.json', import.meta.url), 'utf8')).courses, hadL = had.flatMap(c => c.lessons);
save('videos', { courses: V.courses.map(c => ({
  id: c.id, title: c.title.replace(/^Policy Literacy: /, ''), category: c.category, about: had.find(x => x.id === c.id)?.about || tidy(c.description), end: had.find(x => x.id === c.id)?.end || '', quiz: c.quiz_id,
  lessons: c.lessons.map((l, i) => { const v = YOUTUBE[c.id]?.[i]; return { id: `${c.id}-${l.n}`, title: tidy(l.title).replace('DATA', 'Data').replace(/&/g, 'and'), length: v ? l.length : '', url: v ? 'https://www.youtube.com/watch?v=' + v : null, ...(v ? { image: `images/videos/${v}.jpg` } : {}), about: hadL.find(x => x.id === `${c.id}-${l.n}`)?.about || '' }; })
})) });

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
  planning: [{ t: 'Check with compliance before you invite an official or candidate', d: 42, if: 'officials' }, { t: 'Set the rules for anyone under 18: guardians, forms, supervision', d: 28, if: 'minors' }],
  logistics: [{ t: 'Check permit rules with the city or county', d: 42, if: 'outdoor' }, { t: 'Pick a backup date or an indoor space', d: 28, if: 'outdoor' }, { t: 'Do the event security questions', d: 14 }, { t: 'Get a first aid kit and find out who is trained', d: 14 }],
  promotion: [{ t: 'Decide who may talk to the press and tell the team', d: 14, if: 'media' }],
  'day-of': [{ t: 'Show every volunteer the exits and the meeting point', d: 0 }, { t: 'Decide on the weather at the agreed time', d: 0, if: 'outdoor' }, { t: 'Check food temperatures and allergy labels', d: 0, if: 'food' }]
};
// The portal's 36 tasks, in the same order, in plainer words. A second string is the hint.
const TASKS = {
  planning: [['Decide what a win looks like', 'People who come, sign-ups or news coverage'], ['Decide who it\'s for'], ['Pick the issue'], ['Confirm the speaker', 'Get a bio, a photo and what they\'d like to cover'], ['Pick the kind of event', 'Town hall, lunch and learn, panel'], ['Set the date, start and end time'], ['Set a goal for how many people come']],
  logistics: [['Book the venue and check how many it holds'], ['Arrange a microphone, projector and screen'], ['Tell guests where to park or which bus to take'], ['Plan where people sit and how they move around'], ['Order food and drinks'], ['Print sign-in sheets and name tags'], ['Pack AFP fact sheets, sign-up cards and brochures']],
  promotion: [['Make a flyer to print and post'], ['Email the invitation'], ['Post on AFP social media'], ['Email a reminder'], ['Send a same-day text or email'], ['Contact local press, if it fits'], ['Ask partner groups to spread the word']],
  'day-of': [['Arrive an hour early to set up'], ['Test the microphone, projector and screen'], ['Tell volunteers their jobs'], ['Set up the sign-in table with the RSVP list'], ['Greet people and sign them in'], ['Introduce the speaker and run questions'], ['Collect sign-up cards'], ['Take photos for social media']],
  'follow-up': [['Send thank-you emails'], ['Enter new contacts in i360'], ['Mark who needs a personal call'], ['Post a recap with photos'], ['Log the results in AFP\'s reporting system'], ['Email guests a one-pager'], ['Set the next event or call with your strongest contacts']]
};
const AREA = { planning: 'Plan', logistics: 'Venue', promotion: 'Invite', 'day-of': 'Event day', 'follow-up': 'Follow up' };
save('checklist', {
  features: [{ id: 'outdoor', label: 'It\'s outdoors' }, { id: 'food', label: 'There\'s food or drink' }, { id: 'minors', label: 'Anyone under 18 is coming' }, { id: 'officials', label: 'An official or candidate is coming' }, { id: 'media', label: 'Press or filming' }],
  sections: cl.sections.map(s => {
    if (TASKS[s.id]?.length !== s.tasks.length) throw new Error('The portal\'s tasks changed in ' + s.title + ': update TASKS');
    return { name: AREA[s.id], items: [...TASKS[s.id].map(([t, hint], i) => ({ t, ...(hint ? { hint } : {}), d: DUE[s.id][i], ...(/^Order food/.test(t) ? { if: 'food' } : {}) })), ...(EXTRA[s.id] || [])] };
  })
});
// The portal's 16 risk questions, reworded so a Yes is easy to judge. Keyed by the original text, so a changed question stops the script.
const RISK = {
  'Elected official or candidate attending': ['Will an elected official or candidate be there?', 'Local, state or federal'],
  'Nationally recognized speaker or media figure': ['Is a nationally known speaker or media figure coming?', 'Someone well known or often targeted'],
  'Event promoted publicly with named speakers': ['Are the speakers\' names public?', 'In press releases, event listings or the news'],
  'Open or public venue with no access control': ['Can anyone walk in without checking in?', 'No sign-in, no ID check, open doors'],
  'Limited or no security staff on site': ['Will there be little or no security staff?', 'No hired security or police planned'],
  'Multiple entry points that are hard to monitor': ['Are there several entrances that are hard to watch?'],
  'No emergency evacuation plan or safety briefing for staff': ['Are you missing an evacuation plan or a safety talk for staff?', 'Answer Yes if either one is missing'],
  'Event is open to the general public': ['Is it open to the public?', 'No RSVP, guest list or private invitation'],
  'Expected attendance exceeds 100 people': ['Do you expect more than 100 people?'],
  'Controversial topic likely to draw opposition': ['Could the topic draw protesters?'],
  'Known opposition groups active in this area': ['Are groups that oppose us active in this area?', 'Groups that have targeted AFP events before', 'Medium'],
  'Social media activity indicating planned disruption': ['Has anyone posted about disrupting this event?', 'Online chatter, counter-events or posts aimed at AFP', 'High'],
  'Prior security incidents at similar events locally': ['Have similar events nearby had security problems?', '', 'Medium'],
  'Event occurring during active legislative session or election cycle': ['Is it during a legislative session or election season?'],
  'Local political climate is highly polarized or contentious': ['Is local politics heated right now?'],
  'Remote location with delayed emergency response times': ['Would police or an ambulance be slow to arrive?', 'A remote or hard-to-reach place']
};
const PART = { vip: 'Who\'s coming', venue: 'The venue', attendees: 'The crowd', opposition: 'Known threats', local: 'The area' };
const LEVEL = {
  Low: ['Go ahead with normal precautions', 'Use your normal check-in', 'Tell volunteers how to report a problem', 'Name one staff member as safety lead'],
  Medium: ['Take extra care', 'Put a safety volunteer at the main entrance', 'Write a short safety plan for all staff', 'Find the nearest police station and save emergency numbers', 'Let in RSVPs only, if you don\'t already'],
  High: ['Put strong security in place', 'Strongly consider hiring professional event security', 'Walk the venue with staff before the event', 'Set up a group text for emergencies', 'Tell local police about the event ahead of time', 'Write a detailed plan for handling incidents and share it'],
  Critical: ['Don\'t go ahead until the risk is lower', 'Talk to AFP\'s national security team before going any further', 'Require professional armed security or police on site', 'Make it invitation only and check IDs', 'Have the venue checked beforehand for anyone watching it', 'Prepare what you\'d tell the press if something happens', 'Consider postponing or moving it if you can\'t lower the risk']
};
save('security-event', {
  id: 'event', title: 'Event security', risk: true, minutes: 3,
  intro: 'Answer 16 yes or no questions. You\'ll get a risk level and a list of what to do.',
  draft: 'These levels are a draft. Check the result with AFP\'s security team before you rely on it.',
  levels: se.levels.map(l => { const [headline, ...actions] = LEVEL[l.level]; if (actions.length !== l.actions.length) throw new Error('Actions changed for ' + l.level); return { level: l.level, min: l.min_yes, headline, actions }; }),
  sources: [],
  sections: se.sections.map(s => ({ name: PART[s.id], q: s.questions.map(q => { const r = RISK[q.question]; if (!r) throw new Error('New question, add it to RISK: ' + q.question); return { t: r[0], hint: r[1] || '', floor: r[2] || '' }; }) }))
});
save('prompt', { template: ai.prompt_template.replace(/\s*—\s*/g, ', '), outputs: ai.outputs.map(o => ({ name: o.name, line: tidy(o.line).replace(/, not/, ', not'), on: o.default })), styles: ai.styles });
