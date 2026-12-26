// Putting the hub on a phone's home screen.
import { icon } from './icons.js';
import { $, back, item, toast } from './util.js';
import { store } from './store.js';

const ua = navigator.userAgent || '';
const isApple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), isAndroid = /Android/.test(ua);
const onHome = () => !!navigator.standalone || !!globalThis.matchMedia?.('(display-mode: standalone)').matches;
let ask = null;
export const setAsk = e => { ask = e; };

const list = s => `<ol class="steps">${s.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`;
const IPHONE = `<section class="s16"><h2 class="t16">On an iPhone or iPad</h2>${list(['Open this page in <b>Safari</b>.', 'Tap <b>Share</b>. If you don\'t see it, tap the three dots first.', 'Tap <b>Add to Home Screen</b>. You may need to scroll down.', 'Tap <b>Add</b>.'])}</section>`;
const ANDROID = () => `<section class="s16"><h2 class="t16">On an Android phone</h2>${ask ? '<button class="btn wide" data-act="install">Add it now</button>' : list(['Open this page in <b>Chrome</b>.', 'Tap the three dots at the top.', 'Tap <b>Add to home screen</b>, then <b>Install</b>.'])}</section>`;
export function installPage() {
  if (onHome()) return `<div class="stack narrow">${back('#profile', 'Add to your phone')}<p class="lead">You're all set. The hub is on this phone.</p></div>`;
  return `<div class="stack narrow">${back('#profile', 'Add to your phone')}<p class="lead">Keep the hub on your home screen and open it like any app. There's no login.</p>${isAndroid ? ANDROID() + IPHONE : IPHONE + ANDROID()}<p class="note">It opens without a signal too. Videos and new headlines need one.</p></div>`;
}
// Shown on Home until it's added or closed, and only on a phone.
export const installRow = () => (isApple || isAndroid) && !onHome() && !window.claude && !store.get('settings', 'no-install')
  ? `<div class="tee"><div class="row"><div class="g">${item('#install', 'plus', 'Add to your phone', 'Open the hub like any app')}</div><button class="round" data-act="no-install" aria-label="Don't show this again">${icon('close', 20)}</button></div></div>` : '';
export const installActs = {
  install: async () => { const a = ask; ask = null; if (!a) return; a.prompt(); const r = await a.userChoice.catch(() => null); if (r?.outcome === 'accepted') toast('Added to your phone'); },
  'no-install': () => store.put('settings', { id: 'no-install' })
};

// Keep a copy on the phone, and move to a new version when the hub opens.
export function keepOnPhone() {
  if (window.claude || !('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const had = !!navigator.serviceWorker.controller, opened = Date.now();
  let done = false;
  const busy = () => $('#sheet').open || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && !busy() && Date.now() - opened < 15000) { done = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('No offline copy', e));
  // An app left open for hours loads today's headlines when they come back to it.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !busy() && Date.now() - opened > 3 * 3600e3) location.reload(); });
}
