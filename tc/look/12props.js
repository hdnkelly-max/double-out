/* TOPS LOOK · 12 props: the studio range (darts, trophies, shirts, flights, parts, packs, money), rendered in Blender (blender/jobs/props_*.py).
   TOPS_PROPS.url(kind, id, size) -> path, or '' when there is no picture (the caller keeps today's art). kinds: darts, trophies, shirts, flights, parts, gear, misc.
     darts: a barrel id ('razor'); size 'set' = three fanned, 't' = 400 px tile. trophies: 'palace', 'tr_palace', 'ev_worlds', 'tr_ev_worlds' (size 't' = 200 px).
     shirts and flights: any '#hex' (the nearest colour in the range, '' if nothing is close) or a sponsor id 'sp_harrows'.
   The manifest line below is written by tools/look/props-manifest.js from the files in s4/look/props. A file that fails to load drops out and the old art comes back. */
(function () {
  if (!window.TOPS_LOOK) return;
  const HAVE = /*MANIFEST*/{}/*END*/, BASE = 's4/look/props/', V = HAVE.v || '1', dead = {};
  const has = (k, id) => !!(HAVE[k] && HAVE[k].indexOf(' ' + id + ' ') >= 0) && !dead[k + '/' + id];
  const rgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; };
  const near = {};
  function nearest(kind, h) { const key = kind + h; if (key in near) return near[key]; const c = rgb(h); let best = '', d = 34; if (c && HAVE[kind]) HAVE[kind].trim().split(/\s+/).forEach(id => { if (!/^[0-9a-f]{6}$/.test(id)) return; const q = rgb(id), e = Math.hypot(...q.map((v, i) => v - c[i])); if (e < d) { d = e; best = id; } }); return near[key] = best; }
  function url(kind, id, size) {
    if (!id) return ''; id = String(id).trim(); let k = kind === 'dart' ? 'darts' : kind;
    if (k === 'trophies') { id = id.replace(/^tr_/, ''); if (id === 'ev_worlds' && !has(k, id)) id = 'palace'; }
    if ((k === 'shirts' || k === 'flights') && /^#?[0-9a-f]{6}$/i.test(id)) { id = id.replace('#', '').toLowerCase(); if (!has(k, id)) id = nearest(k, id); }
    const n = size === 'set' ? id + '_set' : size === 't' && has(k, id + '_t') ? id + '_t' : id;
    return id && has(k, n) ? BASE + k + '/' + n + '.webp?v=' + V : '';
  }
  const drop = u => { const m = /props\/(\w+)\/([\w-]+)\.webp/.exec(u || ''); if (m) dead[m[1] + '/' + m[2]] = 1; };
  window.TOPS_PROPS = { url, has, list: k => (HAVE[k] || '').trim().split(/\s+/).filter(Boolean) };

  /* ---------- today's pictures, swapped in place: no layout changes here ---------- */
  const safe = f => { try { return f(); } catch (e) { return ''; } };
  const memo = new Map();                                              // a picture the game drew -> what it shows
  const isDef = s => !s.custom && (!s.shaft || s.shaft.id === 'med') && (!s.fl || s.fl.id === 'standard') && (!s.pt || s.pt.id === 'std');
  safe(() => {                                                         // darts you are not holding are shown as sold; your own keeps the live render of your parts, except in the shop and locker tiles
    const _d = window.V && V.dartShot || (typeof V !== 'undefined' && V.dartShot); if (!_d) return;
    V.dartShot = function (color, setup) { const b = setup && setup.barrel && setup.barrel.id, mine = safe(() => barrel().id);
      if (b && b !== mine && !(setup && setup.custom === true)) { const u = url('darts', b, 't'); if (u) return u; }
      const r = _d.apply(this, arguments); if (typeof r === 'string') { if (memo.size > 60) memo.clear(); memo.set(r, setup && setup.custom === true ? { flight: color } : { dart: b, plain: setup ? isDef(setup) : true }); } return r; };
  });
  const BIGPX = 210;
  function want(el, u) {                                               // -> [url, fit] or null
    let m;
    if ((m = /assets\/cards\/(tr_\w+)\.webp/.exec(u))) return url('trophies', m[1], el.clientHeight > 130 ? '' : 't');
    if ((m = /s4\/home\/trophies\/(tr_ev_\w+)\.webp/.exec(u))) return url('trophies', m[1], 't');
    if ((m = /assets\/rb\/(?:d|ds|dsq|dw)_(\w+)\.jpg/.exec(u))) return url('darts', m[1], el.clientWidth > BIGPX ? '' : 't');
    if (/assets\/ui\/ic_(cash|star|trophy)\.webp/.test(u)) return url('misc', { cash: 'coins', star: 'xp', trophy: 'medal' }[RegExp.$1]);
    if (/assets\/rb\/pack\.jpg/.test(u)) return url('misc', 'pack');
    const k = memo.get(u); if (k && el.closest('.ri-dart') && k.flight) return url('flights', k.flight);
    return '';
  }
  const ok = {}, wait = {};
  function load(u, f) { if (ok[u]) return f(); if (wait[u]) return wait[u].push(f); wait[u] = [f]; const im = new Image(); im.decoding = 'async'; im.onload = () => { ok[u] = 1; wait[u].forEach(g => g()); delete wait[u]; }; im.onerror = () => { drop(u); delete wait[u]; }; im.src = u; }
  function put(el, u) { if (!u || el.dataset.pp === u) return; load(u, () => { if (!el.isConnected || el.dataset.pp === u) return; if (el.tagName === 'IMG') { el.src = u; el.style.objectFit = 'contain'; } else { el.style.backgroundImage = 'url("' + u + '")'; el.style.backgroundSize = 'contain'; el.style.backgroundRepeat = 'no-repeat'; el.style.backgroundPosition = '50% 50%'; el.style.backgroundBlendMode = 'normal'; } el.dataset.pp = u; el.classList.add('pp'); }); }
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.bottom > -400 && r.top < innerHeight + 500 && r.right > -300 && r.left < innerWidth + 400; };
  let later = null;
  function lazy(el, u) { if (!u) return; if (visible(el) || !window.IntersectionObserver) return put(el, u); if (!later) later = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { later.unobserve(e.target); put(e.target, e.target._pp); } }), { rootMargin: '400px' }); el._pp = u; later.observe(el); }
  function scan(root) {
    const app = document.getElementById('rbApp');
    if (app && (root.contains(app) || app.contains(root))) {
      app.querySelectorAll('.rb-th[data-bid]').forEach(b => { const i = b.querySelector('.rb-im'); if (i) lazy(i, url('darts', b.dataset.bid, 't')); });
      const inSetup = app.querySelector('[data-sub="setup"][aria-selected="true"]'), on = app.querySelector('.rb-th[data-bid][aria-pressed="true"]');
      if (on && !inSetup) { const h = app.querySelector('.rb-card > .rb-slot:first-child > .rb-im'); if (h && !h.closest('.rb-th')) put(h, url('darts', on.dataset.bid)); }
      const kit = app.querySelector('.rb-g2 .rb-card[data-go="shop"] .rb-im'); if (kit) put(kit, url('darts', safe(() => barrel().id), 'set') || url('darts', safe(() => barrel().id)));
      app.querySelectorAll('.rb-im[style*="shirt.jpg"]').forEach(i => put(i, shirtNow()));
    }
    const each = el => { if (el.dataset.pp) return; const s = el.tagName === 'IMG' ? el.getAttribute('src') : (/url\(["']?([^"')]+)/.exec(el.style.backgroundImage || '') || [])[1]; if (s) lazy(el, want(el, s)); };
    if (root.matches && root.matches('img[src],[style*="url("]')) each(root); root.querySelectorAll('img[src],[style*="url("]').forEach(each);
  }
  // the shirt on your back: a sponsor's kit, else your colour
  function shirtNow() { return safe(() => { const a = window.TOPS_SPONSORS && TOPS_SPONSORS.kit && TOPS_SPONSORS.kit(); const u = a && a.id ? url('shirts', 'sp_' + a.id) : ''; if (u) return u; const vl = save.vlook && save.vlook.shirt; return url('shirts', vl || (save.look && save.look.shirt)) || url('shirts', '1c1c1c'); }); }
  TOPS_PROPS.shirt = shirtNow;
  const todo = new Set(); let t = 0; const flush = () => { t = 0; const L = [...todo]; todo.clear(); L.forEach(n => { if (n.isConnected) try { scan(n); } catch (e) {} }); };
  const playing = () => safe(() => typeof S !== 'undefined' && S && !S.done);   // nothing to do in a live match
  const go = () => { if (!document.body) return; new MutationObserver(ms => { if (playing()) return; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) todo.add(n); })); if (todo.size && !t) t = setTimeout(flush, 30); }).observe(document.body, { childList: true, subtree: true }); scan(document.body); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
