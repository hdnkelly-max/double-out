// S4 Slice 2 (Producer 29 Nov; Hayden: money buys prestige and looks, never stats): behind ?s4=1 kit adds no stat points.
//   1 ?s4=1: kitPts() is all zero with the best barrel, a carbon shaft, slim flights, a gold point, a case and 5 coaches
//   2 ?s4=1: the same effective levels (eff) with the starter kit and the best kit. In a career match the throw reads only these levels:
//     v09's throwParams divides the barrel's sway, the case and the setup's window out and sets the spread from the levels, so kit points were
//     kit's only way in (the Run and multiplayer keep their own rules)
//   3 ?s4=0 (and no flag): exactly 4.32, the same kit still adds its points (so the flag is the only switch)
//   5 ?s4=1: the window scales by level are the S4 ones (1, .7, .45, .45, .5, .6, .6), the near-miss ramp its own (never under .7), tops_tune
//     not read; the Opens field plays 4 harder (70 -> 74) and the Palace 3 (97 -> 100),
//     DPNZ unchanged; off: Season 3's (all 1, ramp from tops_tune / baked) and the Season 3 Palace
//   6 the formats engine (tc/formats.js) is on the page (window.TOPS_FORMATS) only with ?s4=1
//   4 the flag is sticky like ?s3 (localStorage tops_s4) and ?s4=0 turns it off
// usage: node tests/s4-kit.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });   // one context: localStorage carries from page to page (sticky flag)
  // one page, navigated from URL to URL: localStorage for file:// pages in separate renderers syncs late (the sticky check flaked 1 in 3)
  const p = await ctx.newPage(); let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const run = async q => { errs = [];
    await p.goto('file://' + path.join(dir, 'index.html') + q); await p.waitForFunction(() => window.TOPS_ST2_API && window.C3, null, { timeout: 120000 }); await p.waitForTimeout(800);
    const o = await p.evaluate(() => { const o = { flag: !!window.TOPS_S4FLAG, ls: localStorage.getItem('tops_s4') }; try {
      save.authSeen = true; save.lessonDone = true; newCareer(); const A = TOPS_ST2_API;
      const kit = best => { save.barrel = best ? 'power' : 'assassin'; save.setup = best ? { shaft: 'carbon', flight: 'slim', point: 'gold' } : { shaft: 'med', flight: 'standard', point: 'std' };
        save.gear = best ? { case: 1, coach: 5 } : {}; return Object.assign({}, A.kitPts()); };
      o.cheap = kit(false); o.best = kit(true); o.effBest = ['sc', 'fi', 'ct', 'rh', 'co'].map(A.eff);
      kit(false); o.effCheap = ['sc', 'fi', 'ct', 'rh', 'co'].map(A.eff);
      o.tune = [0, 1, 2, 3, 4, 5, 6].map(t => TOPS_TUNE.snap(t).win); o.ramp = [0, 1, 2, 3, 4, 5, 6].map(t => +TOPS_TUNE.snap(t).ramp.toFixed(2)); o.opens = TOPS_OPP_SHIFT(75, 2, true); o.formats = !!window.TOPS_FORMATS; o.tsrc = TOPS_TUNE.snap(0).src; o.circ = !!(career() && career().circuit); o.palace = TOPS_OPP_SHIFT(101, 6, true); o.dpnz = TOPS_OPP_SHIFT(85, 3, true);
    } catch (e) { o.err = String(e.stack || e).slice(0, 300); } return o; });
    o.errs = errs; return o; };
  out.on = await run('?s3=1&s4=1'); out.sticky = await run('?s3=1'); out.off = await run('?s3=1&s4=0'); out.none = await run('?s3=1');
  await b.close();
  const sum = k => Object.values(k || {}).reduce((s, x) => s + Math.abs(x), 0);
  if (out.on.err) f.push('page ' + out.on.err);
  if (!out.on.flag || sum(out.on.best) !== 0 || sum(out.on.cheap) !== 0) f.push('1 ?s4=1 kit adds nothing ' + JSON.stringify(out.on));
  if (JSON.stringify(out.on.effBest) !== JSON.stringify(out.on.effCheap)) f.push('2 ?s4=1 the same levels with any kit ' + JSON.stringify([out.on.effCheap, out.on.effBest]));
  if (!out.sticky.flag) f.push('4 sticky: ?s4=1 stays on');
  if (out.off.flag || out.none.flag || out.off.ls !== '0') f.push('4 ?s4=0 turns it off ' + JSON.stringify([out.off.flag, out.none.flag, out.off.ls]));
  if (!(sum(out.off.best) > sum(out.off.cheap)) || JSON.stringify(out.off.effBest) === JSON.stringify(out.off.effCheap)) f.push('3 off: the best kit still adds points as on 4.32 ' + JSON.stringify([out.off.cheap, out.off.best]));
  if (JSON.stringify(out.on.tune) !== '[1,0.7,0.45,0.45,0.5,0.6,0.6]' || JSON.stringify(out.on.ramp) !== '[20,14,14,14,14,14,28]' || out.on.tsrc !== 's4') f.push('5 S4 window scales ' + JSON.stringify([out.on.tune, out.on.tsrc]));
  if (out.off.tune.some(x => x !== 1) || out.off.tsrc === 's4') f.push('5 off: Season 3 scales ' + JSON.stringify([out.off.tune, out.off.tsrc]));
  if (!out.on.circ || out.on.palace - out.off.palace !== 3 || out.on.dpnz !== out.off.dpnz || out.on.opens - out.off.opens !== 4) f.push('5 Palace field +3, DPNZ the same ' + JSON.stringify({ on: [out.on.palace, out.on.dpnz], off: [out.off.palace, out.off.dpnz], circ: out.on.circ }));
  if (!out.on.formats || out.off.formats || out.none.formats) f.push('6 the formats engine is on the page only with ?s4=1 ' + JSON.stringify([out.on.formats, out.off.formats, out.none.formats]));
  [out.on, out.sticky, out.off, out.none].forEach(x => { if (x.errs.length) f.push('page errors ' + x.errs.slice(0, 2).join(' | ')); });
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: ?s4=1 kit adds no stat points (best kit = starter kit, same levels), window x' + out.on.tune.join('/') + ', Palace field ' + out.off.palace + ' -> ' + out.on.palace + '; ?s4=0 / no flag = 4.32 (best kit adds ' + sum(out.off.best) + ' points)');
  console.log(JSON.stringify(out)); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
