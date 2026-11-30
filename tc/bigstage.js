/* TOPS S4 Big Stage (Experience builds, exp-s4-bigstage, behind ?s4=1). Design: wip/s4/big-stage/HANDOFF.md (ChatGPT 9.2).
   Launch scope (Producer 30 Nov 11:34): the crowd by level from Director's sprites (doc 93), the caller by level, the MC, and 2-3 camera
   cuts at the walk-on and at the match-winning dart. Replays wait.

   The rule above all: nothing changes on or near the board while anyone aims.
   - Every cut lives in the camera pane (the player's half, --lk-px/py/pw/ph) and only while nobody is aiming: during the walk-on, and
     after the match-winning dart. A throw (the pull) ends the walk-on cuts at once.
   - A tap on a cut skips it and is swallowed: it never reaches the pull pad. A throw arms only on a fresh touch.
   - Each shot is drawn ONCE into a canvas when it's cut to; the motion is a CSS transform (compositor only). No rAF loop, no timer
     while the match is in play.
   - Art loads per match for that level only (<= 2 crowd atlases + the MC or a plate, about 300 KB) and is decoded before its cut.
     After the walk-on and after the win cut everything is disposed: canvases zeroed, images dropped, the tint cache cleared.
   - Release gate: tests/s4-bigstage.js measures the game's frame time over throws with this on and off. */
(function () {
  const ON = (() => { try { return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!ON) return;
  // off switch for comparisons and support: ?bs=0 (remembered) or localStorage tops_bs = '0'
  try { const q = new URLSearchParams(location.search).get('bs'); if (q === '0' || q === '1') localStorage.setItem('tops_bs', q); if (localStorage.getItem('tops_bs') === '0') return; } catch (e) {}
  const ART = __BS_ART__, STA = __BS_STAGE__, BASE = 's4/stage/art/';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { if (window.TOPS_BS_TRACE) TOPS_BS_TRACE.push([Math.round(performance.now()), e, d]); if (window.TOPS_BS_DEBUG) console.log('bigstage ' + e + ' ' + JSON.stringify(d)); window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const HOME = 'Tūī Downs';   // the fictional home town (the local is Tūī Downs RSA)

  /* ---------- who's on: career level 0..6 -> crowd, caller, MC ---------- */
  const CROWD = ['pub', 'club', 'regional', 'regional', 'tasman', null, 'palace'];   // level 5 is the Pro Tour floor: no crowd (the quiet contrast)
  const CALLER = ['mate', 'club', 'pro', 'pro', 'pro', 'pro', 'formal'];
  const ROLE = { mate: 'Mate', club: 'Club ref', pro: 'Pro caller', formal: 'Referee' };
  const TRIM = [1, 2, 3, 3, 4, 5, 6];
  const live = () => { try { return typeof S !== 'undefined' && S && !S.online && !S.practice && !S.drill && ui.mode === 'career' && !(typeof S_money !== 'undefined' && S_money); } catch (e) { return false; } };
  const lvl = () => { try { return Math.max(0, Math.min(6, career().circuit.level | 0)); } catch (e) { return 1; } };
  const me = () => { try { return (S.p[0].disp || S.p[0].name || save.name || 'You'); } catch (e) { return save.name || 'You'; } };
  const them = () => { try { return (S.p[1].disp || S.p[1].name || ''); } catch (e) { return ''; } };
  const first = n => String(n || '').split(' ')[0];
  const fmt = () => { try { const t = (document.querySelector('.s4m-ev span') || {}).textContent || ''; const m = t.match(/first to [^·]+/i); return m ? m[0].trim() : 'first to ' + Math.ceil(S.bestOf / 2) + ' legs'; } catch (e) { return ''; } };
  const isFinal = () => { try { return !!(S && S.s3 && S.s3.round === 'F'); } catch (e) { return false; } };

  /* ---------- art: load per match, decode before use, dispose after ---------- */
  const IMG = {};
  function need(L, kind) {
    const c = CROWD[L], lv = c && ART.levels.find(x => x.id === c), want = new Set(lv ? lv.atlases.map(a => 'crowd_' + a) : []);
    if (L === 0) want.add('walkon_pub'); if (L === 6) { want.add('walkway_palace'); if (kind === 'intro') want.add('stage_palace'); }
    if (L >= 2 && L !== 5 && (kind === 'intro' || (kind === 'win' && L === 6))) want.add('mc');
    return [...want];
  }
  function load(keys) {
    return Promise.all(keys.map(k => { if (IMG[k] && IMG[k].ok) return Promise.resolve(); const i = IMG[k] = new Image(); i.decoding = 'async';
      return new Promise(r => { i.onload = () => { (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => { i.ok = true; r(); }); }; i.onerror = () => r(); i.src = BASE + k + '.webp'; }); }));
  }
  function dispose(why) {
    Object.keys(IMG).forEach(k => { try { IMG[k].onload = IMG[k].onerror = null; IMG[k].src = ''; } catch (e) {} delete IMG[k]; });
    tint.forEach(c => { try { c.width = c.height = 0; } catch (e) {} }); tint.clear(); LOG('s4_bs_dispose', { why });
  }

  /* ---------- the crowd composer (wip/s4/big-stage/crowd.js, Director doc 93 draw rules) ---------- */
  const CALM = { sit: 1, clap: 1, flag: 1, sign: 1, sway: 1, boo: 1 }, LOUD = { cheer: 1, card: 1, wild: 1, sign: 1, flag: 1 };
  const LV = {
    pub: { amb: '#3a2414', top: '#6b4524', spots: [[.12, 1.02, 128], [.33, .86, 92], [.58, .66, 62], [.7, .9, 100], [.9, 1.04, 134]] },
    club: { amb: '#3c2a14', top: '#6e5228', rows: [{ n: 9, h: 84, b: .62, L: 'mid', a: 1, gap: .25 }, { n: 7, h: 122, b: 1.04, L: 'front', gap: .2 }] },
    regional: { amb: '#16233d', top: '#3c5378', rows: [{ n: 15, h: 56, b: .52, L: 'back', a: 1, gap: .1 }, { n: 13, h: 74, b: .72, L: 'mid' }, { n: 10, h: 102, b: 1.04, L: 'front' }] },
    tasman: { amb: '#15201a', top: '#2e3f2c', split: 1, rows: [{ n: 17, h: 56, b: .52, L: 'back' }, { n: 14, h: 74, b: .72, L: 'mid' }, { n: 11, h: 102, b: 1.04, L: 'front' }] },
    tour: { amb: '#0d1a44', top: '#22397a', rows: [{ n: 18, h: 50, b: .56, L: 'back', a: 1 }, { n: 16, h: 64, b: .7, L: 'back' }, { n: 13, h: 84, b: .86, L: 'mid' }, { n: 10, h: 110, b: 1.05, L: 'front' }] },
    palace: { amb: '#3e140c', top: '#8a3a1c', far: 1, rows: [{ n: 20, h: 44, b: .58, L: 'back', a: 1 }, { n: 17, h: 58, b: .71, L: 'back' }, { n: 14, h: 78, b: .86, L: 'mid' }, { n: 10, h: 108, b: 1.05, L: 'front' }] }
  };
  const rng = seed => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  function pools(level) { const lv = ART.levels.find(l => l.id === level), ats = lv.atlases; const by = id => Object.entries(ART.sprites).filter(([, s]) => s.atlas === id && IMG['crowd_' + id] && IMG['crowd_' + id].ok).map(([k, s]) => ({ k, ...s }));
    const main = by(ats[0]), alt = ats[1] ? by(ats[1]) : main; return { main, alt: alt.length ? alt : main }; }
  function want(m, team, r) { if (m === 'routine') return r() < .75 ? 'calm' : 'loud'; if (m === 'yourmiss') return team === 'aus' ? (r() < .6 ? 'boo' : 'loud') : 'calm';
    if (m === 'yourleg') return team === 'aus' ? (r() < .5 ? 'boo' : 'calm') : (r() < .85 ? 'loud' : 'calm'); return r() < .82 ? 'loud' : 'calm'; }
  function pick(pool, mood, recent, r, team, wide) {
    let c = pool.filter(s => (team ? s.team === team : true) && (wide || s.width_people === 1));
    const m = c.filter(s => mood === 'boo' ? s.pose === 'boo' : mood === 'loud' ? LOUD[s.pose] && s.pose !== 'boo' : CALM[s.pose] && s.pose !== 'boo'); if (m.length) c = m;
    const f = c.filter(s => !recent.includes(s.k)), l = f.length ? f : c; return l[Math.floor(r() * l.length)];
  }
  const tint = new Map();
  // a sprite in its layer's tint. Front figures (tint 1, no blur) draw straight from the atlas. Back rows are baked at half size, so they
  // soften when drawn (the 'slight blur' of doc 93 without a canvas filter, which costs ~10x on a phone). Pre-baked while the match loads.
  function tinted(s, amb, t, blur) {
    const img = IMG['crowd_' + s.atlas]; if (t >= 1 && !blur) return { c: img, px: s.px };
    const key = s.k + amb + t + (blur ? 'b' : ''); let c = tint.get(key);
    if (!c) { const [x, y, w, h] = s.px, k = blur ? .5 : 1; c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'low'; g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      if (t < 1) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1 - t; g.fillStyle = amb; g.fillRect(0, 0, c.width, c.height); }
      tint.set(key, c); }
    return { c, px: [0, 0, c.width, c.height] };
  }
  const put = (ctx, T, x, y, w, h) => ctx.drawImage(T.c, T.px[0], T.px[1], T.px[2], T.px[3], x, y, w, h);
  // bake every tint the level can ask for, a few sprites per idle slice, while the match is still loading (nobody can throw yet)
  function prebake(level) {
    const cfg = LV[level]; if (!cfg) return Promise.resolve(); const P = pools(level), jobs = [];
    const want = new Set((cfg.rows || []).map(r => { const L = ART.layers[r.L]; return (r.a ? 'a' : 'm') + '|' + L.tint + '|' + (L.blur ? 1 : 0); }));
    if (cfg.far) want.add('a|0.32|1'); if (cfg.spots) want.add('m|0.82|0');
    want.forEach(w => { const [pool, t, b] = w.split('|'); if (+t >= 1 && b === '0') return; (pool === 'a' ? P.alt : P.main).forEach(sp => jobs.push(() => tinted(sp, cfg.amb, +t, +b ? .6 : 0))); });
    return new Promise(res => { const step = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 6) jobs.shift()();
      if (!jobs.length) return res(); (window.requestIdleCallback ? requestIdleCallback(step, { timeout: 120 }) : setTimeout(step, 16)); }; step(); });
  }
  function plate(ctx, W, H, k, fx, fy, zoom) { const im = IMG[k]; if (!im || !im.ok) return null; const s = Math.max(W / im.width, H / im.height) * (zoom || 1), dw = im.width * s, dh = im.height * s;
    let dx = W / 2 - fx * dw, dy = H / 2 - fy * dh; dx = Math.min(0, Math.max(W - dw, dx)); dy = Math.min(0, Math.max(H - dh, dy)); ctx.drawImage(im, dx, dy, dw, dh); return { s, dx, dy, dw, dh }; }
  function compose(ctx, W, H, level, moment, seed) {
    const cfg = LV[level], r = rng(seed), P = pools(level); if (!P.main.length) return false; const placed = [];
    // the rooms were drawn for a 292 px pane; scale the rows to this one
    const k = H / 292;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cfg.top); g.addColorStop(.7, cfg.amb); g.addColorStop(1, cfg.amb); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (level === 'pub') { plate(ctx, W, H, 'walkon_pub', .5, .42); ctx.fillStyle = 'rgba(20,10,4,.35)'; ctx.fillRect(0, 0, W, H); }
    if (level === 'palace') { plate(ctx, W, H, 'walkway_palace', .5, .45, 1.15); ctx.fillStyle = 'rgba(30,8,4,.3)'; ctx.fillRect(0, 0, W, H); }
    if (level === 'club') {
      for (let x = 0; x < W; x += 26) { ctx.fillStyle = x / 26 % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,220,170,.04)'; ctx.fillRect(x, 0, 26, H * .6); }
      ctx.fillStyle = '#2b1a0c'; ctx.fillRect(W * .36, H * .06, W * .28, H * .26); ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 2; ctx.strokeRect(W * .36, H * .06, W * .28, H * .26);
      ctx.fillStyle = 'rgba(232,200,140,.75)'; for (let i = 0; i < 6; i++) ctx.fillRect(W * .39, H * (.12 + i * .032), W * (.16 + (i * 7 % 5) * .01), 2);
      ctx.font = `400 ${Math.round(H * .045)}px 'Bebas Neue',Impact,sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#e8c88c'; ctx.fillText('CLUB CHAMPIONS', W * .5, H * .1);
    }
    if (level === 'regional' || level === 'tasman') { ctx.fillStyle = 'rgba(10,12,18,.8)'; ctx.fillRect(0, H * .05, W, 5); for (let x = 20; x < W; x += 52) { ctx.fillStyle = '#1a1d24'; ctx.fillRect(x, H * .05 + 5, 10, 9);
      const b = ctx.createLinearGradient(x + 5, H * .08, x + 5, H * .5); b.addColorStop(0, 'rgba(255,240,210,.22)'); b.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(x + 2, H * .08); ctx.lineTo(x + 8, H * .08); ctx.lineTo(x + 30, H * .5); ctx.lineTo(x - 20, H * .5); ctx.fill(); } }
    if (cfg.split) { const s = ctx.createLinearGradient(0, 0, W, 0); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(.42, 'rgba(0,0,0,.25)'); s.addColorStop(.58, 'rgba(40,120,55,.25)'); s.addColorStop(1, 'rgba(40,120,55,.4)'); ctx.fillStyle = s; ctx.fillRect(0, 0, W, H); }
    if (cfg.far) [[.3, 16], [.36, 19], [.43, 24]].forEach(([b, hh]) => { hh *= k; const s0 = []; for (let x = -10; x < W + 10; x += hh * .62) { const s = pick(P.alt, want(moment, null, r), s0, r, null, false); s0.push(s.k); if (s0.length > 3) s0.shift();
      const T = tinted(s, cfg.amb, .32, .8), sh = hh * (1 + (r() - .5) * .12), sw = sh * s.px[2] / s.px[3]; put(ctx, T, x, b * H + hh * .6 - sh, sw, sh); } });
    if (cfg.spots) cfg.spots.forEach(([fx, fb, fh]) => { fh *= k; const s = pick(P.main, want(moment, null, r), placed.map(p => p.k).slice(-3), r, null, false);
      const sh = fh * (1 + (r() - .5) * .12), sw = sh * s.px[2] / s.px[3]; placed.push({ k: s.k, atlas: s.atlas, px: s.px, x: fx * W - sw / 2, y: fb * H - sh, w: sw, h: sh, tint: fh < 80 * k ? .82 : 1, blur: 0, row: fh < 80 * k ? 0 : 1 }); });
    (cfg.rows || []).forEach((row, ri) => {
      const L = ART.layers[row.L], recent = [], n = row.n, sx = W / n, x = -sx * .35 + (ri % 2 ? sx * .5 : 0), pool = row.a ? P.alt : P.main, slots = [];
      for (let i = 0; i < n + 1; i++) slots.push(x + i * sx);
      slots.map((v, i) => i).sort(() => r() - .5).forEach(i => {
        if (row.gap && r() < row.gap) return;
        const cx = slots[i], team = cfg.split ? (cx + sx / 2 < W / 2 ? 'nz' : 'aus') : null, wide = level === 'palace' && row.L !== 'back' && moment === 'routine' && r() < .25;
        let s = pick(pool.some(p => p.team) && !team ? P.main : pool, want(moment, team, r), recent, r, team, wide); if (!s) return;
        // the Palace: a third fewer placards, so more faces read (review round, Big Stage build)
        if (level === 'palace' && (s.pose === 'sign' || s.pose === 'card') && r() < .34) s = pick(pool.filter(q => q.pose !== 'sign' && q.pose !== 'card'), want(moment, team, r), recent, r, team, wide) || s;
        recent.push(s.k); if (recent.length > 3) recent.shift();
        const sh = row.h * k * (1 + (r() - .5) * .12), sw = sh * s.px[2] / s.px[3], by = row.b * H + (r() - .5) * .12 * row.h * k * .5;
        let dx = cx - sw / 2 + sx / 2 + (level === 'club' ? (r() - .5) * sx * .5 : 0);   // the club sits where it likes, not in a grid
        if (team === 'nz') dx = Math.min(dx, W / 2 - sw * .55); if (team === 'aus') dx = Math.max(dx, W / 2 - sw * .45);
        placed.push({ k: s.k, atlas: s.atlas, px: s.px, x: dx, y: by - sh, w: sw, h: sh, tint: L.tint, blur: L.blur || 0, row: ri });
      });
    });
    placed.sort((a, b) => a.row - b.row || (a.y + a.h) - (b.y + b.h));
    for (const p of placed) put(ctx, tinted(p, cfg.amb, p.tint, p.blur), p.x, p.y, p.w, p.h);
    if (cfg.split) { // the two ends: a stewarded aisle down the middle and each end's banner on the truss (never mixed)
      const a = ctx.createLinearGradient(W / 2 - 14, 0, W / 2 + 14, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(.5, 'rgba(6,8,7,.85)'); a.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = a; ctx.fillRect(W / 2 - 14, H * .1, 28, H);
      const ban = (x, bg, fg, t) => { ctx.save(); ctx.fillStyle = bg; ctx.fillRect(x - 50, H * .21, 100, 24); ctx.fillStyle = fg; ctx.font = `400 18px 'Bebas Neue',Impact,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, H * .21 + 13); ctx.restore(); };
      ban(W * .25, '#0c0c0e', '#f2f2f2', 'NEW ZEALAND'); ban(W * .75, '#0f6b34', '#f3c33a', 'AUSTRALIA'); }
    const f = ctx.createLinearGradient(0, H * .82, 0, H); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = f; ctx.fillRect(0, H * .82, W, H * .18);
    return true;
  }
  /* the MC (an original character, Director doc 93) on a lit riser over the crowd, or on the Palace stage */
  function riser(ctx, W, H, x, y) { const g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#2a2320'); g.addColorStop(1, '#0b0908'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 150, H); ctx.lineTo(x - 120, y); ctx.lineTo(x + 120, y); ctx.lineTo(x + 150, H); ctx.fill();
    ctx.fillStyle = 'rgba(243,215,122,.7)'; ctx.fillRect(x - 120, y, 240, 2); const s = ctx.createRadialGradient(x, y, 4, x, y, 120); s.addColorStop(0, 'rgba(255,236,190,.35)'); s.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = s; ctx.fillRect(x - 130, y - 90, 260, 120); }
  function mc(ctx, pose, x, feet, hh) { const im = IMG.mc; if (!im || !im.ok) return false; const p = STA.mc.poses[pose], [sx, sy, sw, sh] = p.px, dw = hh * sw / sh;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x, feet - 2, dw * .42, 7, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.drawImage(im, sx, sy, sw, sh, x - dw / 2, feet - hh, dw, hh); return true; }
  function confetti(ctx, W, H) { for (let i = 0; i < 70; i++) { const a = (i * 97 % 101) / 101, b = (i * 61 % 89) / 89; ctx.fillStyle = ['#f3d77a', '#e1262d', '#fff', '#c99a2e'][i % 4]; ctx.save(); ctx.translate(a * W, b * H * .7); ctx.rotate(i); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); } }
  /* ---------- the replay (Palace match finish): the RECORDED winning dart only, never re-simulated ----------
     Every dart's landing is the game's own S.log row (x, y in board mm, the hit); the aim is the thrower's aim at release. Kept for the
     current leg only. No record (an old save, an interrupted leg, a different last dart): no replay. */
  const SEG = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const REC = { leg: null, darts: [] }, COST = { n: 0, ms: 0, max: 0 };
  // the board in board mm (x right, y down), standard ring radii; the same geometry scores the dart back to its label (tests)
  function scoreAt(x, y) { const r = Math.hypot(x, y); if (r <= 6.35) return 'BULL'; if (r <= 15.9) return '25'; if (r > 170) return 'MISS';
    let a = Math.atan2(x, -y) * 180 / Math.PI; a = (a + 360 + 9) % 360; const n = SEG[Math.floor(a / 18) % 20];
    return (r >= 162 ? 'D' : r >= 99 && r <= 107 ? 'T' : 'S') + n; }
  function board(c, cx, cy, k) { // k px per mm; (cx, cy) = screen px of the board centre
    const seg = (r0, r1, i, col) => { const a0 = (i * 18 - 9 - 90) * Math.PI / 180, a1 = a0 + 18 * Math.PI / 180; c.beginPath(); c.arc(cx, cy, r1 * k, a0, a1); c.arc(cx, cy, r0 * k, a1, a0, true); c.closePath(); c.fillStyle = col; c.fill(); };
    c.fillStyle = '#111214'; c.beginPath(); c.arc(cx, cy, 226 * k, 0, 7); c.fill();
    for (let i = 0; i < 20; i++) { const dark = i % 2 === 0; seg(15.9, 99, i, dark ? '#17181a' : '#ece2c6'); seg(107, 162, i, dark ? '#17181a' : '#ece2c6'); seg(99, 107, i, dark ? '#c8202a' : '#1f8a3c'); seg(162, 170, i, dark ? '#c8202a' : '#1f8a3c'); }
    c.fillStyle = '#1f8a3c'; c.beginPath(); c.arc(cx, cy, 15.9 * k, 0, 7); c.fill(); c.fillStyle = '#c8202a'; c.beginPath(); c.arc(cx, cy, 6.35 * k, 0, 7); c.fill();
    c.strokeStyle = 'rgba(200,205,212,.75)'; c.lineWidth = Math.max(1, .9 * k); [6.35, 15.9, 99, 107, 162, 170].forEach(r => { c.beginPath(); c.arc(cx, cy, r * k, 0, 7); c.stroke(); });
    for (let i = 0; i < 20; i++) { const a = (i * 18 - 9 - 90) * Math.PI / 180; c.beginPath(); c.moveTo(cx + Math.cos(a) * 15.9 * k, cy + Math.sin(a) * 15.9 * k); c.lineTo(cx + Math.cos(a) * 170 * k, cy + Math.sin(a) * 170 * k); c.stroke(); }
    c.fillStyle = '#e9e4d8'; c.font = `400 ${Math.round(20 * k)}px 'Bebas Neue',Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 20; i++) { const a = (i * 18 - 90) * Math.PI / 180; c.fillText(String(SEG[i]), cx + Math.cos(a) * 196 * k, cy + Math.sin(a) * 196 * k); }
  }
  // the thrower's own dart: brass or tungsten barrel (from the barrel's own description), the flight in their colour
  function kitOf(player) { const k = { brass: false, fl: '#e1262d' }; try { if (S && S.p && S.p[0] && player === S.p[0].name) { const B = (typeof BARRELS !== 'undefined' ? BARRELS : []).find(b => b.id === save.barrel) || null;
      k.brass = !!(B && /brass/i.test(B.n + ' ' + B.s)); if (typeof FLIGHTS !== 'undefined' && FLIGHTS[save.flight | 0]) k.fl = FLIGHTS[save.flight | 0]; } } catch (e) {} return k; }
  let KIT = { brass: false, fl: '#e1262d' };
  function dartAt(c, x, y, k, a, len) { // a stuck (or flying) dart seen from the oche: tip at (x, y), body toward the viewer, lower right
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(.62); const L = (len || 58) * k;
    c.fillStyle = '#cfd3d8'; c.fillRect(0, -1.1 * k, L * .18, 2.2 * k);                          // point
    const g = c.createLinearGradient(0, -3 * k, 0, 3 * k); if (KIT.brass) { g.addColorStop(0, '#fbe7a8'); g.addColorStop(.5, '#b8923e'); g.addColorStop(1, '#5e4718'); } else { g.addColorStop(0, '#f4f5f7'); g.addColorStop(.5, '#8d939b'); g.addColorStop(1, '#3e434a'); }
    c.fillStyle = g; c.fillRect(L * .18, -3.2 * k, L * .34, 6.4 * k);                          // barrel
    c.fillStyle = '#1a1b1f'; c.fillRect(L * .52, -1.6 * k, L * .22, 3.2 * k);                  // shaft
    c.fillStyle = KIT.fl; c.beginPath(); c.moveTo(L * .7, 0); c.lineTo(L, -9 * k); c.lineTo(L * .98, 0); c.lineTo(L, 9 * k); c.closePath(); c.fill();   // flight
    c.restore(); }
  function replayDraw(c, W, H, o, t) {
    KIT = o.kit || KIT; const d = o.rec, k = H / 130, cx = W / 2 - d.x * k, cy = H * .44 - d.y * k, x = W / 2, y = H * .44;   // ~130 mm of board, landing centred
    board(c, cx, cy, k);
    (o.before || []).forEach(b => dartAt(c, cx + b.x * k, cy + b.y * k, k, .95));                  // the visit's earlier darts, where they are
    if (d.aim) { const ax = cx + d.aim.x * k, ay = cy + d.aim.y * k; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax - 9, ay); c.lineTo(ax + 9, ay); c.moveTo(ax, ay - 9); c.lineTo(ax, ay + 9); c.stroke(); }
    const fly = 1800, p = Math.min(1, t / fly), e = 1 - Math.pow(1 - p, 2.2);
    // only recorded points: the dart comes in along the line to where it was AIMED and settles where it LANDED (no invented physics)
    const ax = d.aim ? cx + d.aim.x * k : x, ay = d.aim ? cy + d.aim.y * k : y;
    const at = q => { const m = Math.max(0, (q - .66) / .34), tx = ax + (x - ax) * m, ty = ay + (y - ay) * m; return [tx + (1 - q) * W * .9, ty + (1 - q) * H * .6, k * (1 + (1 - q) * 1.6)]; };
    if (p < 1) { [.42, .28, .14].forEach((lag, i) => { const q = Math.max(0, e - lag); if (q > 0) { const [gx, gy, gk] = at(q); dartAt(c, gx, gy, gk, [.08, .14, .24][i]); } });
      const [dx, dy, dk] = at(e); dartAt(c, dx, dy, dk, 1); }
    else { dartAt(c, x, y, k, 1); const q = Math.min(1, (t - fly) / 500); c.strokeStyle = `rgba(255,255,255,${.9 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 14 + q * 26, 0, 7); c.stroke();
      c.fillStyle = 'rgba(10,11,14,.86)'; c.font = `400 22px 'Bebas Neue',Impact,sans-serif`; const lb = d.hit === 'BULL' ? 'BULL' : d.hit; const tw = c.measureText(lb).width + 18; c.fillRect(x + 22, y - 34, tw, 28); c.fillStyle = '#f3d77a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(lb, x + 31, y - 19); }
    // the chip: REPLAY ×0.25
    const cy0 = H - 44; c.fillStyle = '#e1262d'; c.fillRect(12, cy0, 70, 26); c.fillStyle = 'rgba(10,11,14,.86)'; c.fillRect(82, cy0, 50, 26); c.fillStyle = '#fff'; c.font = "800 11px Inter,system-ui,sans-serif"; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('REPLAY', 21, cy0 + 13.5); c.font = "600 12px Inter,system-ui,sans-serif"; c.fillText('×0.25', 92, cy0 + 13.5);
    return true;
  }
  const SHOT_ANIM = { replay: replayDraw };
  const SHOT = {
    crowd: (c, W, H, o) => compose(c, W, H, o.crowd, o.moment || 'routine', o.seed),
    mcCrowd: (c, W, H, o) => { if (!compose(c, W, H, o.crowd, 'routine', o.seed)) return false; c.fillStyle = 'rgba(8,10,16,.35)'; c.fillRect(0, 0, W, H);
      const sp = c.createRadialGradient(W * .7, H * .55, 10, W * .7, H * .55, 170); sp.addColorStop(0, 'rgba(255,240,210,.28)'); sp.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = sp; c.fillRect(0, 0, W, H);
      if (o.crowd === 'palace') { c.save(); c.globalCompositeOperation = 'lighter'; [[W * .52, -.32], [W * .92, .32]].forEach(([x, k]) => { const g = c.createLinearGradient(x, 0, W * .72, H); g.addColorStop(0, 'rgba(243,215,122,.55)'); g.addColorStop(1, 'rgba(243,215,122,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, 0); c.lineTo(x + 10, 0); c.lineTo(W * .72 + 60 * k + 40, H); c.lineTo(W * .72 + 60 * k - 40, H); c.fill(); }); c.restore(); }
      riser(c, W, H, W * .72, H - 40); return mc(c, o.pose, W * .72, H - 32, H * .84); },
    mcStage: (c, W, H, o) => { const m = STA.plates.stage_palace, P = plate(c, W, H, 'stage_palace', m.mc_spot[0] - .08, .55, 1); if (!P) return false;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(0, H * .7, W, H);
      return mc(c, o.pose, Math.min(W - 70, P.dx + m.mc_spot[0] * P.dw), Math.min(H + 6, P.dy + m.mc_spot[1] * P.dh + 60), H * .86); },
    replay: (c, W, H, o) => replayDraw(c, W, H, o, 0),
    winner: (c, W, H, o) => { if (!compose(c, W, H, o.crowd, 'big', o.seed)) return false; if (o.confetti) confetti(c, W, H);
      if (o.pose) { riser(c, W, H, W * .73, H - 40); mc(c, o.pose, W * .73, H - 32, H * .84); } return true; }
  };

  /* ---------- the cut: one shot in the camera pane, a voice line, skip on tap ---------- */
  const CUT = { el: null, seq: 0, on: false, timer: 0, done: null };
  function pane(full) { const st = getComputedStyle(document.documentElement), n = v => parseFloat(st.getPropertyValue(v)) || 0;
    const r = { x: n('--lk-px'), y: n('--lk-py'), w: n('--lk-pw'), h: n('--lk-ph') }; if (!(r.w > 100 && r.h > 120)) return null;
    // after the match-winning dart the bug has gone: the shot runs to the foot of the screen
    try { if (full || (typeof S !== 'undefined' && S && S.done)) r.h = Math.round(innerHeight - r.y); } catch (e) {}
    r.clip = clipH(r); return r; }
  // the score bug (or a format board) sits over the bottom of the pane: the cut is cropped at its top edge so it never covers it.
  // Read when a cut starts and when the HUD appears during one; never during a throw. The bug may still be fading in: its box counts.
  function clipH(r) { let top = r.y + r.h;
    try { document.querySelectorAll('#hud *, .s4-board').forEach(el => { if (el.children.length > 12) return; const q = el.getBoundingClientRect();
      if (q.width > r.w * .7 && q.height > 40 && q.top > r.y + r.h * .45 && q.top < top && getComputedStyle(el).display !== 'none' && (el.closest('.s4bug, .s4-board') || getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > .1)) top = q.top; }); } catch (e) {}
    return Math.max(120, Math.round(top - r.y)); }
  let hudObs = null;
  function watchHud(on) { try { if (hudObs) { hudObs.disconnect(); hudObs = null; } if (!on) return; const hud = document.getElementById('hud'); if (!hud) return;
    hudObs = new MutationObserver(() => { const e = CUT.el, P = CUT.P; if (!e || !P) return; P.clip = clipH(P); e.style.height = P.clip + 'px'; });
    hudObs.observe(hud, { attributes: true, attributeFilter: ['hidden', 'class', 'style'], subtree: true, childList: true });
    // and twice more early in the cut, for a bug that arrives without touching the HUD's own attributes
    [400, 1200].forEach(ms => setTimeout(() => { const e = CUT.el, P = CUT.P; if (!e || !P || !CUT.on) return; P.clip = clipH(P); e.style.height = P.clip + 'px'; }, ms)); } catch (e) {} }
  function host() {
    if (CUT.el && CUT.el.isConnected) return CUT.el; const e = document.createElement('div'); e.id = 'bsCut'; e.setAttribute('aria-live', 'polite');
    // swallow: the tap that skips a cut never reaches the pull pad (it's under this layer) and never starts a throw
    const swallow = ev => { ev.preventDefault(); ev.stopPropagation(); };
    e.addEventListener('pointerdown', ev => { swallow(ev); skip('tap'); }); ['pointerup', 'pointermove', 'touchstart', 'touchend', 'touchmove', 'click', 'mousedown', 'mouseup'].forEach(t => e.addEventListener(t, swallow, { passive: false }));
    document.body.appendChild(e); return CUT.el = e;
  }
  function draw(shot, o) { o = o || {};
    const P = pane(o.full); if (!P) return null; CUT.P = P; const dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas');
    c.width = Math.round(P.w * dpr); c.height = Math.round(P.h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
    let ok = false; try { ok = SHOT[shot](g, P.w, P.h, o); } catch (e) { console.warn('s4 bigstage draw', e); }
    if (!ok) { c.width = c.height = 0; return null; } return c;
  }
  // one cut: {shot, who, line, ms, ...shot options}. Resolves when it ends (time, skip or abort).
  function cut(o) {
    return new Promise(res => {
      const c = draw(o.shot, o); if (!c) return res('nodraw');
      const e = host(), L = lvl(); if (CUT.P) Object.assign(e.style, { left: CUT.P.x + 'px', top: CUT.P.y + 'px', width: CUT.P.w + 'px', height: CUT.P.clip + 'px' }); c.style.height = CUT.P.h + 'px'; watchHud(true); e.className = 'L' + TRIM[L] + (o.moment === 'big' || o.shot === 'winner' ? ' big' : '');
      const old = e.querySelector('.sh'); const sh = document.createElement('div'); sh.className = 'sh'; sh.appendChild(c);
      sh.insertAdjacentHTML('beforeend', `<div class="vo"><b>${esc(o.who)}</b><span>${esc(o.line)}</span></div>`);
      e.appendChild(sh); requestAnimationFrame(() => { e.classList.add('on'); sh.classList.add('in'); });
      if (o.sd && o.strap) playStraps(sh, o.sd, o.strap, (o.ms || 3000) * (+window.TOPS_BS_SLOW || 1));
      if (old) setTimeout(() => { const k = old.querySelector('canvas'); if (k) k.width = k.height = 0; old.remove(); }, 200);
      if (o.anim && SHOT_ANIM[o.shot]) { const g = c.getContext('2d'), P = CUT.P, t0 = performance.now(), slow = +window.TOPS_BS_SLOW || 1;
        const step = now => { if (!c.isConnected || CUT.done !== res) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); const dpr = c.width / P.w; g.scale(dpr, dpr);
          try { SHOT_ANIM[o.shot](g, P.w, P.h, o, (now - t0) / slow); } catch (e) {} CUT.raf = requestAnimationFrame(step); };
        CUT.raf = requestAnimationFrame(step); }
      CUT.on = true; LOG('s4_bs_cut', { shot: o.shot, lv: L, who: o.who, line: o.line, h: CUT.P && CUT.P.clip });
      try { if (o.sound === 'cheer' && typeof sfxCheer === 'function') sfxCheer(true); else if (o.sound === 'clap' && typeof sfxClap === 'function') sfxClap(); } catch (x) {}
      clearTimeout(CUT.timer); CUT.done = res; CUT.timer = setTimeout(() => { CUT.done = null; res('time'); }, (o.ms || 3000) * (+window.TOPS_BS_SLOW || 1));   /* TOPS_BS_SLOW: captures only */
    });
  }
  function close(why) {
    clearTimeout(CUT.timer); try { cancelAnimationFrame(CUT.raf); } catch (e) {} CUT.raf = 0; watchHud(false); const d = CUT.done; CUT.done = null; CUT.on = false; CUT.seq++; const e = CUT.el; CUT.el = null;
    if (e) { e.classList.remove('on'); e.classList.add('out'); setTimeout(() => { e.querySelectorAll('canvas').forEach(k => { k.width = k.height = 0; }); e.remove(); }, 260); }
    if (d) d(why || 'close');
  }
  function skip(why) { LOG('s4_bs_skip', { why }); close('skip'); }
  // a sequence of cuts; ends early on a skip, a throw, the walk-on being dismissed or the match ending (stop() says when)
  async function run(cuts, stop, kind) {
    const my = ++CUT.seq;
    for (const o of cuts) {
      if (my !== CUT.seq || stop()) break;
      let watch = 0; const w = new Promise(r => { watch = setInterval(() => { if (stop()) { clearInterval(watch); r('stop'); } }, 120); });
      const why = await Promise.race([cut(o), w]); clearInterval(watch);
      if (my !== CUT.seq) return 'superseded';
      if (why === 'stop' || why === 'skip') { if (CUT.on) close(why); return why; }
    }
    if (my === CUT.seq) close('end'); return 'end';
  }

  /* ---------- the walk-on lower third: Director's name strap (dir-s4-art s4/stage/bug/lower-third.html, the score bug's six skins),
     numbers from Career's TOPS_INTRO (car-s4-living2 tc/introcard.js: one rank line and the season average, from the save and the
     Circuit's fixed rules). Name, nickname, rank line, one stat. A number nobody has shows a dash, never a guess. The player's strap rides
     the MC's intro cut, the opponent's the 'v' cut; Regionals up every match, the Pub and the Club only in a final (Director). The Tour
     floor has no cuts: the two straps play alone over the foot of the pane. Every strap is gone before the first throw (the pull ends it). */
  const NICKQ = /\s*['"“‘]([^'"”’]{2,24})['"”’]\s*/;
  // a quoted nickname in the name ("Pete 'The Plumber'") is the nickname; no quoted part = no nickname line (the name centres)
  function nameParts(n) { n = String(n || '').trim(); const q = NICKQ.exec(n); if (!q) return { nm: n, nn: '' }; const nm = n.replace(q[0], ' ').replace(/\s+/g, ' ').trim(); return nm ? { nm, nn: q[1] } : { nm: q[1], nn: '' }; }
  const num1 = v => typeof v === 'number' && isFinite(v) ? v.toFixed(1) : '–';
  function strapSide(name, x, kind) { const p = nameParts(name); x = x || {}; const k = x.avgKind || kind;
    return { nm: p.nm, nn: p.nn, rk: x.label || '–', avg: num1(x.avg), ak: k === 'season' ? 'SEASON<br>AVG' : 'AVG', code: x.code === 'NZ' || x.code === 'AUS' ? x.code : '' }; }
  // null when Career's numbers aren't in this build (the strap waits for them rather than showing a row of dashes)
  function strapData(L) {
    if (!window.TOPS_INTRO || typeof TOPS_INTRO.now !== 'function') return null; let d = null; try { d = TOPS_INTRO.now(); } catch (e) { d = null; }
    const lv = d && Number.isInteger(d.level) && d.level >= 0 && d.level <= 6 ? d.level : L, o = them();
    return { skin: TRIM[lv], p: strapSide(me(), d && d.you, 'season'), o: o ? strapSide(o, d && d.opp, 'rating') : null };
  }
  const strapOn = L => L >= 2 || isFinal();
  function strapHTML(sd, who) { const P = sd && sd[who]; if (!P) return ''; const fit = P.nm.length > 13 ? ' xlong' : P.nm.length > 9 ? ' long' : '';
    const team = P.code === 'NZ' ? ' nz' : P.code === 'AUS' ? ' au' : '';
    return `<div class="lt ${who} l${sd.skin}${team}${fit}${P.nn ? '' : ' nonn'}" role="img" aria-label="${esc(P.nm + (P.nn ? ', ' + P.nn : '') + ', ' + P.rk + ', ' + (who === 'p' ? 'season average ' : 'average ') + P.avg)}">`
      + `<span class="bar"></span><div class="who"><span class="nm">${esc(P.nm)}${P.code ? `<span class="cc">${P.code}</span>` : ''}</span>${P.nn ? `<span class="nn">${esc(P.nn)}</span>` : ''}</div>`
      + `<div class="stat"><span class="rk">${esc(P.rk)}</span><span class="av"><small>${P.ak}</small>${esc(P.avg)}</span></div></div>`; }
  // play a list of straps (['p'], ['o'] or ['p', 'o']) inside a host over ms: each wipes in (380 ms), holds, wipes out (260 ms)
  function playStraps(hostEl, sd, list, ms, before) {
    list = (list || []).filter(w => sd && sd[w]); if (!list.length) return; const per = ms / list.length;
    list.forEach((w, i) => setTimeout(() => { if (!hostEl.isConnected) return; if (before) before(); const old = hostEl.querySelector('.lt:not(.gone)'); if (old) { old.classList.add('gone'); setTimeout(() => old.remove(), 270); }
      hostEl.insertAdjacentHTML('beforeend', strapHTML(sd, w)); LOG('s4_bs_strap', { who: w, rk: sd[w].rk, avg: sd[w].avg, skin: sd.skin });
      if (i === list.length - 1) setTimeout(() => { const e = hostEl.querySelector('.lt:not(.gone)'); if (e && hostEl.isConnected) e.classList.add('gone'); }, Math.max(400, per - 300)); }, i * per + (i ? 0 : 250)));
  }
  // the Tour floor: no cut, so the straps play alone at the foot of the player's pane (no taps taken: pointer-events none)
  function strapsAlone(sd, stop) {
    const P = pane(); if (!P || !sd) return Promise.resolve('nopane'); const e = document.createElement('div'); e.id = 'bsStrap';
    Object.assign(e.style, { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px' }); document.body.appendChild(e);
    // the foot is the pane's clip or the score bug's top edge, whichever is higher: the bug can still be sliding in when the straps start
    const fit = () => { let h = clipH(P); try { const g = document.querySelector('.s4bug'); if (g && getComputedStyle(g).display !== 'none') { const q = g.getBoundingClientRect(); if (q.height > 20 && q.top > P.y + 80) h = Math.min(h, Math.round(q.top - P.y) - 4); } } catch (x) {} if (h !== P.clip) { P.clip = h; e.style.height = h + 'px'; } };
    P.clip = -1; fit();
    const ms = 4200 * (+window.TOPS_BS_SLOW || 1); playStraps(e, sd, ['p', 'o'], ms, fit);
    let n = 0; return new Promise(r => { const t0 = performance.now(), iv = setInterval(() => { const s = stop(); if (!s && ++n % 3 === 0) fit();   /* the bug can fade in after the strap: keep clear of it */ if (s || performance.now() - t0 > ms + 300) { clearInterval(iv); if (s) { e.remove(); r('stop'); return; } e.classList.add('out'); setTimeout(() => e.remove(), 270); r('end'); } }, 60); });   // a pull: gone at once, no fade
  }

  /* ---------- 1 the walk-on: 2 cuts in the camera pane while the walk-on plays, then back to the player ---------- */
  function introCuts(L) {
    const n = me(), o = them(), seed = (Date.now() / 1000 | 0) % 997 + 1, f = fmt();
    if (L === 0) return [{ shot: 'crowd', crowd: 'pub', moment: 'routine', seed, who: 'Barman', line: `Rings the bell. "You're up, ${first(n)}!"`, ms: 3000, sound: 'clap', strap: ['p', 'o'] }];
    if (L === 1) return [{ shot: 'crowd', crowd: 'club', moment: 'routine', seed, who: 'Club ref', line: `"Next on the oche: ${n}."`, ms: 3000, sound: 'clap', strap: ['p', 'o'] }];
    if (L === 5) return [];
    if (L === 6) return [{ shot: 'mcStage', pose: 'mc_announce', who: 'MC', line: '"Ladies and gentlemen… welcome to the Palace!"', ms: 3200 },
      { shot: 'mcCrowd', crowd: 'palace', pose: 'mc_introduce', seed, who: 'MC', line: `"From ${HOME}… ${n}!"`, ms: 3600, sound: 'cheer', strap: ['p', 'o'] }];
    const c = CROWD[L];
    return [{ shot: 'mcCrowd', crowd: c, pose: 'mc_introduce', seed, who: 'MC', line: `"From ${HOME}… ${n}!"`, ms: 3200, sound: 'cheer', strap: ['p'] },
      { shot: 'crowd', crowd: c, moment: L === 4 ? 'yourleg' : 'big', seed: seed + 7, who: 'Pro caller', line: o ? `"${n} v ${o}. ${f.charAt(0).toUpperCase() + f.slice(1)}. Game on!"` : '"Game on!"', ms: 2600, strap: ['o'] }];
  }
  let introFor = null;
  // a format board (pairs, sets) can swap the match object; it's the same match while the players' names are the same
  const introSame = s0 => { try { return S && s0 && S.p && s0.p && S.p.map(p => p.name).join() === s0.p.map(p => p.name).join(); } catch (e) { return false; } };
  function intro() {
    if (!live() || introFor === S) return; introFor = S; const L = lvl(), cuts = introCuts(L), sd = strapOn(L) ? strapData(L) : null; if (sd) cuts.forEach(c => { if (c.strap) c.sd = sd; });
    if (!cuts.length && !sd) return; const keys = need(L, 'intro'), S0 = S, t0 = performance.now();
    const stop = () => { try { return !S || S.done || S.pulling || WIN.busy || (S !== S0 && !introSame(S0)) || !!document.querySelector('#s4Ent.s4-out'); } catch (e) { return true; } };
    // the walk-on panel arrives first; the first cut follows it, once its art is decoded (never later than 2.5 s, or it's dropped)
    // the art loads while the match loads; the first cut waits for the match screen itself (loading card gone, the split view up), then
    // 0.9 s so the walk-on panel lands first. Art not decoded by then: that cut is dropped, never waited for.
    const ready = () => { try { const ld = document.getElementById('loading'); const busy = ld && !ld.classList.contains('gone') && getComputedStyle(ld).display !== 'none' && +getComputedStyle(ld).opacity > .05;
      return !busy && document.body.classList.contains('lk-match') && !!pane(); } catch (e) { return false; } };
    const wait = new Promise(r => { const t1 = performance.now(), iv = setInterval(() => { if (stop() || ready() || performance.now() - t1 > 15000) { clearInterval(iv); r(); } }, 150); });
    Promise.all([Promise.race([load(keys).then(() => prebake(CROWD[L])), wait.then(() => new Promise(r => setTimeout(r, 1500)))]), wait]).then(() => new Promise(r => setTimeout(r, 900)))
      .then(() => { if (stop() || !ready()) return 'stop'; return cuts.length ? run(cuts, stop, 'intro') : strapsAlone(sd, stop); })
      .then(why => { LOG('s4_bs_intro', { lv: L, why }); if (!CUT.on && !WIN.busy) dispose('intro'); });
  }
  if (typeof introCard === 'function') { const _ic = introCard; introCard = function (p0, p1, opts) { const r = _ic.apply(this, arguments);
    try { if (opts && opts.mode === 'career' && !opts.practice) setTimeout(intro, 0); } catch (e) { console.warn('s4 bigstage intro', e); } return r; }; }

  /* ---------- 2 the match-winning dart: the crowd goes up, the caller's line, then the result ---------- */
  const WIN = { busy: false, until: 0 };
  function winCut(meWon) {
    const L = lvl(), c = CROWD[L]; if (!c) return false; if (meWon && isFinal()) return false;   // a final the player wins is Engine's championship ceremony
    const n = me(), o = them(), w = meWon ? n : o, seed = (Date.now() / 1000 | 0) % 997 + 3;
    const who = ROLE[CALLER[L]], line = L === 0 ? (meWon ? `"That's the match! Get in, ${first(n)}!"` : `"Unlucky, mate. ${first(o)} had it tonight."`)
      : L === 1 ? `"Game shot, and the match, ${w}."` : L === 6 ? '"Game shot, and the match!"' : `"Game shot, and the match! ${w}!"`;
    const moment = L === 4 ? (meWon ? 'yourleg' : 'yourmiss') : 'big';
    const o2 = { full: true, shot: 'winner', crowd: c, moment, seed, who, line, ms: 2200, sound: meWon ? 'cheer' : 'clap', confetti: meWon && L >= 2 };
    WIN.busy = true; clearTimeout(WIN.safe);
    // the safety: the result is never held longer than 3.6 s (6.8 s at the Palace, with its replay), whatever happens to the cut (a timer only while it's held)
    WIN.safe = setTimeout(() => { if (WIN.busy) { close('safety'); release(); } }, (L === 6 ? 6800 : 3600) * (+window.TOPS_BS_SLOW || 1)); document.documentElement.classList.add('bs-hold'); const S0 = S;
    Promise.race([load(need(L, 'win')).then(() => prebake(c)), new Promise(r => setTimeout(r, 1600))])
      .then(() => run([o2].concat(replayCut(L, meWon ? n : o)), () => S !== S0 && !(S0 && S0.done), 'win'))
      .then(why => { LOG('s4_bs_win', { lv: L, why, meWon }); release(); if (!CUT.on) dispose('win'); });
    return true;
  }
  // the Palace replays the match-winning dart: only when the last recorded dart is the winner's and the game called it a checkout double/bull
  function replayCut(L, winner) {
    if (L !== 6 || window.TOPS_BS_REPLAY === false) return [];
    const d = REC.darts[REC.darts.length - 1]; if (!d || !/^(D\d+|BULL)$/.test(d.hit || '') || (S && S.p && ![S.p[0], S.p[1]].some(p => p && (p.name === d.player) && (p.disp || p.name) === winner))) { LOG('s4_bs_replay', { skip: d ? d.hit : 'none' }); return []; }
    const before = REC.darts.filter(b => b !== d && b.player === d.player).slice(-(Math.max(0, (d.dart || 1) - 1)));
    return [{ full: true, shot: 'replay', anim: true, rec: d, before, kit: kitOf(d.player), who: 'Referee', line: `"${d.hit === 'BULL' ? 'The bull' : 'Double ' + d.hit.slice(1)}, for the match."`, ms: 3000 }];
  }
  // achievement toasts raised while the win cut holds the result wait for it, then show one after another
  const TQ = [];
  if (typeof achToast === 'function') { const _at = achToast; achToast = function () { if (WIN.busy) { TQ.push([this, arguments]); return; } return _at.apply(this, arguments); };
    WIN.flush = () => { TQ.splice(0).forEach(([th, a], i) => setTimeout(() => { try { _at.apply(th, a); } catch (e) {} }, 250 + i * 600)); }; }
  function release() { const fl = WIN.busy; WIN.busy = false; if (fl && WIN.flush) WIN.flush(); clearTimeout(WIN.safe); document.documentElement.classList.remove('bs-hold'); }

  /* ---------- the dart record for the replay: one small object per dart, this leg only ---------- */
  if (typeof land === 'function') { const _land = land; land = function (x, y, far) {
    const t0 = performance.now(); let n0 = -1, aim = null; try { if (live()) { n0 = S.log ? S.log.length : -1; const me0 = S.p[S.cur]; const a = me0 && me0.ai ? S.aiAim : S.aim; if (a) aim = { x: +a.x, y: +a.y }; } } catch (e) {}
    const t1 = performance.now(), r = _land.apply(this, arguments), t2 = performance.now();
    try { if (n0 >= 0 && S.log && S.log.length > n0) { const L = S.log[S.log.length - 1]; if (REC.leg !== L.leg) { REC.leg = L.leg; REC.darts.length = 0; }
      const ex = Math.abs(+x - L.x) <= .051 && Math.abs(+y - L.y) <= .051;   /* the log rounds to 0.1 mm: keep the exact point the game scored, so a dart on a wire stays on its side */
      REC.darts.push({ x: ex ? +x : L.x, y: ex ? +y : L.y, hit: L.hit, player: L.player, dart: L.dart, aim }); if (REC.darts.length > 30) REC.darts.shift(); } } catch (e) {}
    const ms = (t1 - t0) + (performance.now() - t2); COST.n++; COST.ms += ms; if (ms > COST.max) COST.max = ms;   // Big Stage's own cost per dart (the perf gate reads it)
    return r; }; }

  /* ---------- 3 the caller by level: Mate (pub), Club ref (club), Pro caller, Referee (Palace) ---------- */
  if (typeof callVisit === 'function') {
    const _cv = callVisit;
    callVisit = function (total, ctx) {
      try {
        if (live()) {
          const L = lvl(), st = CALLER[L], w = S.p[S.cur], need0 = Math.ceil(S.bestOf / 2), match = ctx === 'gameshot' && w && w.legs >= need0;
          if (match && !WIN.busy) winCut(S.cur === 0);
          // the pub and the club have their own voices; Regionals up keep the game's pro caller (its recorded clips)
          if ((st === 'mate' || st === 'club') && !(ctx === 'gameshot' && isFinal())) {   // a final's game shot stays with the championship call
            const sp = t => { try { say(t, st === 'mate' ? 'pub' : 'club'); } catch (e) {} };
            if (ctx === 'bust') return sp(st === 'mate' ? 'Bust!' : 'No score.');
            if (ctx === 'gameshot') return sp(st === 'mate' ? (match ? "That's the match! Get in!" : 'Game shot! Get in!') : (match ? 'Game shot, and the match.' : 'Game shot, and the leg.'));
            if (total === 180) return sp(st === 'mate' ? 'Ton-eighty! Get in!' : 'One hundred and eighty.');
            if (st === 'mate' && total >= 100) return sp(total === 100 ? 'Ton!' : typeof words === 'function' ? words(total) + '!' : String(total));
            if (st === 'club' && total >= 100) return sp(typeof words === 'function' ? words(total) + ' scored' : String(total));
            if (total != null && total < 100) return;   // the pub and the club don't call every visit
          }
        }
      } catch (e) { console.warn('s4 bigstage caller', e); }
      return _cv.apply(this, arguments);
    };
  }
  // the result waits for the win cut: body.bs-hold hides it (bigstage.css) until the cut ends, a tap skips it, or 3.6 s pass

  window.TOPS_BIGSTAGE = { need, strapData, strapHTML, nameParts, strapOn, COST, REC, scoreAt, replayCut, prebake, cut, close, run, intro, winCut, dispose, load, IMG, tint, CUT, WIN, CROWD, CALLER, introCuts, _compose: compose, _draw: draw };
})();
