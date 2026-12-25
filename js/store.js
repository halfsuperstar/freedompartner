// Where people's own work is kept.
//
// Today everything is saved in the browser on one device. To make the calendar, checklists and
// assessments shared, write another backend with the same three functions and pass it to useBackend()
// before init():
//   load()              -> Promise of { kind: { id: item } }
//   put(kind, item)     -> Promise
//   remove(kind, id)    -> Promise
// and set shared: true, so the "only on this device" notes disappear.
const KEY = 'freedom-partner.v1';

const deviceBackend = {
  shared: false,
  async load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  async put() { localStorage.setItem(KEY, JSON.stringify(all)); },
  async remove() { localStorage.setItem(KEY, JSON.stringify(all)); }
};

let backend = deviceBackend, all = {}, onError = () => {};
export const store = {
  useBackend(b) { backend = b; },
  get shared() { return !!backend.shared; },
  onError(f) { onError = f; },
  async init() { all = await backend.load(); },
  list(kind) { return Object.values(all[kind] || {}); },
  get(kind, id) { return (all[kind] || {})[id]; },
  put(kind, item) {
    if (!item.id) item.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    (all[kind] ||= {})[item.id] = item;
    backend.put(kind, item).catch(onError);
    return item;
  },
  remove(kind, id) { if (all[kind]) { delete all[kind][id]; backend.remove(kind, id).catch(onError); } },
  dump() { return JSON.stringify({ app: 'freedom-partner', version: 1, saved: all }, null, 1); },
  // Adds what a backup holds; an item already here with the same id is replaced by the backup's copy.
  restore(text) {
    const d = JSON.parse(text);
    if (d.app !== 'freedom-partner' || typeof d.saved !== 'object') throw new Error('not a backup');
    let n = 0;
    for (const [kind, items] of Object.entries(d.saved)) for (const it of Object.values(items)) if (it && /^[\w-]+$/.test(it.id)) { this.put(kind, it); n++; }
    return n;
  }
};
