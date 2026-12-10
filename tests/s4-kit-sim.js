// S4 kit stats + grip (flag ?s4kit=1): seeded sim, neutral equality, AI unchanged, preview == flight.
// usage: node tests/s4-kit-sim.js [dir]    (prints JSON tables; exit 1 on any failure)
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = async q => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1' + q); await p.waitForFunction(() => window.TOPS_S3 && typeof barrel === 'function', null, { timeout: 180000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); career().bank = 500; persist();
      const id = TOPS_S3.view().calendar.map(e => e.id).find(x => /^pub_/.test(x) && !/killer|cricket/.test(x)); TOPS_S3.book(id); TOPS_S3._playNow(); });
    await p.waitForFunction(() => S && S.bull, null, { timeout: 30000 }).catch(() => {});
    await p.evaluate(() => { if (S && S.bull) { S.bull = null; S.cur = 0; S.legStarter = 0; startTurn(); } const it = document.getElementById('intro'); if (it) it.classList.remove('show'); });
    await p.waitForTimeout(3500); return { p, errs }; };
  const SNAP = `(set)=>{ save.barrel=set.barrel||'assassin'; save.owned=[save.barrel]; save.setup=Object.assign({shaft:'med',flight:'standard',point:'std'},set.setup||{}); save.gear=Object.assign({},set.gear||{});
    save.grip={pos:set.pos==null?.5:set.pos,spread:'mid'}; const v=save.st2.v; for(const k of ['sc','fi','ct','rh','co'])v[k]=set.st; S.barrel=barrel(); S.aim={x:0,y:-103}; S.myForm=0; S.over=false; S.cur=0; const tp=throwParams(); const o={}; for(const k in tp)if(typeof tp[k]==='number')o[k]=+tp[k].toFixed(6); return o; }`;
  // ---------- flag ON ----------
  const on = await page('&s4kit=1'); const off = await page('&s4kit=0');
  const tpOf = async (p, set) => { await p.evaluate(`(${SNAP})(${JSON.stringify(set)})`); await p.waitForTimeout(150); return p.evaluate(`(${SNAP})(${JSON.stringify(set)})`); };
  const SKILL = { rough: { st: 25, sd: 40, sy: 110 }, typical: { st: 45, sd: 22, sy: 60 }, strong: { st: 70, sd: 10, sy: 30 } };   // sd: release timing error ms; sy: how far (ms) from the drift centre the press lands
  const GRIPS = [0, .25, .5, .75, 1];
  // ---------- (2) neutral kit + central grip == flag off == today ----------
  for (const [n, st] of [['rough', 25], ['typical', 45], ['strong', 70]]) {
    const a = await tpOf(on.p, { st, pos: .5 }); const z = await tpOf(off.p, { st, pos: .5 });
    if (JSON.stringify(a) !== JSON.stringify(z)) f.push('2 neutral+central throwParams differ flag on/off ' + n + ' ' + JSON.stringify([a, z]));
    const z2 = await tpOf(off.p, { st, pos: 0 }); if (JSON.stringify(z) !== JSON.stringify(z2)) f.push('2 flag off: grip must not change throwParams ' + n);
    const z3 = await tpOf(off.p, { st, pos: .5, barrel: 'power', setup: { shaft: 'carbon', flight: 'slim', point: 'gold' }, gear: { case: 1 } }); if (JSON.stringify(z) !== JSON.stringify(z3)) f.push('2 flag off S4: kit must not change throwParams ' + n);
    out['neutral_' + n] = a;
  }
  // ---------- sim ----------
  const sim = (p, cfgs) => p.evaluate(({ cfgs, SNAP }) => {
    const snap = eval(SNAP); let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; const realRand = Math.random; Math.random = rnd;
    const res = [];
    for (const c of cfgs) { const tp = snap(c); let pts = 0, t20 = 0, perf = 0, rad = 0, n = 10000; seed = 12345;
      const T = targetPoint('T20'); S.aim = { x: T.x, y: T.y };
      for (let i = 0; i < n; i++) { const th = gauss() * tp.w * c.sy / 1000; const A = tp.A; const dx = A * Math.sin(th), dy = .55 * A * Math.sin(2 * th);
        const lock = { x: T.x + dx + gauss() * tp.tr * .6, y: T.y + dy + gauss() * tp.tr * .6 }; const dt = gauss() * c.sd; const r = landFrom(lock, tp, dt); const h = scoreAt(r.x, r.y);
        pts += h.v || 0; if (h.label === 'T20') t20++; if (Math.abs(dt) <= tp.P) perf++; rad += Math.hypot(r.x - T.x, r.y - T.y); }
      res.push({ k: c.k, skill: c.skill, ppd: +(pts / n).toFixed(3), t20: +(100 * t20 / n).toFixed(2), perf: +(100 * perf / n).toFixed(2), rad: +(rad / n).toFixed(2), tp: { A: tp.A, w: tp.w, tr: tp.tr, P: tp.P, s0: tp.s0, D: tp.D } }); }
    Math.random = realRand; return res; }, { cfgs, SNAP });
  const mk = (k, skill, extra) => Object.assign({ k, skill, st: SKILL[skill].st, sd: SKILL[skill].sd, sy: SKILL[skill].sy }, extra);
  const run = async (name, defs) => { const cfgs = []; for (const [k, ex] of defs) for (const s of Object.keys(SKILL)) cfgs.push(mk(k, s, ex)); const r = await sim(on.p, cfgs);
    const t = {}; for (const x of r) { (t[x.k] = t[x.k] || {})[x.skill] = x; } out[name] = t; return t; };
  // grips (neutral kit)
  const G = await run('grips', GRIPS.map(g => ['grip' + g, { pos: g }]));
  // shaft / flight / point at the starter barrel, central grip
  const base = { barrel: 'assassin' };
  const KITS = [['base', {}], ['short', { setup: { shaft: 'short' } }], ['long', { setup: { shaft: 'long' } }], ['carbon', { setup: { shaft: 'carbon' } }], ['spin', { setup: { shaft: 'spin' } }],
    ['slim', { setup: { flight: 'slim' } }], ['kite', { setup: { flight: 'kite' } }], ['pear', { setup: { flight: 'pear' } }], ['pt-gold', { setup: { point: 'gold' } }], ['case', { gear: { case: 1 } }]];
  const K = await run('parts', KITS.map(([k, e]) => ['kit-' + k, Object.assign({}, base, e)]));
  // barrel ladder (stock shaft/flight/point)
  const BAR = ['assassin', 'neutron', 'supergrip', 'razor', 'vapor8', 'zen', 'mvg', 'asp', 'littler', 'power', 'iceman'];
  const BL = await run('barrels', BAR.map(k => ['barrel-' + k, { barrel: k }]));
  // grip x best part combos (does any single combo win everywhere?)
  const combo = []; for (const g of GRIPS) for (const [k, e] of [['slim', { setup: { flight: 'slim' } }], ['long', { setup: { shaft: 'long' } }], ['kite', { setup: { flight: 'kite' } }], ['short', { setup: { shaft: 'short' } }]]) combo.push([`${k}@${g}`, Object.assign({ pos: g }, e)]);
  const T = await run('tradeoffs', [['base', {}], ['short', { setup: { shaft: 'short' } }], ['long', { setup: { shaft: 'long' } }], ['spin', { setup: { shaft: 'spin' } }], ['slim', { setup: { flight: 'slim' } }], ['kite', { setup: { flight: 'kite' } }], ['pear', { setup: { flight: 'pear' } }]]);
  const C = await run('combos', combo.concat([['base@.5', {}]]));
  // dominance: an option dominates if its ppd beats every other option in all three profiles
  const dom = (t, label) => { const keys = Object.keys(t); const win = {}; for (const s of Object.keys(SKILL)) { const best = keys.reduce((a, k) => t[k][s].ppd > t[a][s].ppd ? k : a, keys[0]); win[s] = best; }
    out['best_' + label] = win; const u = new Set(Object.values(win)); if (u.size === 1 && label !== 'barrels' && label !== 'parts_all') f.push('3 ' + label + ': ' + [...u][0] + ' wins in every profile'); };
  dom(G, 'grips'); dom(T, 'tradeoffs'); dom(C, 'combos'); dom(K, 'parts_all'); dom(BL, 'barrels');
  // ---------- (3) AI unchanged: AI dart never reads throwParams; sigma is per-opponent ----------
  out.ai = await on.p.evaluate(() => { const src = aiDart.toString(); const o = { reads: /throwParams|kitPts|gripG|TOPS_GRIP/.test(src) };
    const th = S.p[1]; const s0 = th.sigma * aiSigMult(th); save.grip = { pos: 1, spread: 'mid' }; save.barrel = 'power'; save.setup = { shaft: 'carbon', flight: 'slim', point: 'gold' }; const s1 = th.sigma * aiSigMult(th); o.same = s0 === s1; o.s = s0; return o; });
  if (out.ai.reads) f.push('3 aiDart reads kit/grip'); if (!out.ai.same) f.push('3 AI sigma changed with the kit');
  // AI-turn throwParams (me.ai) must be untouched by grip: S.cur=1
  out.aiTp = await on.p.evaluate(() => { S.cur = 1; save.grip = { pos: 1 }; let a; try { a = JSON.stringify(throwParams()); } catch (e) { a = 'err'; } save.grip = { pos: .5 }; let z; try { z = JSON.stringify(throwParams()); } catch (e) { z = 'err'; } S.cur = 0; return a === z; });
  if (!out.aiTp) f.push('3 grip changed throwParams on an AI turn');
  // ---------- (4) preview == flight: perfectWin and the lock tp come from throwParams ----------
  out.prev = await on.p.evaluate(() => { save.grip = { pos: 1 }; save.setup = { shaft: 'long', flight: 'slim', point: 'gold' }; S.cur = 0; S.barrel = barrel(); const tp = throwParams(); return { pw: perfectWin(), P: tp.P / 1000 }; });
  if (Math.abs(out.prev.pw - out.prev.P) > 1e-9) f.push('4 perfectWin != throwParams().P ' + JSON.stringify(out.prev));
  // ---------- (5) three example setups ----------
  const EX = [['Starter, central grip', { st: 45 }], ['Power setup: carbon + slim + gold + case, grip rear', { barrel: 'power', setup: { shaft: 'carbon', flight: 'slim', point: 'gold' }, gear: { case: 1 }, pos: 1, st: 45 }], ['Light kite + long shaft, grip front', { setup: { shaft: 'long', flight: 'kite' }, pos: 0, st: 45 }]];
  out.examples = {}; for (const [n, s] of EX) out.examples[n] = { on: await tpOf(on.p, s), kitPts: await on.p.evaluate(() => TOPS_kitPts()) };
  out.examples.neutral = await tpOf(on.p, { st: 45 });
  if (on.errs.length || off.errs.length) f.push('page errors ' + JSON.stringify([on.errs, off.errs].flat().slice(0, 3)));
  console.log(JSON.stringify(out, null, 1)); await b.close(); if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('PASS');
})().catch(e => { console.error(e); process.exit(2); });
