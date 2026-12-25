/* TOPS ASSET MANAGER (24 Dec, look-perf). One queue for files the page does not need at once, so art, models and data stop fighting each other for a phone's connection.
     TOPS_AM.get(url, {pri, as})   -> Promise. pri 0 = needed now, 1 = the next screen, 2 = when idle. as: 'buffer' (default) | 'blob' | 'text' | 'script' | 'image' (decoded, ready to draw)
     TOPS_AM.want([urls], pri)     -> warms the browser's cache for later (images are decoded off the main thread); safe to call twice
     TOPS_AM.screen(name)          -> warms what that screen usually leads to (TOPS_AM.next[name] = [urls] or a function returning them; look modules add their own)
     TOPS_AM.art(path, {pri, as})  -> as get(), for pictures and models under s4/look: kept on the phone by content (a repaint is a new address), within the limits below
     TOPS_AM.settled               -> a promise: the loading screen has gone, or a match is starting. Art for later screens waits on it, so the first screen has the line to itself
     TOPS_AM.tier()                -> 'low' | 'mid' | 'high': what this phone can hold; TOPS_AM.maxTex() = longest side worth keeping for a texture on it
   Deadlines: a file that sends nothing for 12 s (a script or picture tag: 30 s in all) is dropped and asked for again, so a stalled line can never hold the queue. The last place in the line is
   kept for pri 0, the files a match needs now.
   Rules: at most 4 at a time, 2 on a slow line; idle work waits while a match is live, the page is hidden, data saver is on, or anything more urgent is waiting; a failed file is
   tried 3 times. Nothing here touches the save, sign-in or the throw. */
(function () {
  'use strict'; if (window.TOPS_AM) return; const Q = [], P = new Map(); let busy = 0, t = 0, seq = 0; const log = [];
  const live = () => { try { return typeof S !== 'undefined' && !!S && !S.done; } catch (e) { return false; } }, pulling = () => { try { return live() && !!S.pulling; } catch (e) { return false; } };
  const conn = () => navigator.connection || {}, slow = () => { const c = conn(); return !!(c.saveData || /2g|3g/.test(c.effectiveType || '')); };
  const mayRun = q => q.pri === 0 || (!pulling() && (q.pri === 1 || (!live() && document.visibilityState === 'visible' && !conn().saveData && !busy)));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const STALL = 12000, WHOLE = 30000, late = (p, ms, url, stop) => new Promise((ok, no) => { const t = setTimeout(() => { no(new Error('timed out ' + url)); try { stop && stop(); } catch (e) {} }, ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
  /* read piece by piece: a big file on a slow line may take as long as it likes, as long as something keeps coming */
  const pull = async (url, as) => { const A = window.AbortController ? new AbortController() : null, stop = () => A && A.abort(), r = await late(fetch(url, A ? { signal: A.signal } : {}), STALL, url, stop); if (!r.ok) { stop(); throw new Error(url + ' ' + r.status); }
    if (!r.body || !r.body.getReader) return late(as === 'text' ? r.text() : as === 'blob' ? r.blob() : r.arrayBuffer(), WHOLE * 2, url, stop); const rd = r.body.getReader(), L = []; for (;;) { const x = await late(rd.read(), STALL, url, stop); if (x.done) break; L.push(x.value); }
    const b = new Blob(L, { type: r.headers.get('content-type') || '' }); return as === 'text' ? b.text() : as === 'blob' ? b : b.arrayBuffer(); };
  const once = (url, as) => as === 'script' ? tag(url, 'script') : as === 'image' ? tag(url, 'image') : location.protocol === 'file:' ? raw(url, as) : pull(url, as);
  const tag = (url, as) => { let el; return late(raw(url, as, x => { el = x; }), WHOLE, url, () => { if (el) { el.onload = el.onerror = null; if (as === 'script') el.remove(); else el.src = ''; } }); };
  const raw = (url, as, own) => as === 'script' ? new Promise((ok, no) => { const s = document.createElement('script'); own && own(s); s.src = url; s.async = true; s.onload = () => ok(true); s.onerror = () => { s.remove(); no(new Error('script ' + url)); }; document.head.appendChild(s); })
    : as === 'image' ? new Promise((ok, no) => { const i = new Image(); own && own(i); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('image ' + url)); i.src = url; })
    : new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = as === 'text' ? 'text' : as === 'blob' ? 'blob' : 'arraybuffer'; x.onload = () => x.response ? ok(x.response) : no(new Error('file ' + url)); x.onerror = () => no(new Error('file ' + url)); x.send(); });
  async function run(q) { busy++; const t0 = performance.now(); let err; for (let k = 0; k < 3; k++) { try { const v = await once(q.url, q.as); if (log.length < 200) log.push([q.url, q.pri, Math.round(performance.now() - t0)]); busy--; q.ok(v); return pump(); } catch (e) { err = e; if (k < 2) await wait(500 * (k + 1)); } }
    busy--; P.delete(q.key); q.no(err); pump(); }
  function pump() { clearTimeout(t); t = 0; if (!Q.length) return; Q.sort((a, b) => a.pri - b.pri || a.n - b.n); const max = slow() ? 2 : 4; for (let i = 0; i < Q.length && busy < max;) { if ((Q[i].pri === 0 || busy < max - 1) && mayRun(Q[i])) run(Q.splice(i, 1)[0]); else i++; } if (Q.length) t = setTimeout(pump, 700); }
  const AM = window.TOPS_AM = { next: {}, log,
    get(url, o) { o = o || {}; const as = o.as || 'buffer', pri = o.pri == null ? 0 : o.pri, key = as + '|' + url; const h = P.get(key); if (h) { const w = Q.find(q => q.key === key); if (w && pri < w.pri) { w.pri = pri; pump(); } return h; }
      const p = new Promise((ok, no) => { Q.push({ url, as, pri, key, ok, no, n: seq++ }); }); P.set(key, p); p.catch(() => {}); if (as !== 'script') p.then(() => { if (!o.keep) P.delete(key); }, () => {}); pump(); return p; },
    want(list, pri) { [].concat(list || []).forEach(u => { if (!u || AM._w[u]) return; AM._w[u] = 1; AM.get(u, { pri: pri == null ? 1 : pri, as: /\.(webp|png|jpe?g|svg)(\?|$)/i.test(u) ? 'image' : 'blob' }).catch(() => { delete AM._w[u]; }); }); }, _w: {},
    screen(name) { try { const n = AM.next[name]; AM.want(typeof n === 'function' ? n() : n, 1); } catch (e) { console.warn('TOPS_AM', name, e); } },
    tier() { const m = navigator.deviceMemory || 0, c = navigator.hardwareConcurrency || 4, px = Math.max(screen.width, screen.height) * (devicePixelRatio || 1); return (m && m <= 3) || c <= 3 || px < 1500 ? 'low' : (m && m <= 6) || px < 2500 ? 'mid' : 'high'; },
    maxTex() { return { low: 1024, mid: 1536, high: 2048 }[AM.tier()]; }, idle: () => !Q.length && !busy, state: () => ({ queued: Q.length, busy }) };
  document.addEventListener('visibilitychange', pump);
  let settle; AM.settled = new Promise(r => { settle = r; }); AM.settle = () => settle(); { const iv = setInterval(() => { const l = document.getElementById('loading'); if (document.readyState !== 'loading' && (!l || l.classList.contains('gone'))) { clearInterval(iv); setTimeout(settle, 400); } }, 200); }

  /* What the phone keeps, and the most of it. An iPhone short of space clears a site's storage as a whole, saves included, so the kept art stays well under what would make this site the
     one to clear: models 45 MB, pictures 40 MB, the least recently used goes first. ix = {url: [bytes, last used, cache]}. */
  const CAP = { 'tops-assets-v2': 45e6, 'tops-assets-v2i': 40e6 }, IX = 'tops_kept'; let ix = {}, ixT = 0; try { ix = JSON.parse(localStorage.getItem(IX) || '{}') || {}; } catch (e) {}
  const trim = () => { ixT = 0; try { for (const n in CAP) { const L = Object.entries(ix).filter(x => x[1][2] === n).sort((a, b) => a[1][1] - b[1][1]); let sum = L.reduce((a, x) => a + x[1][0], 0); const out = []; while (sum > CAP[n] && L.length > 4) { const x = L.shift(); sum -= x[1][0]; out.push(x[0]); delete ix[x[0]]; } if (out.length) caches.open(n).then(c => out.forEach(u => c.delete(u))).catch(() => {}); } localStorage.setItem(IX, JSON.stringify(ix)); } catch (e) {} };
  AM.kept = (cache, url, bytes) => { if (!CAP[cache]) return; const o = ix[url]; ix[url] = [bytes || (o && o[0]) || 0, Math.round(Date.now() / 1000), cache]; if (!ixT) ixT = setTimeout(trim, 4000); };
  AM.url = p => { const h = (window.TOPS_LV || {})[p]; return h ? p + '?v=' + h : p; };
  AM.art = async (p, o) => { o = o || {}; const as = o.as || 'image', u = new URL(AM.url(p), document.baseURI).href, n = /\.glb/.test(p) ? 'tops-assets-v2' : 'tops-assets-v2i', keep = window.caches && /\?v=/.test(u) && location.protocol !== 'file:'; let b = null, c = null;
    if (keep) try { c = await caches.open(n); const h = await c.match(u); if (h) b = await h.arrayBuffer(); } catch (e) {} const hit = !!b; if (!b) b = await AM.get(u, { pri: o.pri, as: 'buffer' }); if (c) { AM.kept(n, u, b.byteLength); if (!hit) c.put(u, new Response(b.slice(0))).catch(() => {}); } if (as === 'buffer') return b;
    const ty = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' }[p.split('.').pop()] || 'application/octet-stream', url = URL.createObjectURL(new Blob([b], { type: ty })); if (as === 'url') return url; const i = new Image(); i.src = url; try { await i.decode(); } catch (e) { await new Promise((ok, no) => { if (i.complete && i.naturalWidth) return ok(); i.onload = ok; i.onerror = () => no(new Error('image ' + p)); }); } setTimeout(() => URL.revokeObjectURL(url), 1000); return i; };
  window.addEventListener('load', () => setTimeout(() => { try { if (navigator.storage && navigator.storage.persist && (navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches)) navigator.storage.persist().catch(() => {}); } catch (e) {} }, 9000));   /* the home-screen app asks to keep its storage */

  /* a save that cannot be written used to fail in silence (TOPS_PERSIST_FAIL was set and nothing read it): say it once, between matches, to a player with no cloud copy */
  const nag = setInterval(() => { try { const f = window.TOPS_PERSIST_FAIL; if (!f || live() || (window.NET && NET.user)) return; clearInterval(nag); const d = document.createElement('button'); d.type = 'button'; d.id = 'topsNoSave'; d.textContent = 'This phone is not saving your career. Free some space or sign in to keep it.'; d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:95;min-height:48px;padding:12px 16px;border:0;border-radius:10px;background:#1D2025;color:#F4F0E8;font:600 14px/1.35 Barlow,sans-serif;text-align:left;box-shadow:0 10px 30px rgba(0,0,0,.6),inset 3px 0 0 #E2232A'; d.onclick = () => d.remove(); document.body.appendChild(d); } catch (e) {} }, 5000);

  /* offline start (tools/split/sw.js): once this page has really started, tell the service worker which files it runs on. The old, empty worker ignores it. */
  window.addEventListener('load', () => setTimeout(() => { try { const c = navigator.serviceWorker; if (!c || !window.TOPS_APP || !window.TC_API || window.TOPS_CFAIL) return; c.ready.then(r => { const w = r.active, L = [...document.querySelectorAll('script[src*="assets/ui/app-"]')].map(e => e.src); const A = window.TOPS_APP; [A.dg, A.exr].concat(Object.values(A.env || {})).forEach(u => u && L.push(new URL(u, document.baseURI).href));
    if (w) w.postMessage({ t: 'keep', build: window.TOPS_BUILD, page: r.scope + (/\/next\/(index\.html)?$/.test(location.pathname) ? 'next/' : ''), urls: [...new Set(L)] }); }).catch(() => {}); } catch (e) {} }, 6000));

  /* ---- the big data that used to sit inside the page (tools/split/split.js): room lighting (EXR) and dart shapes. In the one-file build it is still inline and this hands it over the same way. ---- */
  const APP = window.TOPS_APP || {}, envs = {}, kinds = t => t <= 1 ? 'pub' : t <= 3 ? 'club' : 'stage';
  const ready = k => { if (envs[k]) return envs[k]; const b64 = window.TOPS_ENV && TOPS_ENV[k]; if (b64) return envs[k] = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; return null; };
  const load = (k, pri) => APP.env && APP.env[k] ? Promise.all([AM.get(APP.env[k], { pri, keep: 1 }), window.THREE && THREE.EXRLoader ? 1 : AM.get(APP.exr, { pri, as: 'script' })]).then(r => { envs[k] = r[0]; return r[0]; }) : Promise.reject(new Error('no env ' + k));
  /* the room's light data if it is here, else null and `then` runs once it is (never while a dart is being thrown: unpacking it takes a moment) */
  window.TOPS_ENVDATA = (k, then) => { const b = ready(k); if (b && window.THREE && THREE.EXRLoader) return b; load(k, 0).then(() => { const go = () => pulling() ? setTimeout(go, 250) : then(); go(); }).catch(e => console.warn('room light', k, e && e.message)); return null; };
  const dart = pri => { if (window.TOPS_DG_RAW || !APP.dg) return Promise.resolve(); return AM.get(APP.dg, { pri, as: 'script' }); };
  const tierNow = () => { try { const c = career(); return (c && (c.circuit ? c.circuit.level : c.tier)) | 0; } catch (e) { return 0; } };
  const warm = pri => { dart(pri).catch(() => {}); const k = kinds(tierNow()); if (!ready(k)) load(k, pri).catch(() => {}); };
  window.addEventListener('load', () => setTimeout(() => warm(1), 600)); AM.matchData = () => warm(0);
  document.addEventListener('DOMContentLoaded', () => { const f = window.beginMatch; if (typeof f === 'function') window.beginMatch = function () { try { AM.settle(); AM.matchData(); } catch (e) {} return f.apply(this, arguments); }; });
})();
