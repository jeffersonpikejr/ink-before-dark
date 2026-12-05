// Ink Before Dark: offline support. Network first for the page so a new version always wins;
// the cache is only what you get when there is no network.
// Only the game's own files are kept, each under one fixed name, and only a good answer (200, from this site, not a redirect)
// may replace a kept copy. An error page, a redirect or an address with an odd query string can never become the offline game,
// and the cache cannot grow. Anything that is not one of these files is left to the browser. `node test/sw.mjs` holds this.
const CACHE = 'ibd-v0.20.1';
const SHELL = ['./', 'index.html', 'privacy.html', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png'];
const HERE = new URL('./', self.location.href);
const KEPT = new Map(SHELL.map(p => { const u = new URL(p, HERE); return [u.pathname, u.href]; }));
// the fixed name a request is kept under: its address without the query string, if it is one of the game's files
const nameOf = request => { const u = new URL(request.url); return u.origin === HERE.origin ? KEPT.get(u.pathname) : undefined; };
const good = r => !!r && r.ok && r.status === 200 && r.type === 'basic' && !r.redirected;
self.addEventListener('install', e => {
  // all six are fetched before any is kept, so an install that fails leaves nothing half-kept behind
  e.waitUntil(Promise.all([...KEPT.values()].map(name =>
    fetch(new Request(name, { cache: 'reload' })).then(r => { if (!good(r)) throw new Error('could not fetch ' + name); return [name, r]; })
  )).then(got => caches.open(CACHE).then(c => Promise.all(got.map(([name, r]) => c.put(name, r))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ibd-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const name = nameOf(e.request); if (!name) return;
  e.respondWith(fetch(e.request).then(r => {
    if (good(r)) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(name, copy)).catch(() => {})); }
    return r;
  }, () => caches.open(CACHE).then(c => c.match(name)).then(r => r || Response.error())));
});
