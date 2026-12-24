// TOPS service worker: makes the game installable. Network first, so updates always land; the game itself is never cached here.
// The one thing kept on the phone is the page that shows when there is no connection (offline.html, its picture and two fonts).
const C = 'tops-offline-1', KEEP = ['offline.html', 's4/look/rest/closed.webp', 's3/fonts/bebas-neue-latin-400-normal.woff2', 's4/look/fonts/barlow-500.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(KEEP.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^tops-offline-/.test(n) && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('offline.html').then(p => p || Response.error()))); return; }
  /* only the offline page's own few files, and only when the network fails */
  const p = new URL(r.url); if (p.origin === location.origin && KEEP.some(u => p.pathname.endsWith('/' + u))) e.respondWith(fetch(r).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || Response.error())));
});
