/* S5 LOOK · CAST ART (24 Dec). Every player as a studio still (blender/jobs/cast.py -> s4/look/cast/), used wherever the game showed a live 256 px render.
   window.TOPS_CASTART
     .has(key[, kind])          is there art for this model key ('hayden', 'tlee', ...)
     .url(key, kind)            plain file: 'face' 384 sq (lists, rounds) | 'bust' 720 sq (head and shoulders) | 'hero' 900x1350 (full body, darts in hand) | 'win' 900x1350 (celebration)
     .shadow(key, 'hero'|'win') the matching contact shadow, same frame as the figure: lay it under the figure at the same size
     .draw(key, kind, look)     Promise of a URL with the look's shirt colour and sponsor on it (look: a save.look, or {col:'#rrggbb', logo:url, label:'TEXT', trim:'#rrggbb'}); the plain file when the look wears the shirt as made
     .keyFor(name[, look])      the model key this name plays with (the player: their own pick), or null
     .me(kind)                  sync URL for the player wearing their current shirt; '' while a recolour is being made ('tops-avatars' fires when it is ready)
     .img(name, kind, cls)      <img> markup for a name, or ''
     <img data-cast="win">      in any markup: becomes the player, in the shirt he has on
   window.TOPS_MEART(kind, cls) markup for a picture of the player that also works with the look off (then the game's own render)
   The game's own V.portrait / V.heroShot are wrapped: same arguments, same '' = not ready yet contract, a file URL instead of a WebGL read-back. A look this art cannot show (Tripo off, a model with no
   art, the custom creator face) goes to the original render. Presentation only: nothing here reads or writes a throw, score, price or save. */
window.TOPS_CASTFILE = (k, kind) => { const D = window.TOPS_CASTDATA; return D && D.keys[k] ? `s4/look/cast/${k}_${kind}.webp?v=${D.v}` : ''; };   /* plain file, look on or off */
window.TOPS_MEART = function (kind, cls) { const c = cls ? ` class="${cls}"` : ''; if (window.TOPS_CASTART) return `<img${c} alt="" data-cast="${kind}">`; let u = ''; try { u = kind === 'face' ? V.portrait(save.look, save.name || 'You', 0, 0) : V.heroShot(save.look, save.name || 'You', 0, save.flight); } catch (e) {} return u ? `<img${c} alt="" src="${u}">` : ''; };
if (window.TOPS_LOOK) (function () {
  'use strict';
  const D = window.TOPS_CASTDATA || { keys: {}, quad: {}, v: '0' }, DIR = 's4/look/cast/', LET = { bust: 'b', hero: 'h', win: 'w', face: 'f', joy: 'j', roar: 'r', gut: 'g' };   /* joy, roar, gut: his face for the payoff screens (blender/jobs/moods.py), the four people who can be the player */
  const has = (k, kind) => !!(k && D.keys[k] && (!kind || D.keys[k].includes(LET[kind] || '?')));
  const file = n => DIR + n + '.webp?v=' + D.v;
  const url = (k, kind) => has(k, kind = LET[kind] ? kind : 'bust') ? file(k + '_' + kind) : '';
  const shadow = (k, kind) => has(k, kind) && (kind === 'hero' || kind === 'win') ? file(k + '_' + kind + '_shadow') : '';
  const hexOk = c => /^#[0-9a-f]{6}$/i.test(c || '');
  const hex = c => c == null ? null : typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : hexOk(c) ? c.toLowerCase() : null;

  /* ---------- who ---------- */
  const FR = { DAVID: 'tdavid', LEE: 'tlee', GENE: 'tgene' };
  const sv = () => { try { return typeof save !== 'undefined' ? save : null; } catch (e) { return null; } };
  const meKey = () => { try { const k = window.TOPS_TRME && window.TOPS_TRME(); if (k) return k; } catch (e) {} return null; };
  const isMe = (name, look) => { try { const s = sv(), u = String(name || '').toUpperCase(); if (!u || !s) return false; const me = (s.name && u === String(s.name).toUpperCase()) || (!s.name && u === 'YOU') || (u === 'YOU' && !FR[u]); if (!me) return false;
    /* an opponent who shares the player's name in this match is drawn as the opponent */
    const l = window.TOPS_FBCTX && TOPS_FBCTX.last && TOPS_FBCTX.last(), S0 = window.TOPS_FBCTX && TOPS_FBCTX.S && TOPS_FBCTX.S(); return !(S0 && !S0.done && l && look && look !== s.look && String(l[1] || '').toUpperCase() === u && (l[0] === look || JSON.stringify(l[0]) === JSON.stringify(look))); } catch (e) { return false; } };
  const keyFor = (name, look) => { try { if (!window.TOPS_TRIPO || !name) return null; if (isMe(name, look)) return meKey(); const u = String(name).toUpperCase().trim(); if (FR[u]) return FR[u]; return window.TOPS_FBCTX && TOPS_FBCTX.key ? TOPS_FBCTX.key([look || null, name]) : null; } catch (e) { return null; } };

  /* ---------- the shirt a look wears: a sponsor's kit first, then a colour the player put on; otherwise the shirt as made ---------- */
  const kitNow = () => { try { const a = window.TOPS_SPONSORS && TOPS_SPONSORS.kit && TOPS_SPONSORS.kit(); return a && a.id ? a : null; } catch (e) { return null; } };
  function wear(look, mine) {
    if (!look && !mine) return null; look = look || {}; if (look.col || look.logo || look.label) return { col: hex(look.col), logo: look.logo || null, label: look.label || '', trim: hex(look.trim) || '#ffffff' };
    const K = mine ? kitNow() : null; if (K && (hex(K.shirt) || K.logo || K.label)) return { col: hex(K.shirt), logo: K.logo || null, label: K.label || K.brand || '', trim: hex(K.trim) || '#ffffff' };
    if (look.kit && window.TOPS_KITS && TOPS_KITS[look.kit]) return { col: hex(TOPS_KITS[look.kit].c[0]), logo: null, label: '', trim: '#ffffff' };
    if (look.shirtTint && hex(look.shirt)) return { col: hex(look.shirt), logo: null, label: '', trim: '#ffffff' };
    return null; }

  /* ---------- recolour: scene-linear light on a grey shirt x the new colour, through the same filmic curve the stills were graded with ---------- */
  const C = D.curve || { ex: 1, A: .22, B: .3, C: .1, D: .2, E: .012, F: .3, W: 5 };
  const fz = v => ((v * (C.A * v + C.C * C.B) + C.D * C.E) / (v * (C.A * v + C.B) + C.D * C.F)) - C.E / C.F, fw = fz(C.W * 2);
  const LIGHT = new Float32Array(256); for (let i = 0; i < 256; i++) LIGHT[i] = Math.pow(i / 255, 2.2) * (D.lmax || 1.6);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const IMG = {}; const load = u => IMG[u] || (IMG[u] = new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = () => { delete IMG[u]; no(new Error('cast art ' + u)); }; im.src = u; }));
  function label(text, trim) { /* a sponsor with no logo file: its name in the trim colour, stacked */
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'), w = String(text || '').toUpperCase().split(/\s+/).filter(Boolean), L = []; let cur = ''; w.forEach(q => { if (cur && (cur + ' ' + q).length > 11) { L.push(cur); cur = q; } else cur = cur ? cur + ' ' + q : q; }); if (cur) L.push(cur);
    const l = L.slice(0, 3); let fs = Math.min(92, 150 / Math.max(1, l.length)); x.font = `400 ${fs}px "Bebas Neue","Barlow Condensed",sans-serif`; const mw = Math.max(...l.map(t => x.measureText(t).width), 1); fs = Math.min(fs, fs * 244 / mw); x.font = `400 ${fs}px "Bebas Neue","Barlow Condensed",sans-serif`; x.fillStyle = trim || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((t, i) => x.fillText(t, 128, 82 + (i - (l.length - 1) / 2) * fs * .98)); return c; }
  /* the pixel work, self-contained so it can run in a worker (a 900 px picture is ~100 ms of a phone's main thread otherwise). in: base, shirt, badge as pixels; out: base recoloured */
  function px(d, m, art, T, LIGHT, C, Cw) {
    const fz = v => ((v * (C.A * v + C.C * C.B) + C.D * C.E) / (v * (C.A * v + C.B) + C.D * C.F)) - C.E / C.F, curve = x => { const y = Math.min(1, Math.max(0, fz(Math.max(0, x) * C.ex * 2) / Cw)); return y <= .0031308 ? y * 12.92 : 1.055 * Math.pow(y, 1 / 2.4) - .055; };
    const lin = c => (c /= 255) <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4), shade = (L, a) => curve(Math.max(0, L - .012) / .4 * a + L * .02);
    const LU = [0, 1, 2].map(c => { const t = new Uint8ClampedArray(256), a = T ? lin(T[c]) : 0; for (let i = 0; i < 256; i++) t[i] = shade(LIGHT[i], a) * 255 + .5; return t; });
    for (let i = 0; i < d.length; i += 4) { const ma = m[i + 3]; if (ma < 3 || !d[i + 3]) continue; const f = Math.min(1, ma / d[i + 3]), g = m[i], la = art ? art[i + 3] / 255 * .94 : 0; if (!T && !la) continue;
      for (let c = 0; c < 3; c++) { let v = T ? LU[c][g] : d[i + c]; if (la) v += (shade(LIGHT[g], lin(art[i + c])) * 255 - v) * la; d[i + c] += (v - d[i + c]) * f; } } }
  const OFF = typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined' && typeof createImageBitmap !== 'undefined'; let WK = null, wid = 0; const WP = new Map();
  function worker() {
    if (WK || !OFF) return WK; try {
      const src = 'const px=' + px.toString() + ';const J=' + (async function (e) { const q = e.data; try {
        const w = q.base.width, h = q.base.height, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }), get = b => { x.clearRect(0, 0, w, h); x.drawImage(b, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
        const m = get(q.sh).data, art = q.art ? get(q.art).data : null, id = get(q.base); px(id.data, m, art, q.T, q.L, q.C, q.Cw); x.putImageData(id, 0, 0); let b = await c.convertToBlob({ type: 'image/webp', quality: .92 }); self.postMessage({ id: q.id, b }); } catch (x) { self.postMessage({ id: q.id, err: String(x) }); } }).toString() + ';self.onmessage=J;';
      WK = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); WK.onmessage = e => { const r = WP.get(e.data.id); WP.delete(e.data.id); if (r) e.data.b ? r[0](e.data.b) : r[1](new Error(e.data.err)); }; WK.onerror = () => { WP.forEach(r => r[1](new Error('worker'))); WP.clear(); WK = 0; }; } catch (e) { WK = 0; } return WK; }
  /* the chest badge, projected onto the shirt (three corners measured in the render: top left, top right, bottom left) */
  async function badge(k, kind, W, w, h) {
    const q = D.quad && D.quad[k + '_' + kind]; if (!q || !(W.logo || W.label)) return null; let im = null; if (W.logo) im = await load(W.logo).catch(() => null); if (!im && W.label) { try { await document.fonts.load('400 40px "Bebas Neue"'); } catch (e) {} im = label(W.label, W.trim); } if (!im) return null;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, ac = document.createElement('canvas'); ac.width = w; ac.height = h; const a = ac.getContext('2d'), ox = q[0] * w, oy = q[1] * h, ux = q[2] * w - ox, uy = q[3] * h - oy, vx = q[4] * w - ox, vy = q[5] * h - oy;
    const s = Math.min(1, iw / ih), t = Math.min(1, ih / iw); a.setTransform(ux * s / iw, uy * s / iw, vx * t / ih, vy * t / ih, ox + ux * (1 - s) / 2 + vx * (1 - t) / 2, oy + uy * (1 - s) / 2 + vy * (1 - t) / 2); a.imageSmoothingQuality = 'high'; a.drawImage(im, 0, 0); return ac; }
  async function paint(k, kind, W) {
    const base = await load(url(k, kind)), sh = await load(file(k + '_' + kind + '_shirt')), w = base.naturalWidth, h = base.naturalHeight, art = await badge(k, kind, W, w, h).catch(() => null), T = W.col ? rgb(W.col) : null;
    if (kind !== 'face' && worker()) try { const bm = await Promise.all([createImageBitmap(base), createImageBitmap(sh), art ? createImageBitmap(art) : null]), id = ++wid;
      const b = await new Promise((ok, no) => { WP.set(id, [ok, no]); setTimeout(() => { if (WP.delete(id)) no(new Error('slow')); }, 8000); WK.postMessage({ id, base: bm[0], sh: bm[1], art: bm[2], T, L: LIGHT, C, Cw: fw }, bm.filter(Boolean)); }); return URL.createObjectURL(b); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }), get = i => { x.clearRect(0, 0, w, h); x.drawImage(i, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
    const m = get(sh).data, ad = art ? get(art).data : null, id = get(base); px(id.data, m, ad, T, LIGHT, C, fw); x.putImageData(id, 0, 0);
    if (kind === 'face') return cv.toDataURL('image/png');   /* small, and the loader card keeps it across the page change */
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(URL.createObjectURL(b)) : no(new Error('blob')), 'image/png')); }

  const MEMO = new Map(), BUSY = new Map(), FAIL = new Map();
  const mk = (k, kind, W) => [k, kind, W.col, W.logo, W.label, W.trim].join('|');
  function ask(k, kind, W) {
    const id = mk(k, kind, W); if (MEMO.has(id)) return Promise.resolve(MEMO.get(id)); if (BUSY.has(id)) return BUSY.get(id);
    const p = paint(k, kind, W).then(u => { BUSY.delete(id); MEMO.set(id, u); while (MEMO.size > 16) { const o = MEMO.keys().next().value, v = MEMO.get(o); MEMO.delete(o); if (/^blob:/.test(v)) setTimeout(() => { try { URL.revokeObjectURL(v); } catch (e) {} }, 60000); } return u; }, e => { BUSY.delete(id); FAIL.set(id, (FAIL.get(id) | 0) + 1); throw e; });
    BUSY.set(id, p); return p; }
  const canTint = k => has(k) && D.keys[k].includes('s');
  const draw = (k, kind, look) => { kind = LET[kind] ? kind : 'bust'; if (!has(k, kind)) return Promise.reject(new Error('no cast art for ' + k)); const W = wear(look, look && look === (sv() || {}).look); return W && canTint(k) ? ask(k, kind, W).catch(() => url(k, kind)) : Promise.resolve(url(k, kind)); };
  /* sync form for the game's draw code: a URL now, or '' (its placeholder stays) and a 'tops-avatars' refresh when the recolour lands */
  function now(k, kind, look, mine) {
    if (!has(k, kind)) return null; const W = wear(look, mine); if (!W || !canTint(k)) return url(k, kind); const id = mk(k, kind, W); if (MEMO.has(id)) return MEMO.get(id); if ((FAIL.get(id) | 0) >= 2) return url(k, kind);
    ask(k, kind, W).then(ping, ping); return ''; }
  let pt = 0; const ping = () => { clearTimeout(pt); pt = setTimeout(() => { try { document.dispatchEvent(new Event('tops-avatars')); } catch (e) {} try { window.__rsRedo && window.__rsRedo(); } catch (e) {} }, 60); };

  const mineArgs = (look, name) => isMe(name, look);
  const API = window.TOPS_CASTART = { has, url, shadow, draw, keyFor, wear, now, keys: () => Object.keys(D.keys), data: D,
    me: kind => { const s = sv() || {}; const u = now(meKey(), kind || 'bust', s.look, true); return u || ''; },
    img: (name, kind, cls) => { const s = sv() || {}, m = isMe(name), k = keyFor(name, m ? s.look : null), u = now(k, kind || 'bust', m ? s.look : null, m); return u ? `<img class="${cls || ''}" src="${u}" alt="">` : ''; } };

  /* ---------- the game's portrait calls ---------- */
  function hook() {
    let G; try { G = V; } catch (e) { return false; } if (!G || !G.portrait || !G.heroShot) return false; if (G.portrait.__cast) return true;
    const p0 = G.portrait, h0 = G.heroShot;
    const art = (kind, look, name) => { if (!window.TOPS_TRIPO || (look && look.s3 && look.s3.base && !name)) return null; const k = keyFor(name, look); if (!has(k, kind)) return null; const m = mineArgs(look, name);
      /* the booked opponent's 3D file still starts loading here, as the live portrait did, so the match opens with the right figure */
      if (!m) try { const L = window.TOPS_S3 && TOPS_S3.view && TOPS_S3.view().live; if (L && L.opp && L.opp.name === name) TOPS_FBCTX.loadLim(k); } catch (e) {}
      return now(k, kind, m ? look : null, m); };
    const p1 = function (look, name) { let u = null; try { u = art('face', look, name); } catch (e) {} return u == null ? p0.apply(this, arguments) : u; };
    const h1 = function (look, name, tier, flight) { let u = null; try { u = art(flight && typeof flight === 'object' && flight.stand ? 'hero' : 'bust', look, name); } catch (e) {} return u == null ? h0.apply(this, arguments) : u; };
    p1.__cast = h1.__cast = 1; p1.live = p0; h1.live = h0; G.portrait = p1; G.heroShot = h1; try { document.dispatchEvent(new Event('tops-avatars')); } catch (e) {} return true; }
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 400) clearInterval(iv); }, 50); }
  window.addEventListener('tops-sponsor-change', ping);

  /* ---------- pictures of the player that a screen writes into its own markup: <img data-cast="win|bust|hero|face"> is filled with the player who is playing, in the shirt he has on ---------- */
  const fill = im => { const s = sv(), k = meKey(), kind = im.dataset.cast; if (im.getAttribute('src') || !s || !has(k, kind)) return; draw(k, kind, s.look).then(u => { if (u) im.src = u; }, () => {}); };
  API.fill = fill;
  try { new MutationObserver(L => { for (const r of L) for (const n of r.addedNodes) if (n.nodeType === 1) { if (n.matches('img[data-cast]')) fill(n); else if (n.firstElementChild) n.querySelectorAll('img[data-cast]').forEach(fill); } }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
