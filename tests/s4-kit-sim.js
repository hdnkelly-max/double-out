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
    save.grip={pos:set.pos==null?.5:set.pos,spread:'mid'}; const v=save.st2.v; S.kitSnap=null; S.adren=0; S.calm=0; for(const k of ['sc','fi','ct','rh','co'])v[k]=(set.stats&&set.stats[k]!=null)?set.stats[k]:set.st; S.barrel=barrel(); S.aim={x:0,y:-103}; S.myForm=0; S.over=false; S.cur=0; const tp=throwParams(); const o={}; for(const k in tp)if(typeof tp[k]==='number')o[k]=+tp[k].toFixed(6); return o; }`;
  // ---------- flag ON ----------
  const on = await page('&s4kit=1'); const off = await page('&s4kit=0');
  const tpOf = async (p, set) => { let prev = null, cur = null; for (let i = 0; i < 12; i++) { cur = JSON.stringify(await p.evaluate(`(${SNAP})(${JSON.stringify(set)})`)); if (cur === prev) break; prev = cur; await p.waitForTimeout(400); } return JSON.parse(cur); };   // the match opens with a short settling transient (nerves), so wait for two equal reads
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
  // ---------- doubles, checkouts, full 501 legs, mixed stat profiles ----------
  const MIX = { scorer: { sc: 70, fi: 30, ct: 40, rh: 40 }, finisher: { sc: 30, fi: 70, ct: 40, rh: 40 }, steady: { sc: 40, fi: 40, ct: 70, rh: 30 }, rhythm: { sc: 40, fi: 40, ct: 30, rh: 70 } };
  const PROF = Object.assign({}, Object.fromEntries(Object.entries(SKILL).map(([k, v]) => [k, { stats: { sc: v.st, fi: v.st, ct: v.st, rh: v.st, co: v.st }, sd: v.sd, sy: v.sy }])), Object.fromEntries(Object.entries(MIX).map(([k, v]) => [k, { stats: Object.assign({ co: 40 }, v), sd: 22, sy: 60 }])));
  const legs = (p, cfgs, nLegs) => p.evaluate(({ cfgs, SNAP, nLegs }) => {
    const snap = eval(SNAP); let seed = 777; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; const realRand = Math.random; Math.random = rnd; const res = [];
    for (const c of cfgs) { snap(Object.assign({}, c, { st: 40 })); seed = 4242; let darts = 0, won = 0, dtry = 0, dhit = 0, ctry = 0, cwin = 0, d16 = 0, d20 = 0, nd = 4000;
      const throwAt = (lbl) => { const T = targetPoint(lbl); S.aim = { x: T.x, y: T.y }; S.cur = 0; const tp = throwParams(); const th = gauss() * tp.w * c.sy / 1000; const lock = { x: T.x + tp.A * Math.sin(th) + gauss() * tp.tr * .6, y: T.y + .55 * tp.A * Math.sin(2 * th) + gauss() * tp.tr * .6 }; const r = landFrom(lock, tp, gauss() * c.sd); return scoreAt(r.x, r.y); };
      for (let i = 0; i < nd; i++) { const h = throwAt(i % 2 ? 'D16' : 'D20'); if (h.dbl) { if (i % 2) d16++; else d20++; } }
      for (let l = 0; l < nLegs; l++) { let rem = 501, n = 0; while (rem > 0 && n < 150) { const start = rem; for (let d = 3; d >= 1; d--) { S.p[0].score = rem; const lbl = aimFor(rem, d); const isFin = rem <= 170 && rem >= 2; const h = throwAt(lbl); n++; const out = (h.dbl || h.label === 'BULL'); const nr = rem - (h.v || 0); if (isFin && /^D|BULL/.test(lbl)) { dtry++; if (nr === 0 && out) dhit++; }
          if (nr < 0 || nr === 1 || (nr === 0 && !out)) { rem = start; break; } rem = nr; if (rem === 0) break; } if (rem === 0) break; } darts += n; if (rem === 0) won++; }
      res.push({ k: c.k, prof: c.prof, avg3: +(won ? 501 * 3 / (darts / won) : 0).toFixed(2), darts: +(darts / nLegs).toFixed(2), dtry, finishPct: +(100 * dhit / Math.max(1, dtry)).toFixed(2), d16: +(100 * d16 / (nd / 2)).toFixed(1), d20: +(100 * d20 / (nd / 2)).toFixed(1) }); }
    Math.random = realRand; return res; }, { cfgs, SNAP, nLegs });
  const legRun = async (name, defs) => { const cfgs = []; for (const [k, ex] of defs) for (const [pn, pv] of Object.entries(PROF)) cfgs.push(Object.assign({ k, prof: pn, stats: pv.stats, sd: pv.sd, sy: pv.sy }, ex)); const r = await legs(on.p, cfgs, 1000); const t = {}; for (const x of r) (t[x.k] = t[x.k] || {})[x.prof] = x; out[name] = t; return t; };
  const LG = await legRun('legs_grips', GRIPS.map(g => ['grip' + g, { pos: g }]));
  const LT = await legRun('legs_parts', [['base', {}], ['short', { setup: { shaft: 'short' } }], ['long', { setup: { shaft: 'long' } }], ['carbon', { setup: { shaft: 'carbon' } }], ['spin', { setup: { shaft: 'spin' } }], ['slim', { setup: { flight: 'slim' } }], ['kite', { setup: { flight: 'kite' } }], ['pear', { setup: { flight: 'pear' } }], ['gold', { setup: { point: 'gold' } }], ['case', { gear: { case: 1 } }], ['power', { barrel: 'power' }], ['razor', { barrel: 'razor' }], ['iceman', { barrel: 'iceman' }]]);
  const legDom = (t, label) => { const keys = Object.keys(t), pr = Object.keys(PROF); const win = {}; for (const q of pr) win[q] = keys.reduce((a, k) => t[k][q].avg3 > t[a][q].avg3 ? k : a, keys[0]); out['legbest_' + label] = win; if (new Set(Object.values(win)).size === 1) f.push('4 legs ' + label + ': ' + Object.values(win)[0] + ' wins every profile'); };
  legDom(LG, 'grips'); legDom(LT, 'parts');
  // no purchasable performance: case/gold/carbon/barrels never beat the base kit by more than noise in the mean over all profiles
  const meanAvg = k => Object.values(LT[k]).reduce((a, x) => a + x.avg3, 0) / Object.keys(PROF).length; out.legMeanVsBase = Object.fromEntries(Object.keys(LT).map(k => [k, +(meanAvg(k) - meanAvg('base')).toFixed(2)]));
  for (const k of ['case', 'gold', 'carbon', 'power', 'razor', 'iceman']) if (out.legMeanVsBase[k] > 1.0) f.push('5 ' + k + ' buys performance: mean 3-dart avg +' + out.legMeanVsBase[k]);
  // case cosmetic, barrel net zero, snapshot, human check
  out.checks = await on.p.evaluate(`(() => { const o = {}; const sn = ${SNAP};
    sn({ st: 45, gear: { case: 1 } }); o.caseCt = TOPS_kitPts().ct;
    for (const b of ['power', 'razor', 'iceman']) { sn({ st: 45, barrel: b }); const k = TOPS_kitPts(); o['sum_' + b] = k.sc + k.fi + k.ct + k.rh; o['k_' + b] = [k.sc, k.fi, k.ct, k.rh]; }
    // snapshot: change the loadout and grip mid-match, the throw must not move
    sn({ st: 45, barrel: 'power', setup: { shaft: 'carbon', flight: 'slim', point: 'gold' }, pos: 1 }); const a = JSON.stringify(throwParams());
    save.barrel = 'assassin'; save.setup = { shaft: 'long', flight: 'kite', point: 'std' }; save.grip = { pos: 0 }; const b2 = JSON.stringify(throwParams()); o.snapStable = a === b2;
    // human check
    sn({ st: 45, pos: 1 }); const base = JSON.stringify(throwParams()); S.p[1].ai = true;
    S.cur = 1; S.kitSnap = null; save.grip = { pos: 0 }; const ai1 = JSON.stringify(throwParams()); save.grip = { pos: 1 }; o.aiTurnIgnoresGrip = ai1 === JSON.stringify(throwParams());
    S.cur = 0; const mt = S.mateTurn; S.mateTurn = true; S.kitSnap = null; const m1 = JSON.stringify(throwParams()); save.grip = { pos: .5 }; S.kitSnap = null; o.mateTurnIgnoresGrip = m1 === JSON.stringify(throwParams()); S.mateTurn = mt;
    S.online = true; S.kitSnap = null; save.grip = { pos: 1 }; const on1 = JSON.stringify(throwParams()); save.grip = { pos: .5 }; S.kitSnap = null; o.onlineIgnoresGrip = on1 === JSON.stringify(throwParams()); S.online = false;
    // bad grip values fall back to centre
    for (const bad of [NaN, 'x', -3, 9, null, undefined]) { S.kitSnap = null; save.grip = { pos: bad }; o['bad_' + String(bad)] = TOPS_GRIP.g(); } save.grip = { pos: .5 }; S.kitSnap = null;
    return o; })()`);
  const ck = out.checks; if (ck.caseCt !== 0) f.push('1 case still gives Control ' + ck.caseCt); for (const b of ['power', 'razor', 'iceman']) if (ck['sum_' + b] !== 0) f.push('1 barrel ' + b + ' is not a trade-off: net ' + ck['sum_' + b]);
  if (!ck.snapStable) f.push('3 loadout/grip change mid-match moved the throw'); if (!ck.aiTurnIgnoresGrip) f.push('3 AI turn reads grip'); if (!ck.mateTurnIgnoresGrip) f.push('3 partner turn reads grip'); if (!ck.onlineIgnoresGrip) f.push('3 online reads grip');
  for (const k of Object.keys(ck)) if (/^bad_/.test(k) && ck[k] !== 0 && !(k === 'bad_-3' || k === 'bad_9')) f.push('3 bad grip ' + k + ' -> ' + ck[k]);
  // ---------- combined loadouts: every barrel x shaft x flight x point x grip stack (ChatGPT P1) ----------
  { const BARS = ['assassin', 'power', 'razor'], SH = ['med', 'short', 'long', 'carbon', 'spin'], FLS = ['standard', 'slim', 'kite', 'pear'], PTS = ['std', 'gold'], GR = [0, .5, 1]; const combos = [];
    for (const b of BARS) for (const s of SH) for (const fl of FLS) for (const pt of PTS) for (const g of GR) combos.push({ barrel: b, setup: { shaft: s, flight: fl, point: pt }, pos: g, k: [b, s, fl, pt, g].join('/') });
    const res = {}; for (const [pn, pv] of Object.entries(PROF)) { const cfgs = combos.map(c => Object.assign({}, c, { prof: pn, skill: pn, stats: pv.stats, sd: pv.sd, sy: pv.sy })); res[pn] = await sim(on.p, cfgs); }
    const baseK = 'assassin/med/standard/std/0.5'; const table = {}; let anyDom = null;
    const ks = combos.map(c => c.k); const prof = Object.keys(PROF); const val = (pn, k) => res[pn].find(x => x.k === k).ppd;
    const bestK = {}; for (const pn of prof) { bestK[pn] = ks.reduce((a, k) => val(pn, k) > val(pn, a) ? k : a, ks[0]); }
    const wins = {}; for (const pn of prof) wins[bestK[pn]] = (wins[bestK[pn]] || 0) + 1; out.combined = { n: combos.length, bestPerProfile: bestK, maxGainPct: Object.fromEntries(prof.map(pn => [pn, +(100 * (val(pn, bestK[pn]) / val(pn, baseK) - 1)).toFixed(2)])), worstLossPct: Object.fromEntries(prof.map(pn => [pn, +(100 * (Math.min(...ks.map(k => val(pn, k))) / val(pn, baseK) - 1)).toFixed(2)])) };
    // a combo that is >= base in every profile and beats it by >0.5% in all of them is a dominant stack
    const dom = ks.filter(k => prof.every(pn => val(pn, k) >= val(pn, baseK) * 1.005)); out.combined.dominantStacks = dom; if (dom.length) f.push('6 dominant stacks: ' + dom.slice(0, 5).join(', ')); }
  out.fx = await on.p.evaluate(() => { const F = window.TOPS_KITFX; const miss = []; if (!F) return { miss: ['TOPS_KITFX'] }; for (const x of SHAFTS) if (!F.shaft[x.id]) miss.push('shaft ' + x.id); for (const x of FSHAPES) if (!F.flight[x.id]) miss.push('flight ' + x.id); for (const id of ['std', 'long', 'black', 'gold']) if (!F.point[id]) miss.push('point ' + id); for (const g of ['-1', '-0.5', '0', '0.5', '1']) if (!F.grip[g]) miss.push('grip ' + g); return { miss }; });
  if (out.fx.miss.length) f.push('7 kit effects readout missing ' + out.fx.miss.join(','));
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
