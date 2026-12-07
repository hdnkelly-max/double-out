/* TOPS Season 4 · HOME FIT-OUT RENDERING (Engine, 5 Dec; Hayden: 'a large amount of upgrades and customisation' for the dart and trophy room).
   Draws the tint ('t') and glow ('g') items of Career's catalogue 2 (tc/homecat2.js) over the NEW homes' plates (?homenew=1). They need no
   art from Director: a tint recolours the plate's own wall / floor / rug / cabinet back, a glow is a light wash over the trophy display.
   Sprite ('s') and unit ('u') items wait for Director's art; their slots simply show the room's own look until it lands.
   Cosmetic only: nothing here is read by the throw, the timing window, opponents, cards or any chance.
   Everything is plate space: percentages of the 1280x853 plate, like the trophy slots and the card frames, so it sits right at 390 and 1280.
   Data (the rectangles) comes from s3/town/art/home/home_new.json by tools/town/home_fx.py. */
(function (root) {
  'use strict';
  /*FX-DATA*/ const FX = {"penthouse":{"fj":0.703,"rug":[0.154,0.758,0.715,0.897],"win":[0.875,0.0,1.0,0.75],"door":[0.0645,0.3027,0.2057,0.7041],"board":[0.35,0.34,0.473,0.523],"cards":[0.4935,0.3369,0.6159,0.499],"phone":[0.225,0.4,0.26,0.45],"oche":[0.388,0.908,0.492,0.914],"cab":[0.655,0.2147,0.8624,0.708]},"shed":{"fj":0.707,"rug":[0.17,0.805,0.86,0.949],"win":[0.0,0.2,0.045,0.42],"door":[0.0605,0.2588,0.1621,0.7227],"board":[0.349,0.176,0.487,0.396],"cards":[0.5189,0.1367,0.6764,0.3184],"phone":[0.254,0.463,0.293,0.502],"oche":[0.27,0.955,0.59,0.961],"cab":[0.7023,0.2396,0.9427,0.7124]},"lodge":{"fj":0.697,"rug":[0.12,0.742,0.682,0.898],"win":[0.9,0.1,1.0,0.75],"door":[0.0547,0.3428,0.1634,0.6953],"board":[0.357,0.295,0.49,0.5],"cards":[0.5091,0.3037,0.6289,0.4814],"phone":[0.185,0.445,0.23,0.475],"oche":[0.342,0.909,0.474,0.914],"cab":[0.6575,0.2306,0.8626,0.69]}}; /*END-FX-DATA*/
  const P = v => (v * 100).toFixed(2), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HI = () => root.TOPS_HOMEITEMS || null;
  const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
  /* the glow recipes: kind = what shape the light takes over the display (rows: a wash under each shelf's top edge; under: a thin band under
     each shelf; slots: a pool round each trophy; wash: the whole display; edge: a lit border; fire: a low flicker) */
  const GL = {
    tl_clip: { k: 'rows', c: [255, 218, 160], a: .20, w: .22 }, tl_strip: { k: 'rows', c: [255, 206, 130], a: .30 }, tl_spot: { k: 'slots', c: [255, 238, 205], a: .22, r: .05 },
    tl_rail: { k: 'rows', c: [255, 236, 200], a: .26, w: .12, first: 1 }, tl_cool: { k: 'under', c: [190, 226, 255], a: .42 }, tl_amber: { k: 'wash', c: [255, 168, 66], a: .26 },
    tl_fire: { k: 'fire', c: [255, 116, 40], a: .36 }, tl_neon: { k: 'edge', c: [70, 150, 255], a: .8 }, tl_halo: { k: 'slots', c: [255, 224, 150], a: .24, r: .07 },
    tl_gold: { k: 'wash', c: [255, 208, 110], a: .24, rows: 1 }, tl_pulse: { k: 'wash', c: [120, 90, 255], a: .30, pulse: 1 },
    tm_spot: { k: 'slots', c: [255, 218, 160], a: .26, r: .085, cls: 'major' }, ce_cove: { k: 'ceil', c: [255, 190, 120], a: .34 } };
  /* an SVG path for a rect with holes (evenodd): the tints cover a region of the plate but leave the board, the cards, the door ... as the artist drew them */
  const rp = (r, o) => { const [x0, y0, x1, y1] = r.map(v => +(v * 100).toFixed(3)); return `M${x0} ${y0}H${x1}V${y1}H${x0}Z`; };
  const grow = (r, g) => [r[0] - g, r[1] - g, r[2] + g, r[3] + g];
  /* a round hole (the dartboard): an ellipse inside the box, so the wall tint hugs the board and leaves no square patch of the old wall */
  const ep = r => { const cx = +((r[0] + r[2]) * 50).toFixed(3), cy = +((r[1] + r[3]) * 50).toFixed(3), rx = +((r[2] - r[0]) * 50).toFixed(3), ry = +((r[3] - r[1]) * 50).toFixed(3); return `M${(cx - rx).toFixed(3)} ${cy}a${rx} ${ry} 0 1 0 ${(rx * 2).toFixed(3)} 0a${rx} ${ry} 0 1 0 ${(-rx * 2).toFixed(3)} 0Z`; };

  /* PENTHOUSE FLOOR MATERIALS (Customise 2.0): the floor preview is a real floor, not a tinted band. Each material is a small procedural tile (seeded, so it never changes between runs)
     laid on the true floor plane: rows from the wall line (fj) to the front edge are projected with the plate's own vanishing point (VH = the horizon, VX = the vanishing column, both
     measured from Director's floor quad in s4/home/penthouse_items_anchors.json), so planks and tiles shrink toward the board; far rows melt to the average colour instead of shimmering. */
  const VH = .442, VX = .4531;
  const FLT = { fl_concrete: { c: [124, 128, 132], k: 'conc', s: 1.8 }, fl_oakp: { c: [214, 184, 146], k: 'parq', s: 2.6 }, fl_herring: { c: [128, 86, 54], k: 'herr', s: 2.4 }, fl_marble: { c: [236, 232, 224], k: 'marb', s: 1.4 }, fl_black: { c: [38, 38, 44], k: 'resin', s: 1.8 } };
  const _fc = {};
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tileOf(m) { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = rng(m.k.length * 977 + m.c[0]), [r, gr, b] = m.c, sh = v => `rgb(${Math.max(0, Math.min(255, r * v)) | 0},${Math.max(0, Math.min(255, gr * v)) | 0},${Math.max(0, Math.min(255, b * v)) | 0})`;
    g.fillStyle = sh(1); g.fillRect(0, 0, N, N);
    const plank = (x, y, w, h, grain) => { const v = .9 + R() * .2; g.fillStyle = sh(v); g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.34)'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
      if (grain) { g.strokeStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 4; i++) { const o = R(); g.beginPath(); if (grain === 1) { g.moveTo(x + 2, y + o * h); g.lineTo(x + w - 2, y + o * h + (R() - .5) * 2); } else { g.moveTo(x + o * w, y + 2); g.lineTo(x + o * w + (R() - .5) * 2, y + h - 2); } g.stroke(); } } };
    if (m.k === 'parq') { for (let bi = 0; bi < 2; bi++) for (let bj = 0; bj < 2; bj++) { const hz = (bi + bj) & 1, x0 = bi * 64, y0 = bj * 64; for (let k = 0; k < 3; k++) { const t = k * 64 / 3, l = 64 / 3 + 1; if (hz) plank(x0, y0 + t, 64, l, 1); else plank(x0 + t, y0, l, 64, 2); } } }
    else if (m.k === 'herr') { const w = 16; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const d = (((i - j) % 4) + 4) % 4; if (d === 0) plank(i * w, j * w, w * 2, w, 1); else if (d === 2) plank(i * w, (j - 1) * w, w, w * 2, 2); } for (let i = 0; i < 8; i++) { const d = (((i - 0) % 4) + 4) % 4; if (d === 2) plank(i * w, 7 * w, w, w * 2, 2); } }
    else if (m.k === 'marb') { g.fillStyle = sh(1); g.fillRect(0, 0, N, N); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '120,116,110'},${(R() * .05).toFixed(3)})`; g.fillRect(R() * N, R() * N, 8 + R() * 40, 8 + R() * 40); }
      for (let v = 0; v < 5; v++) { g.strokeStyle = `rgba(88,84,80,${(.18 + R() * .25).toFixed(2)})`; g.lineWidth = .6 + R() * 1.3; g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - .35) * 34; y += (R() - .5) * 34; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(70,66,62,.55)'; g.lineWidth = 1.4; g.strokeRect(.5, .5, N - 1, N - 1); }
    else if (m.k === 'resin') { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${(R() * .035).toFixed(3)})`; g.fillRect(R() * N, R() * N, 2 + R() * 14, 1 + R() * 3); } g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.strokeRect(.5, .5, N - 1, N - 1); }
    else { for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? `rgba(255,255,255,${(R() * .09).toFixed(3)})` : `rgba(0,0,0,${(R() * .11).toFixed(3)})`; g.fillRect(R() * N, R() * N, 1 + R() * 2.2, 1 + R() * 2.2); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${(R() * .035).toFixed(3)})`; g.beginPath(); g.arc(R() * N, R() * N, 8 + R() * 22, 0, 6.3); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.30)'; g.lineWidth = 1.2; g.strokeRect(.5, .5, N - 1, N - 1); }
    return g.getImageData(0, 0, N, N).data; }
  /* the floor plane as a picture: columns 0-1 across the plate, rows fj-1 down; also exported so the oche test can read the same model */
  function floorSrc(f, id) { const m = FLT[id]; if (!m) return ''; const key = id + '|' + f.fj; if (_fc[key]) return _fc[key];
    let T; try { T = tileOf(m); } catch (e) { return ''; }
    const W = 960, rows = Math.max(40, Math.round(W * 853 / 1280 * (1 - f.fj))), cv = document.createElement('canvas'); cv.width = W; cv.height = rows; const g = cv.getContext('2d'), im = g.createImageData(W, rows), D = im.data, N = 128;
    for (let j = 0; j < rows; j++) { const y = f.fj + (1 - f.fj) * (j + .5) / rows, dep = y - VH, dz = (1 - f.fj) / rows / (dep * dep), Z = 1 / dep;
      for (let i = 0; i < W; i++) { const x = (i + .5) / W, X = (x - VX) / dep, dx = 1 / W / dep, fp = Math.max(dx, dz) * m.s * N, q = Math.min(1, Math.max(0, (fp - 2.5) / 7)); let rr = 0, gg = 0, bb = 0;
        for (let t = -1; t <= 1; t++) { const ZZ = Z + t * dz * .34, u = (X * m.s % 1 + 1) % 1 * N, v = (ZZ * m.s % 1 + 1) % 1 * N, x0 = u | 0, y0 = v | 0, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N, a = u - x0, b = v - y0, w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b] , P4 = [x0 + y0 * N, x1 + y0 * N, x0 + y1 * N, x1 + y1 * N];
          for (let k = 0; k < 4; k++) { const o = P4[k] * 4; rr += T[o] * w[k] / 3; gg += T[o + 1] * w[k] / 3; bb += T[o + 2] * w[k] / 3; } }
        const mc = m.c; rr = rr + (mc[0] - rr) * q; gg = gg + (mc[1] - gg) * q; bb = bb + (mc[2] - bb) * q;
        /* light: a warm pool under the ceiling rings, falling off to the corners; a soft sheen toward the wall */
        const lx = (x - .48) / .6, ly = (y - .82) / .25, pool = Math.exp(-(lx * lx + ly * ly)), sheen = Math.max(0, 1 - Math.abs(y - (f.fj + .04)) / .045) * .12, edge = 1 - Math.pow(Math.abs(x - .5) * 1.5, 2.4) * .3;
        const L = .82 + .34 * pool + sheen, o = (j * W + i) * 4; D[o] = Math.min(255, rr * L * edge * 1.03 + 5 * pool); D[o + 1] = Math.min(255, gg * L * edge * 1.0 + 2 * pool); D[o + 2] = Math.min(255, bb * L * edge * .94); D[o + 3] = 255; } }
    g.putImageData(im, 0, 0); let src = ''; try { src = cv.toDataURL('image/jpeg', .86); } catch (e) {} return (_fc[key] = src); }
  function tint(f, x, rect, holes, blend, op) { const c = x.rgb || [120, 116, 108], dark = lum(c) < 70, bl = blend || (dark ? 'multiply' : 'color'), o = op != null ? op : dark ? .5 : .55;
    return `<svg class="s4fx s4fx-t" data-fx="${esc(x.id)}" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style="mix-blend-mode:${bl};opacity:${o}"><path fill-rule="evenodd" fill="rgb(${c.map(Math.round).join(',')})" d="${rp(rect) + (holes || []).map(h => h.e ? ep(h.e) : rp(h)).join('')}"/></svg>`; }
  function glow(f, x, T) { const g = GL[x.id]; if (!g) return ''; const c = g.c.join(','), I = T && T.boxes && T.boxes.inner, R = (T && T.boxes && T.boxes.rows) || [], S = (T && T.slots) || [];
    const B = (l, t, w, h, bg, ex) => `<i class="s4fx s4fx-g${g.pulse ? ' pulse' : ''}${ex ? ' ' + ex : ''}" data-fx="${esc(x.id)}" aria-hidden="true" style="left:${P(l)}%;top:${P(t)}%;width:${P(w)}%;height:${P(h)}%;background:${bg}"></i>`;
    const rgba = a => `rgba(${c},${Math.min(.8, a * 1.5).toFixed(3)})`; let h = '';
    if (g.k === 'wash' && T) { const z = T.boxes.inner; h += B(z[0] - .01, z[1] - .01, z[2] - z[0] + .02, z[3] - z[1] + .02, `radial-gradient(ellipse at 50% 45%,${rgba(g.a)},${rgba(g.a * .35)} 70%,transparent 100%)`);
      if (g.rows) R.forEach(r => { h += B(I[0], r.top, I[2] - I[0], (r.base - r.top) * .5, `linear-gradient(${rgba(g.a * 1.1)},transparent)`); }); }
    else if (g.k === 'rows' && I) { R.forEach((r, i) => { if (g.first && i) return; const wd = I[2] - I[0], hh = (r.base - r.top) * .62;
      if (g.w) { const n = g.first ? 4 : 3; for (let j = 0; j < n; j++) { const cx = I[0] + wd * (j + .5) / n; h += B(cx - wd * g.w / 2, r.top - .004, wd * g.w, hh, `radial-gradient(ellipse at 50% 0%,${rgba(g.a * 1.5)},transparent 72%)`); } }
      else h += B(I[0], r.top - .002, wd, hh, `linear-gradient(${rgba(g.a * 1.25)},${rgba(g.a * .35)} 55%,transparent)`); }); }
    else if (g.k === 'under' && I) { R.forEach(r => { h += B(I[0], r.base - .012, I[2] - I[0], .03, `linear-gradient(transparent,${rgba(g.a)} 45%,transparent)`); h += B(I[0], r.top, I[2] - I[0], r.base - r.top, `linear-gradient(transparent 60%,${rgba(g.a * .28)})`); }); }
    else if (g.k === 'slots') { const ss = S.filter(s => !g.cls || s.cls === g.cls); (ss.length ? ss : S).forEach(s => { const r = g.r; h += B(s.x - r, s.base - s.h * .5 - r * 1.15, r * 2, r * 2.3, `radial-gradient(ellipse at 50% 50%,${rgba(g.a)},${rgba(g.a * .3)} 55%,transparent 75%)`); }); }
    else if (g.k === 'edge' && I) h += `<i class="s4fx s4fx-g edge" data-fx="${esc(x.id)}" aria-hidden="true" style="left:${P(I[0] - .004)}%;top:${P(I[1] - .004)}%;width:${P(I[2] - I[0] + .008)}%;height:${P(I[3] - I[1] + .008)}%;box-shadow:inset 0 0 14px 2px ${rgba(g.a)},0 0 18px 2px ${rgba(g.a * .45)};border:1px solid ${rgba(.9)}"></i>`;
    else if (g.k === 'fire' && I) h += B(I[0], I[1] + (I[3] - I[1]) * .45, I[2] - I[0], (I[3] - I[1]) * .6, `radial-gradient(ellipse at 50% 100%,${rgba(g.a)},${rgba(g.a * .4)} 55%,transparent 80%)`, 'fire');
    else if (g.k === 'ceil') h += B(0, 0, 1, .16, `linear-gradient(${rgba(g.a)},transparent)`);
    return h; }
  /* what is on, and the HTML for it: called by the hub (tc/s4house.js) for a new home, drawn right over the bare plate and under the figure, the
     trophies, the cards and the markers (so a light never covers what it lights) */
  function layers(id, T, prev) { const H = HI(), f = FX[id]; if (!H || !f || !H.homecat) return ''; let c; try { c = root.career(); } catch (e) { return ''; }
    const RAW = T && T.boxes && T.boxes.inner ? T.boxes.inner.slice() : null;   /* the measured cabinet interior: the backdrop panel stays inside it (Hayden, v5.87: the backdrop washed the wall) */
    if (T && T.boxes && T.boxes.inner) { const I = T.boxes.inner; T = Object.assign({}, T, { boxes: Object.assign({}, T.boxes, { inner: [I[0] - .004, I[1], Math.min(1, I[2] + .02), I[3]] }) }); }   /* the measured inner box stops short of the right post: a thin untinted gap (Hayden's phone) */
    let on = []; try { on = H.homecat().filter(x => x.area === 'room' && (x.render === 't' || x.render === 'g') && (x.homes || []).includes(id) && (prev && prev.set && prev.set[x.slot] ? prev.set[x.slot] : prev && prev.slot === x.slot ? prev.id : H.on(c, x.slot)) === x.id); } catch (e) { return ''; }
    if (!on.length) return ''; let out = '';
    const hole = r => grow(r, .004);
    const _cz = root.TOPS_CZ2 && root.TOPS_CZ2.on(id);   /* Customise 2.0: the rug and oche are sprites on the empty plate, never a tint over a baked one; a tint-only item (no sprite yet) draws as a clean tint inside the true rug / throw-line quad */
    let _cov = []; if (_cz) { try { _cov = root.TOPS_CZ2.resolve(prev).map(k => root.TOPS_CZ2.SPRITES[k].occ).reduce((a, b) => a.concat(b), []); } catch (e) {} }
    const czQuad = (x, q, op, edge) => { const pts = q.map(p => (p[0] * 100).toFixed(3) + ' ' + (p[1] * 100).toFixed(3)).join(' L'), c = (x.rgb || [120, 116, 108]).map(Math.round).join(',');
      return `<svg class="s4fx s4fx-t s4fx-q" data-fx="${esc(x.id)}" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style="opacity:${op};filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))"><defs><pattern id="pw${esc(x.id)}" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H1.4" stroke="rgba(255,255,255,.16)" stroke-width=".35"/></pattern></defs><path d="M${pts}Z" fill="rgb(${c})"${edge ? ' stroke="rgba(255,255,255,.16)" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"' : ''}/>${edge ? `<path d="M${pts}Z" fill="url(#pw${esc(x.id)})"/>` : ''}</svg>`; };
    const _pk = _cz && root.TOPS_CZ2.pack && root.TOPS_CZ2.pack(prev);   /* a whole-room pack owns the wall and the floor: its plate replaces them, so no wall or floor tint over it */
    on.forEach(x => { if (x.render === 'g') return; const s = x.slot; if (_pk && (s === 'wall' || s === 'floor')) return;
      if (_cz && (s === 'rug' || s === 'oche')) {
        if (_cov.indexOf(s) >= 0 || root.TOPS_CZ2.has(id, x)) return;   /* a sprite already draws this slot */
        const D = root.TOPS_CZ2.SPRITES;
        if (s === 'rug') { const q = D.rug_pub_runner.q; out += czQuad(x, [q.fl, q.fr, q.nr, q.nl], .98, true); }
        else { const q = D.line_painted_throw.q, t = .0085; out += czQuad(x, [q.fl, q.fr, [q.fr[0], q.fr[1] + t], [q.fl[0], q.fl[1] + t]], .92, false); }
        return; }
      if (s === 'wall') out += tint(f, x, [0, 0, 1, f.fj + .004], [hole(f.cab), { e: hole(f.board) }, hole(f.cards), hole(f.win), hole(f.door), hole(f.phone)], 'soft-light', .65);
      else if (s === 'floor') { const fs = _cz ? floorSrc(f, x.id) : ''; out += fs ? `<img class="s4fx s4fx-t s4fx-fl" data-fx="${esc(x.id)}" alt="" aria-hidden="true" src="${fs}" style="left:0;top:${P(f.fj - .002)}%;width:100%;height:${P(1 - f.fj + .002)}%;opacity:.97;-webkit-mask-image:linear-gradient(transparent 0,#000 6%);mask-image:linear-gradient(transparent 0,#000 6%)">` : tint(f, x, [0, f.fj, 1, 1], [grow(f.rug, .006)], 'soft-light', .65); }
      else if (s === 'rug') out += tint(f, x, [f.rug[0] + .012, f.rug[1] + .01, f.rug[2] - .012, f.rug[3] - .01], [], 'color', .62);
      else if (s === 'tro_back' && T && T.boxes && RAW && !(root.TOPS_CAB && root.TOPS_CAB.on(id))) { const rows = T.boxes.rows && T.boxes.rows.length ? T.boxes.rows : [{ top: RAW[1], base: RAW[3] }], dk = lum(x.rgb || [120, 116, 108]) < 70;   /* a backing panel in each bay, behind the glass: never the wall, the posts or the window */
        rows.forEach(r => { out += tint(f, x, [RAW[0] + .006, r.top + .004, RAW[2] - .004, r.base], [], dk ? 'multiply' : 'soft-light', .72); }); }
      else if (s === 'tro_plate' && T && T.slots) out += T.slots.map(sl => tint(f, x, [sl.x - sl.w * .42, sl.base + .001, sl.x + sl.w * .42, sl.base + .012], [], 'normal', .85)).join('');
      else if (s === 'oche') out += tint(f, x, [f.oche[0], f.oche[1] - .004, f.oche[2], f.oche[3] + .006], [], 'normal', .8); });
    on.forEach(x => { if (x.render === 'g') out += glow(f, x, T); });
    return out ? `<span class="s4fx-l" aria-hidden="true">${out}</span>` : ''; }
  /* the tint and glow items need no art, so they are switched on (the shop and the equip rule treat 'no art' as hidden) */
  function enable() { const H = HI(); if (!H || !H.setArt || !H.homecat) return 0; let ids = []; try { ids = H.homecat().filter(x => (x.render === 't' || x.render === 'g') && x.homes && x.homes.length).map(x => x.id); H.setArt(ids); } catch (e) { return 0; } return ids.length; }
  const css = `#rbApp .s4fx-l{position:absolute;inset:0;pointer-events:none;display:block;overflow:hidden;isolation:isolate}#rbApp .s4fx-l .s4fx{position:absolute;display:block;pointer-events:none}#rbApp .s4fx-l svg.s4fx{left:0;top:0;width:100%;height:100%}#rbApp .s4fx-l .s4fx-g{mix-blend-mode:screen}#rbApp .s4fx-l .s4fx-g.edge{background:none;mix-blend-mode:normal}
    #rbApp .s4fx-l .s4fx-g{mix-blend-mode:soft-light}#rbApp .s4fx-l .s4fx-g.fire{animation:s4fxFire 3.2s ease-in-out infinite alternate}#rbApp .s4fx-l .s4fx-g.pulse{animation:s4fxPulse 14s linear infinite}
    @keyframes s4fxFire{from{opacity:.82}to{opacity:1}}@keyframes s4fxPulse{0%,100%{filter:hue-rotate(0deg)}50%{filter:hue-rotate(150deg)}}
    @media (prefers-reduced-motion:reduce){#rbApp .s4fx-l .s4fx-g.fire,#rbApp .s4fx-l .s4fx-g.pulse{animation:none}}`;
  try { if (typeof document !== 'undefined' && !document.getElementById('s4fxCss')) { const s = document.createElement('style'); s.id = 's4fxCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  const API = { layers, enable, GL, FX };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_S4FX = API;
})(typeof window !== 'undefined' ? window : globalThis);
