// TOPS service worker (24 Dec, look-perf). Makes the game installable (as before) and lets it start with no signal. release.yml must copy it to the site root (docs/look/PERF.md has the lines);
// until then the site keeps the old empty one and everything still works, online only.
// Rules: only GETs to this site, never a request with a Range (sound streaming on iPhone), never version.json, never another host (sign-in, saves), so nothing about saves passes through here.
//   the page itself   network first; the kept copy only when there is no answer in 4 s, or none at all. A new release therefore shows as soon as it is reachable.
//   app-*.<hash>      kept copy first: the name is the content
//   pictures, fonts   kept copy at once; one kept before the current release is fetched again first (its name does not change when it is repainted), the kept copy only if that takes over 3 s
const SHELL = 'tops-shell', CODE = 'tops-code', ART = 'tops-art'; const ART_MAX = 450;
let built = 0;   /* when the release the player is on was built (TOPS_BUILD is a time) */
const builtAt = async () => { if (!built) { try { const r = await (await caches.open(SHELL)).match(site + 'built'); built = r ? +(await r.text()) || 0 : 0; } catch (x) {} } return built; };
const setBuilt = async t => { const m = /TOPS_BUILD="(\d+)"/.exec(t); if (m && +m[1] > (await builtAt())) { built = +m[1]; await (await caches.open(SHELL)).put(site + 'built', new Response(m[1])); } };
const site = self.registration.scope, HASHED = /\/assets\/ui\/app-[\w-]+-[0-9a-f]{8}\.(js|css|bin)$/, PIC = /\/(s3|s4|assets|img|brand)\/.+\.(webp|png|jpe?g|svg|woff2)$/i;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* the page, once it has started, lists the files it runs on: they are kept, and older builds' files go (the build before stays, in case the kept page is still that one) */
self.addEventListener('message', e => { const m = e.data || {}; if (m.t !== 'keep' || !Array.isArray(m.urls)) return; e.waitUntil((async () => { const c = await caches.open(CODE); const want = m.urls.filter(u => u.startsWith(site) && HASHED.test(new URL(u).pathname));
  for (const u of want) if (!(await c.match(u))) { try { const r = await fetch(u, { cache: 'force-cache' }); if (r.ok) await c.put(u, r); } catch (x) {} }
  const s = await caches.open(SHELL); for (const how of ['force-cache', 'no-cache']) try { const r = await fetch(m.page, { cache: how }); if (r.ok && /text\/html/.test(r.headers.get('content-type') || '')) { const t = await r.clone().text(); if (want.length && want.every(u => t.includes(new URL(u).pathname.split('/').pop()))) { await s.put(m.page, r); break; } } } catch (x) {}
  const live = new Set(want); for (const k of await s.keys()) { const t = await (await s.match(k)).text(); for (const f of t.match(/assets\/ui\/app-[\w-]+-[0-9a-f]{8}\.(?:js|css|bin)/g) || []) live.add(site + f); } for (const k of await c.keys()) if (!live.has(k.url)) await c.delete(k); })()); });
const page = async (e, key) => { const s = await caches.open(SHELL), old = await s.match(key); const net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(r.clone().text().then(setBuilt).catch(() => {})); return r; }); if (!old) return net; let t; const slow = new Promise(r => { t = setTimeout(() => r(null), 4000); }); const r = await Promise.race([net.catch(() => null), slow]); clearTimeout(t); return r || old; };   /* a kept page is only replaced by the 'keep' message, once the new one has really started and its files are in */
const code = async e => { const c = await caches.open(CODE), h = await c.match(e.request.url); if (h) return h; const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request.url, r.clone())); return r; };
const art = async e => { const c = await caches.open(ART), h = await c.match(e.request.url); const get = () => fetch(e.request.url).then(async r => { if (!r.ok || r.status !== 200) return r; const k = r.clone(), H = new Headers(k.headers); H.set('x-kept', Date.now()); await c.put(e.request.url, new Response(await k.blob(), { status: 200, headers: H })); if (Math.random() < .03) { const ks = await c.keys(); for (const x of ks.slice(0, Math.max(0, ks.length - ART_MAX))) await c.delete(x); } return r; });
if (!h) return get().catch(() => fetch(e.request)); if ((+h.headers.get('x-kept') || 0) > (await builtAt())) return h;
  let t; const slow = new Promise(r => { t = setTimeout(() => r(null), 3000); }); const net = get(); e.waitUntil(net.catch(() => {})); const r = await Promise.race([net.catch(() => null), slow]); clearTimeout(t); return r && r.ok ? r : h; };
self.addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(site) || q.headers.has('range')) return; const p = new URL(q.url).pathname; if (/version\.json$/.test(p)) return;
  if (q.mode === 'navigate') { const key = site + (p.startsWith(new URL(site).pathname + 'next/') ? 'next/' : ''); return e.respondWith(page(e, key)); }
  if (HASHED.test(p)) return e.respondWith(code(e)); if (PIC.test(p)) return e.respondWith(art(e)); });
