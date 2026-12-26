// Lets the hub open from a phone's home screen, even with no signal.
// The app's own files are kept on the phone and swapped as one set when VERSION changes.
// Headlines, events and the rest of data/ are always fetched fresh first.
// "npm run build" fills in the three lines below. Don't edit them by hand.
const VERSION = 'a7df01d62f';
const FILES = ["./","css/app.css","fonts/plus-jakarta-sans.woff2","images/app/icon-180.png","images/app/icon-192.png","images/app/icon-32.png","images/app/icon-512.png","images/app/icon-maskable-512.png","images/videos/15VR-I4U1Lo.jpg","images/videos/GFyYTTouq3c.jpg","images/videos/HoWv5sI5z-w.jpg","images/videos/JUDC8CxEECg.jpg","images/videos/L_2wF3IfD80.jpg","images/videos/Wb9IYj48jnw.jpg","images/videos/_BFGTRm_6fo.jpg","images/videos/g4pqPOQkdsE.jpg","images/videos/mVqNmORkzLs.jpg","images/videos/w0iuSpDK6Ps.jpg","images/videos/yMIjD5aEolQ.jpg","js/app.js","js/calendar.js","js/covers.js","js/icons.js","js/install.js","js/learn.js","js/planner.js","js/store.js","js/tools.js","js/util.js","manifest.webmanifest"];
const DATA_FILES = ["data/checklist.json","data/contacts.json","data/events.json","data/ideas.json","data/news.json","data/papers.json","data/planner.json","data/positions.json","data/prompt.json","data/quiz.json","data/security-event.json","data/security-office.json","data/security-venue.json","data/videos.json"];

const CACHE = 'freedom-partner-' + VERSION, DATA = 'freedom-partner-data';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await (await caches.open(DATA)).addAll(DATA_FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('freedom-partner-') && k !== CACHE && k !== DATA) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), base = new URL('./', self.location).href;
  if (r.method !== 'GET' || !u.href.startsWith(base)) return; // other sites, like YouTube, are left alone
  if (u.href.startsWith(base + 'data/')) e.respondWith(fresh(e, u));
  else if (r.mode === 'navigate' && [base, base + 'index.html'].includes(u.origin + u.pathname)) e.respondWith(kept('./', r));
  else e.respondWith(kept(u.origin + u.pathname, r));
});
const kept = async (key, r) => await (await caches.open(CACHE)).match(key) || fetch(r);
async function fresh(e, u) {
  const c = await caches.open(DATA), key = u.origin + u.pathname;
  const net = fetch(key, { cache: 'no-cache' }).then(async res => { if (res.ok) await c.put(key, res.clone()); return res; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match(key);
  if (!old) return net;
  // With a weak signal, show the last copy after 3 seconds.
  const slow = new Promise(ok => setTimeout(ok, 3000, old.clone()));
  return Promise.race([net.then(res => res.ok ? res : old, () => old), slow]);
}
