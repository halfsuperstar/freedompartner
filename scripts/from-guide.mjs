// Turns the AFP point of view guide into the files the app reads.
//   node scripts/from-guide.mjs path/to/afp-pov-guide.json
// If hub-papers.json sits beside the guide, its summaries are used too.
// Writes data/positions.json, data/news.json and the guide's part of data/papers.json.
// Only points the guide marks "stated" are shown as positions. Points marked "inferred" are kept apart and labeled.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The guide's own researcher notes say "I found"; in the hub that reads better as "we found".
// Sentences written to one person about their own papers are left out.
const g = JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/ Kennedy's papers[^"]*?\./g, '').replace(/\bI (found|could)\b/g, 'We $1').replace(/([a-z,] )We (found|could)\b/g, '$1we $2'));
const out = n => fileURLToPath(new URL(`../data/${n}.json`, import.meta.url));
const save = (n, v) => writeFileSync(out(n), JSON.stringify(v, null, 1) + '\n');
const stated = l => (l || []).filter(x => x.basis === 'stated').map(x => x.text);
const day = d => /^\d{4}-\d\d$/.test(d || '') ? d + '-01' : /^\d{4}-\d\d-\d\d$/.test(d || '') ? d : '';

// Short names for tags and pills, sized for the template's cards.
const SHORT = { 'budget-debt': 'Spending', 'social-security': 'Social Security', taxes: 'Taxes', 'property-taxes': 'Property taxes', 'trade-tariffs': 'Trade', 'corporate-welfare': 'Subsidies', socialism: 'Free markets', 'jobs-labor': 'Jobs', 'health-care': 'Health care', 'medicaid-welfare': 'Welfare', 'drug-prices': 'Drug prices', 'energy-permitting': 'Energy', 'climate-rules': 'Climate', 'ai-tech': 'AI and tech', 'privacy-surveillance': 'Privacy', 'digital-money': 'Crypto', 'k12-education': 'Education', 'student-debt': 'Student debt', immigration: 'Immigration', 'public-safety': 'Public safety', cannabis: 'Cannabis', 'free-speech': 'Free speech', regulation: 'Regulation', courts: 'Courts', 'foreign-policy': 'Foreign policy' };

save('positions', {
  updated: g.updated, status: g.status,
  issues: g.issues.map(i => {
    if (i.position.basis !== 'stated') throw new Error(`${i.id}: the position itself is not marked stated`);
    const used = new Set(), walk = v => Array.isArray(v) ? v.forEach(walk) : v && typeof v === 'object' && (v.sources?.forEach?.(s => used.add(s)), Object.values(v).forEach(walk));
    walk(i);
    const inferred = [...i.arguments, ...i.supports, ...i.opposes].filter(x => x.basis !== 'stated').map(x => x.text);
    return {
      id: i.id, title: i.name, short: SHORT[i.id] || i.name, category: i.group, updated: g.updated, summary: i.position.text,
      points: stated(i.arguments), supports: stated(i.supports), opposes: stated(i.opposes),
      states: i.state_notes.map(x => x.text), changes: i.changes_over_time.map(x => x.text), gaps: i.no_position_found || [], inferred,
      sources: [...used].filter(s => g.sources[s]?.url).map(s => ({ title: g.sources[s].title, url: g.sources[s].url, date: day(g.sources[s].date), publisher: g.sources[s].publisher })).sort((a, b) => b.date.localeCompare(a.date))
    };
  }),
  none: (g.no_position_topics || []).map(t => t.topic)
});
const photos = JSON.parse(readFileSync(new URL('photos.json', import.meta.url), 'utf8')); // each article's own photo and credit
save('news', {
  updated: g.updated,
  stories: (g.headlines || g.test_headlines).filter(s => s.match !== 'skip' && s.url).map(s => ({
    id: s.id, headline: s.headline, blurb: s.blurb, pov: s.quick_pov, issue: s.issues?.[0] || '', source: s.outlet, url: s.url, date: day(s.date), status: s.status, ...photos[s.url]
  }))
});
const PAPERS = /\(PDF\)|Playbook|Roadmap|policy agenda|legislative agenda/i;
const kept = JSON.parse(readFileSync(out('papers'), 'utf8')).papers.filter(p => p.from !== 'guide');
const listed = join(dirname(process.argv[2]), 'hub-papers.json'), hub = existsSync(listed) ? JSON.parse(readFileSync(listed, 'utf8')) : [];
const papers = new Map();
for (const [k, s] of Object.entries(g.sources)) if (PAPERS.test(s.title) && s.url) papers.set(s.url, { id: k, title: s.title.replace(/ \(PDF\)/, ''), url: s.url, date: day(s.date), author: s.publisher, from: 'guide', issue: g.issues.find(i => JSON.stringify(i).includes(`"${k}"`))?.id || '' });
for (const p of hub.papers || hub) if (p.url) papers.set(p.url, { id: p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...papers.get(p.url), title: p.title.replace(/ \(PDF\)/, ''), url: p.url, date: day(p.date), author: p.publisher, from: 'guide', issue: p.issue || '', summary: p.summary || '' });
save('papers', { papers: [...kept, ...[...papers.values()].sort((a, b) => b.date.localeCompare(a.date))] });
