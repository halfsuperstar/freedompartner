// Turns the AFP point of view guide into the files the app reads.
//   node scripts/from-guide.mjs path/to/afp-pov-guide.json
// Writes data/positions.json, data/news.json and the guide's part of data/papers.json.
// Only points the guide marks "stated" are shown as positions. Points marked "inferred" are kept apart and labeled.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const g = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = n => fileURLToPath(new URL(`../data/${n}.json`, import.meta.url));
const save = (n, v) => writeFileSync(out(n), JSON.stringify(v, null, 1) + '\n');
const stated = l => (l || []).filter(x => x.basis === 'stated').map(x => x.text);
const day = d => /^\d{4}-\d\d$/.test(d || '') ? d + '-01' : d || '';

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
save('news', {
  updated: g.updated,
  stories: (g.headlines || g.test_headlines).filter(s => s.match !== 'skip' && s.url).map(s => ({
    id: s.id, headline: s.headline, blurb: s.blurb, pov: s.quick_pov, issue: s.issues?.[0] || '', source: s.outlet, url: s.url, date: day(s.date), status: s.status
  }))
});
const PAPERS = /\(PDF\)|Playbook|Roadmap|policy agenda|legislative agenda/i;
const kept = JSON.parse(readFileSync(out('papers'), 'utf8')).papers.filter(p => p.from !== 'guide');
save('papers', {
  papers: [...kept, ...Object.entries(g.sources).filter(([, s]) => PAPERS.test(s.title) && s.url).map(([k, s]) => ({
    id: k, title: s.title.replace(/ \(PDF\)/, ''), url: s.url, date: day(s.date), author: s.publisher, from: 'guide',
    issue: g.issues.find(i => JSON.stringify(i).includes(`"${k}"`))?.id || ''
  })).sort((a, b) => b.date.localeCompare(a.date))]
});
