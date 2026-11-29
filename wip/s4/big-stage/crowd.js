/* TOPS S4 Big Stage: crowd composer (reference implementation, Experience).
 * Draws one crowd shot for the camera pane from Director's atlases (doc 93,
 * s4/stage/art/crowd_*.webp + crowd_art.json). Pure 2D canvas so Engine can
 * port it to instanced quads 1:1: every sprite it places is returned in
 * `placed[]` with atlas px, x, y, h, layer, tint and blur.
 *
 *   TOPS_CROWD.compose(ctx, {w, h, level, moment, seed, art, img})
 *     level : 'pub'|'club'|'regional'|'tasman'|'tour'|'palace'
 *     moment: 'routine' | 'big' | 'yourleg' | 'yourmiss'
 *     art   : crowd_art.json   img: {atlasId: HTMLImageElement}
 *
 * Rules (Director doc 93 "Draw rules", all enforced here):
 *  1 one atlas per row, 1-2 atlases per level
 *  2 never the same sprite within 3 neighbours in a row; size and baseline jitter +/-6%
 *  3 routine: 75% calm poses; big moments: loud poses, ease back over ~2 s (Engine side)
 *  4 back rows scale .52, tint toward venue ambient, slight blur; Palace adds distant bands
 *  5 Trans-Tasman: NZ left half, AUS right half, never mixed; AUS boos your misses
 *  6 crowd only ever in the camera pane (caller decides when this shot is cut to)
 */
(function (root) {
  const CALM = { sit: 1, clap: 1, flag: 1, sign: 1, sway: 1, boo: 1 };
  const LOUD = { cheer: 1, card: 1, wild: 1, sign: 1, flag: 1 };
  // rows back -> front. n = figures, h = px height at front scale, b = baseline (fraction of pane), layer
  // spots: hand-placed figures [x, baseline, height] in pane fractions/px (the pub's regulars sit at tables)
  // gap: chance a seat is empty, so small rooms read as small
  const LEVELS = {
    pub:      { amb: '#3a2414', top: '#6b4524', spots: [[.12, 1.02, 128], [.33, .86, 92], [.58, .66, 62], [.7, .9, 100], [.9, 1.04, 134]] },
    club:     { amb: '#3c2a14', top: '#6e5228', rows: [{ n: 9, h: 84, b: .62, L: 'mid', a: 1, gap: .25 }, { n: 7, h: 122, b: 1.04, L: 'front', gap: .2 }] },
    regional: { amb: '#16233d', top: '#3c5378', rows: [{ n: 15, h: 56, b: .52, L: 'back', a: 1, gap: .1 }, { n: 13, h: 74, b: .72, L: 'mid' }, { n: 10, h: 102, b: 1.04, L: 'front' }] },
    tasman:   { amb: '#15201a', top: '#2e3f2c', split: 1, rows: [{ n: 17, h: 56, b: .52, L: 'back' }, { n: 14, h: 74, b: .72, L: 'mid' }, { n: 11, h: 102, b: 1.04, L: 'front' }] },
    tour:     { amb: '#0d1a44', top: '#22397a', led: 1, rows: [{ n: 18, h: 50, b: .56, L: 'back', a: 1 }, { n: 16, h: 64, b: .7, L: 'back' }, { n: 13, h: 84, b: .86, L: 'mid' }, { n: 10, h: 110, b: 1.05, L: 'front' }] },
    palace:   { amb: '#3e140c', top: '#8a3a1c', far: 1, rows: [{ n: 20, h: 44, b: .58, L: 'back', a: 1 }, { n: 17, h: 58, b: .71, L: 'back' }, { n: 14, h: 78, b: .86, L: 'mid' }, { n: 10, h: 108, b: 1.05, L: 'front' }] }
  };
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function pools(art, level) {
    const lv = art.levels.find(l => l.id === level), ats = lv.atlases;
    const by = id => Object.entries(art.sprites).filter(([, s]) => s.atlas === id).map(([k, s]) => ({ k, ...s }));
    return { main: by(ats[0]), alt: ats[1] ? by(ats[1]) : by(ats[0]) };
  }
  function want(moment, team, r) { // returns 'loud'|'calm'|'boo'
    if (moment === 'routine') return r() < .75 ? 'calm' : 'loud';
    if (moment === 'yourmiss') return team === 'aus' ? (r() < .6 ? 'boo' : 'loud') : 'calm';
    if (moment === 'yourleg') return team === 'aus' ? (r() < .5 ? 'boo' : 'calm') : (r() < .85 ? 'loud' : 'calm');
    return r() < .82 ? 'loud' : 'calm'; // big
  }
  function pick(pool, mood, recent, r, team, allowWide) {
    let c = pool.filter(s => (team ? s.team === team : true) && (allowWide || s.width_people === 1));
    const m = c.filter(s => mood === 'boo' ? s.pose === 'boo' : mood === 'loud' ? LOUD[s.pose] && s.pose !== 'boo' : CALM[s.pose] && s.pose !== 'boo');
    if (m.length) c = m;
    const fresh = c.filter(s => !recent.includes(s.k));
    const list = fresh.length ? fresh : c;
    return list[Math.floor(r() * list.length)];
  }
  const tintCache = new Map();
  function tinted(img, s, amb, t, blur) {
    const key = s.k + amb + t + blur; if (tintCache.has(key)) return tintCache.get(key);
    const [x, y, w, h] = s.px, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(img, x, y, w, h, 0, 0, w, h);
    if (t < 1) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1 - t; g.fillStyle = amb; g.fillRect(0, 0, w, h); }
    let out = c;
    if (blur) { const d = document.createElement('canvas'); d.width = w; d.height = h; const q = d.getContext('2d'); q.filter = `blur(${blur * 2}px)`; q.drawImage(c, 0, 0); out = d; }
    tintCache.set(key, out); return out;
  }
  function compose(ctx, o) {
    const { w, h, level, moment = 'routine', seed = 7, art, img, bg } = o, cfg = LEVELS[level], r = rng(seed), P = pools(art, level);
    const placed = [];
    // venue backdrop: ambient + a soft top light
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cfg.top); g.addColorStop(.7, cfg.amb); g.addColorStop(1, cfg.amb);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (bg) bg(ctx); // optional venue plate behind the rows (pub, palace)
    if (level === 'club') { // timber panelling + an honours board
      for (let x = 0; x < w; x += 26) { ctx.fillStyle = x / 26 % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,220,170,.04)'; ctx.fillRect(x, 0, 26, h * .6); }
      ctx.fillStyle = '#2b1a0c'; ctx.fillRect(w * .36, h * .06, w * .28, h * .26); ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 2; ctx.strokeRect(w * .36, h * .06, w * .28, h * .26);
      ctx.fillStyle = 'rgba(232,200,140,.75)'; for (let i = 0; i < 6; i++) ctx.fillRect(w * .39, h * (.12 + i * .032), w * (.16 + (i * 7 % 5) * .01), 2);
      ctx.font = `400 ${Math.round(h * .045)}px 'Bebas Neue',Impact,sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#e8c88c'; ctx.fillText('CLUB CHAMPIONS', w * .5, h * .1); }
    if (level === 'regional' || level === 'tasman') { // lighting truss + cans
      ctx.fillStyle = 'rgba(10,12,18,.8)'; ctx.fillRect(0, h * .05, w, 5); for (let x = 20; x < w; x += 52) { ctx.fillStyle = '#1a1d24'; ctx.fillRect(x, h * .05 + 5, 10, 9);
        const b = ctx.createLinearGradient(x + 5, h * .08, x + 5, h * .5); b.addColorStop(0, 'rgba(255,240,210,.22)'); b.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(x + 2, h * .08); ctx.lineTo(x + 8, h * .08); ctx.lineTo(x + 30, h * .5); ctx.lineTo(x - 20, h * .5); ctx.fill(); } }
    if (cfg.split) { const s = ctx.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(.42, 'rgba(0,0,0,.25)'); s.addColorStop(.58, 'rgba(40,120,55,.25)'); s.addColorStop(1, 'rgba(40,120,55,.4)'); ctx.fillStyle = s; ctx.fillRect(0, 0, w, h); }
    if (cfg.led) { ctx.fillStyle = '#0a1f7a'; ctx.fillRect(w * .1, h * .17, w * .8, h * .14); ctx.strokeStyle = '#4a7bff'; ctx.lineWidth = 1.5; ctx.strokeRect(w * .1, h * .17, w * .8, h * .14);
      ctx.fillStyle = '#e8eeff'; ctx.font = `400 ${Math.round(h * .11)}px 'Bebas Neue',Impact,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(moment === 'routine' ? 'TOPS TOUR' : '180', w / 2, h * .245); }
    if (cfg.far) { // two distant bands of thousands: tiny, 68% toward ambient
      [[.3, 16], [.36, 19], [.43, 24]].forEach(([b, hh]) => { const s0 = []; for (let x = -10; x < w + 10; x += hh * .62) { const s = pick(P.alt, want(moment, null, r), s0, r, null, false); s0.push(s.k); if (s0.length > 3) s0.shift();
        const im = tinted(img[s.atlas], s, cfg.amb, .32, .8), sh = hh * (1 + (r() - .5) * .12), sw = sh * s.px[2] / s.px[3]; ctx.drawImage(im, x, b * h + hh * .6 - sh, sw, sh); } });
    }
    if (cfg.spots) cfg.spots.forEach(([fx, fb, fh], i) => { const s = pick(P.main, want(moment, null, r), placed.map(p => p.k).slice(-3), r, null, false);
      const sh = fh * (1 + (r() - .5) * .12), sw = sh * s.px[2] / s.px[3]; placed.push({ k: s.k, atlas: s.atlas, px: s.px, x: fx * w - sw / 2, y: fb * h - sh, w: sw, h: sh, layer: fh < 80 ? 'mid' : 'front', tint: fh < 80 ? .82 : 1, blur: 0, row: fh < 80 ? 0 : 1 }); });
    (cfg.rows || []).forEach((row, ri) => {
      const L = art.layers[row.L], recent = [], n = row.n;
      const sx = w / n; let x = -sx * .35 + (ri % 2 ? sx * .5 : 0);
      const pool = row.a ? P.alt : P.main;
      const slots = []; for (let i = 0; i < n + 1; i++) slots.push(x + i * sx);
      const order = slots.map((v, i) => i).sort(() => r() - .5);
      order.forEach(i => {
        if (row.gap && r() < row.gap) return;
        const cx = slots[i], team = cfg.split ? (cx + sx / 2 < w / 2 ? 'nz' : 'aus') : null;
        const wide = level === 'palace' && row.L !== 'back' && moment === 'routine' && r() < .25;
        const s = pick(pool.some(p => p.team) && !team ? P.main : pool, want(moment, team, r), recent, r, team, wide);
        recent.push(s.k); if (recent.length > 3) recent.shift();
        const j = 1 + (r() - .5) * .12, sh = row.h * j, sw = sh * s.px[2] / s.px[3];
        const by = row.b * h + (r() - .5) * .12 * row.h * .5;
        const tint = L.tint, blur = L.blur || 0;
        let dx = cx - sw / 2 + sx / 2; if (team === 'nz') dx = Math.min(dx, w / 2 - sw * .55); if (team === 'aus') dx = Math.max(dx, w / 2 - sw * .45);
        placed.push({ k: s.k, atlas: s.atlas, px: s.px, x: dx, y: by - sh, w: sw, h: sh, layer: row.L, tint, blur, row: ri });
      });
    });
    // draw back to front, within a row by baseline
    placed.sort((a, b) => a.row - b.row || (a.y + a.h) - (b.y + b.h));
    for (const p of placed) ctx.drawImage(tinted(img[p.atlas], { k: p.k, px: p.px }, cfg.amb, p.tint, p.blur), p.x, p.y, p.w, p.h);
    // floor shadow so the waist cut reads as "behind a barrier"
    const f = ctx.createLinearGradient(0, h * .82, 0, h); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = f; ctx.fillRect(0, h * .82, w, h * .18);
    return placed;
  }
  root.TOPS_CROWD = { compose, LEVELS };
})(window);
