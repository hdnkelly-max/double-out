// Drought consolation on the REAL page (doc 151). tests/s4-drought.js covers the model; this plays 20 lost Pub matches through the page's own
// match-end path (TOPS_S3._playNow, careerAfterMatch, s3MatchXP) with ?drought=1 and checks what a player would get.
//   on:  the rough player (loses every match) gets a flight at matches 11, 16 and 20 (the dry run), never an owned colour, longest quiet run <= 2, nothing else changes
//   off: plain page (no flag): no consolation, the counter is never written, the same 20 matches give the same level and XP as flag on minus the 3 flights
//   reload: counter and cap survive a save round trip
// usage: node tests/s4-drought-page.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const url = 'file://' + dir + '/index.html';
async function twenty(b, q) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '?s3=1&s4=1'); await p.waitForTimeout(800); await p.evaluate(() => localStorage.clear()); await p.goto(url + '?s3=1&s4=1' + q); await p.waitForTimeout(4500);
  const r = await p.evaluate(() => { const o = { rows: [] }; try {
    save.authSeen = true; save.lessonDone = true; $('login').hidden = true; V.walkOn = () => {}; newCareer(); TOPS_S3.view();
    for (let m = 1; m <= 20; m++) { const c = career(); if (!c.circuit.live) { c.bank = Math.max(c.bank, 60); TOPS_S3.book(TOPS_CIRCUIT.calendar(c.circuit).filter(e => !e.invite)[0].id); }
      TOPS_S3._playNow(); const v = C3.V3(); S.won = false; S.p[0].pts = 120; S.p[0].darts = 18; S.p[0].legs = 0; careerAfterMatch(); S.done = true; const x = S.s3xp || {};
      o.rows.push({ m, lv: v.lv, ups: (x.ups || []).length, consol: x.consol ? { v: x.consol.v, n: x.consol.n, why: x.consol.why } : null, dry: v.dry | 0, dryN: v.dryN | 0, unl: (v.unl || []).length }); }
    const v = C3.V3(); o.end = { lv: v.lv, xp: v.xp, dry: v.dry, dryN: v.dryN, fl: (v.unl || []).filter(u => u.drought).map(u => u.v), allFl: (v.unl || []).filter(u => u.k === 'flight').map(u => u.v) };
    persist(); o.saved = JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || 'null'); } catch (e) { o.err = String(e.stack || e).slice(0, 500); } return o; });
  // a literal page reload: the counter and cap come back from the saved career, and 6 more lost matches pay nothing (cap 3 reached) while the level keeps counting
  if (!r.err) { await p.reload(); await p.waitForTimeout(5000);
    r.reload = await p.evaluate(() => { const o = {}; try { save.authSeen = true; save.lessonDone = true; try { $('login').hidden = true; } catch (e) {} V.walkOn = () => {}; const v = C3.V3(); o.back = { dry: v.dry | 0, dryN: v.dryN | 0, lv: v.lv, fl: (v.unl || []).filter(u => u.drought).length }; TOPS_S3.view(); o.more = [];
      for (let m = 1; m <= 6; m++) { const c = career(); if (!c.circuit.live) { c.bank = Math.max(c.bank, 60); TOPS_S3.book(TOPS_CIRCUIT.calendar(c.circuit).filter(e => !e.invite)[0].id); } TOPS_S3._playNow(); S.won = false; S.p[0].pts = 120; S.p[0].darts = 18; S.p[0].legs = 0; careerAfterMatch(); S.done = true; o.more.push(!!(S.s3xp && S.s3xp.consol)); }
      const w = C3.V3(); o.end = { dry: w.dry | 0, dryN: w.dryN | 0, fl: (w.unl || []).filter(u => u.drought).length }; } catch (e) { o.err = String(e.stack || e).slice(0, 400); } return o; }); }
  r.errs = errs; await p.close(); return r; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] }); const f = [];
  const on = await twenty(b, '&drought=1'), off = await twenty(b, '');
  if (on.err) f.push('flag on crashed: ' + on.err); if (off.err) f.push('flag off crashed: ' + off.err);
  if (!on.err) {
    const cons = on.rows.filter(r => r.consol).map(r => r.m); if (JSON.stringify(cons) !== JSON.stringify([11, 16, 20])) f.push('flag on: consolation matches ' + JSON.stringify(cons) + ', the dry run says [11,16,20]');
    on.rows.filter(r => r.consol).forEach(r => { if (r.consol.why !== 'Flight unlocked.' || !/^#[0-9a-f]{6}$/i.test(r.consol.v) || !r.consol.n) f.push('consolation record at ' + r.m + ': ' + JSON.stringify(r.consol)); });
    let run = 0, worst = 0; on.rows.forEach(r => { if (r.ups || r.consol) run = 0; else { run++; worst = Math.max(worst, run); } }); if (worst > 2) f.push('longest quiet run with the flag on is ' + worst + ', expected <= 2');
    if (on.end.dryN !== 3) f.push('cap: dryN ' + on.end.dryN); if (new Set(on.end.fl).size !== on.end.fl.length || on.end.allFl.length !== new Set(on.end.allFl).size) f.push('a flight colour was paid twice: ' + JSON.stringify(on.end));
    if (!on.saved || !on.saved.career || !on.saved.career.v3 || on.saved.career.v3.dryN !== 3) f.push('the counter and cap are not in the saved career: ' + JSON.stringify(on.saved && on.saved.career && on.saved.career.v3 && { dry: on.saved.career.v3.dry, dryN: on.saved.career.v3.dryN })); }
  if (!on.err && !on.reload) f.push('the reload step did not run');
  if (on.reload) { const rl = on.reload; if (rl.err) f.push('reload crashed: ' + rl.err); else {
    if (rl.back.dryN !== 3 || rl.back.fl !== 3 || rl.back.dry !== on.end.dry) f.push('after a page reload the counter or cap changed: ' + JSON.stringify(rl.back) + ' vs ' + JSON.stringify({ dry: on.end.dry, dryN: on.end.dryN }));
    if (rl.more.some(Boolean) || rl.end.dryN !== 3 || rl.end.fl !== 3) f.push('after a reload a 4th consolation was paid ' + JSON.stringify(rl)); } }
  if (!off.err) {
    if (off.rows.some(r => r.consol)) f.push('flag off: a consolation was paid'); if (off.rows.some(r => r.dry || r.dryN)) f.push('flag off: the counter was written'); if (off.end.fl.length) f.push('flag off: drought flights in the save'); }
  if (!on.err && !off.err) { if (on.end.lv !== off.end.lv || on.end.xp !== off.end.xp) f.push('the consolation changed level or XP: on ' + on.end.lv + '/' + on.end.xp + ' off ' + off.end.lv + '/' + off.end.xp);
    const a = on.rows.filter(r => !r.consol).map(r => r.ups).join(), c = off.rows.filter((r, i) => !on.rows[i].consol).map(r => r.ups).join(); if (a !== c) f.push('level-up moments differ between on and off'); }
  [on, off].forEach((x, i) => { if (x.errs && x.errs.length) f.push((i ? 'off' : 'on') + ' page errors: ' + x.errs.slice(0, 2).join(' | ')); });
  await b.close(); if (f.length) { console.log('s4-drought-page FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-drought-page PASS');
})().catch(e => { console.log('s4-drought-page FAIL crash ' + e.message); process.exit(1); });
