// S4 kit stat-neutral (?s4=1, Producer 29 Nov 20:04): kit and darts are looks only, with no effect on the throw or the win chance, and the
// shop says so plainly.
//   1 the throw: in a live career match, the starter kit and the best kit money can buy (Phil Taylor Power 26g, carbon shaft, slim flight,
//     gold point, pro case, 5 coaching sessions, practice board) give byte-identical throw numbers: throwParams() (sway amplitude, window,
//     pull, tremor), currentSigma() at three pull points, perfectWin(), swayMult, tolMult, compEff, kit stat points. The barrel you hold
//     keeps its name and look (barrel().id / .n).
//   1b the same in a practice session (outside the career).
//   2 the practice board: a throw with the board grows your arm exactly as much as a throw without it.
//   3 the shop (new look, 390 px): the Darts page says what a dart changes (how you look, nothing else) with no stat comparison; the copy
//     has no spread / window / sway / stat claims; Setup & gear says "Looks only"; coaching and the practice board aren't sold.
//   4 flag off (?s4=0): exactly as before (the Power barrel's own physics, the gold point's spread, coaching's composure, the old copy).
// usage: node tests/s4-kit-neutral.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = async s4 => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=' + s4); await p.waitForFunction(() => window.TOPS_S3 && typeof barrel === 'function', null, { timeout: 180000 }); await p.waitForTimeout(800); return { p, errs }; };
  const KIT = { starter: { barrel: 'assassin', setup: { shaft: 'med', flight: 'standard', point: 'std' }, gear: {} },
    best: { barrel: 'power', setup: { shaft: 'carbon', flight: 'slim', point: 'gold' }, gear: { case: 1, coach: 5, board: 1 } } };
  const measure = (p, kits) => p.evaluate(KIT => { const r = {};
    for (const [k, v] of Object.entries(KIT)) { save.barrel = v.barrel; save.owned = Object.values(KIT).map(x => x.barrel); save.setup = Object.assign({}, v.setup); save.gear = Object.assign({}, v.gear);
      const bb = barrel(); const o = { id: bb.id, n: bb.n, phys: [bb.base, bb.tol, bb.sway], mult: [setupBaseMult(), setupTolMult(), setupSwayMult()], sway: swayMult(), swayRaw: swayMultRaw(), tol: tolMult(), comp: compEff(), kit: window.TOPS_kitPts ? TOPS_kitPts() : null };
      if (S && !S.done) { S.barrel = barrel(); S.aim = { x: 0, y: -103 }; S.myForm = 0; S.over = false; const sig = []; for (const pl of [SWEET - .2, SWEET, SWEET + .15]) { S.pull = pl; sig.push(+currentSigma().toFixed(6)); } S.pull = 0;
        const tp = throwParams(); o.tp = JSON.stringify(Object.fromEntries(Object.entries(tp).filter(([, x]) => typeof x === 'number').map(([a, x]) => [a, +x.toFixed(6)]))); o.sig = sig; o.pw = +perfectWin().toFixed(6); }
      r[k] = o; } return r; }, kits);
  // ---- S4 on ----
  { const { p, errs } = await page(1);
    out.on = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const c = career(); c.bank = 500; c.circuit.week = 2; c.circuit.level = 0; persist();
      const cal = TOPS_S3.view().calendar.map(e => e.id); const id = cal.find(x => /^pub_/.test(x) && !/killer|cricket/.test(x)) || cal[0]; const r = TOPS_S3.book(id); if (r.ok) TOPS_S3._playNow(); return { id, ok: r.ok, neutral: window.TOPS_KIT_NEUTRAL }; });
    await p.waitForFunction(() => S && S.bull, null, { timeout: 30000 }).catch(() => {});
    await p.evaluate(() => { if (S && S.bull) { S.bull = null; S.cur = 0; S.legStarter = 0; startTurn(); } const it = document.getElementById('intro'); if (it) it.classList.remove('show'); });   // skip the bull-up: you throw first
    await p.waitForTimeout(500);
    out.m = await measure(p, KIT); const a = out.m.starter, z = out.m.best;
    if (!out.on.neutral || !out.on.ok) f.push('1 S4 kit-neutral not installed / no match ' + JSON.stringify(out.on));
    if (z.id !== 'power' || !/Phil Taylor/.test(z.n)) f.push('1 the barrel keeps its own name and look ' + JSON.stringify([z.id, z.n]));
    for (const k of ['phys', 'mult', 'sway', 'swayRaw', 'tol', 'comp', 'kit', 'tp', 'sig', 'pw']) if (JSON.stringify(a[k]) !== JSON.stringify(z[k])) f.push(`1 ${k}: starter and best kit throw differently ` + JSON.stringify([a[k], z[k]]));
    if (!a.tp || !a.sig) f.push('1 no live match to measure the throw in');
    if (JSON.stringify(a.phys) !== '[5.6,1,1.25]' || JSON.stringify(a.mult) !== '[1,1,1]') f.push('1 the neutral kit is the starter set (5.6 / 1.0 / 1.25, multipliers 1) ' + JSON.stringify(a));
    // 2 the practice board: one throw with it, one without, the same arm growth
    const one = board => p.evaluate(board => { save.gear = board ? { board: 1 } : {}; save.arm = 2; S.busy = false; S.cur = 0; S.dart = 1; S.pulling = true; S.pull = SWEET; S.pullSrc = null; release(null, 'auto'); return +(save.arm - 2).toFixed(8); }, board);
    out.arm = [await one(false)]; await p.waitForTimeout(2500); out.arm.push(await one(true)); await p.waitForTimeout(500);
    if (!(out.arm[0] > 0) || out.arm[0] !== out.arm[1]) f.push('2 the practice board grows the arm like any throw ' + JSON.stringify(out.arm));
    if (errs.length) f.push('page errors (S4 match) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  // 1b outside the career: a practice session (ChatGPT P2): the same equivalence
  { const { p, errs } = await page(1);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; newCareer(); persist(); playPractice(); });
    await p.waitForTimeout(5000); await p.evaluate(() => { if (S && S.bull) { S.bull = null; S.cur = 0; startTurn(); } const it = document.getElementById('intro'); if (it) it.classList.remove('show'); });
    out.pr = await measure(p, KIT); const a = out.pr.starter, z = out.pr.best;
    if (!a.tp) f.push('1b no practice session to measure');
    for (const k of ['phys', 'mult', 'sway', 'swayRaw', 'tol', 'comp', 'tp', 'sig', 'pw']) if (JSON.stringify(a[k]) !== JSON.stringify(z[k])) f.push(`1b practice ${k}: starter and best kit throw differently ` + JSON.stringify([a[k], z[k]]));
    if (errs.length) f.push('page errors (practice) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  // 3 the shop (a fresh page, no match)
  { const { p, errs } = await page(1);
    out.shop = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; newCareer(); career().bank = 900; persist();
      showHub('play'); await w(600); const q = s => document.querySelector(s); const t = () => (q('#rbApp') || {}).innerText || '';
      const tab = q('#rbTabs [data-t="shop"]'); if (!tab) return { err: 'no rb shop tab' }; tab.click(); await w(300); const d = q('#rbApp [data-sub="darts"]'); if (d) d.click(); await w(300);
      const th = q('#rbApp [data-bid="corexl"]'); if (th) th.click(); await w(300); const darts = t(); const eqb = q('#rbApp [data-bid="assassin"]'); if (eqb) eqb.click(); await w(300); const dartsEq = t();
      q('#rbApp [data-sub="setup"]').click(); await w(300); const setTop = t(); const acc = {}; for (const k of ['shaft', 'flight', 'point', 'gear']) { const x = q(`#rbApp [data-acc="${k}"]`); if (x) { x.click(); await w(250); acc[k] = t(); } }
      return { darts, dartsEq, setTop, acc, gearIds: [...document.querySelectorAll('#rbApp [data-gear]')].map(x => x.dataset.gear) }; });
    const S3 = out.shop; if (S3.err) f.push('3 ' + S3.err);
    else { /* Q&D 30 Nov: with Engine's S4 hub Shop (rb/s4hub.js, piece 3) the Darts view is redesigned and says 'LOOKS ONLY · Every set throws the same'; either looks-only copy passes, and a stat comparison still fails */
      const HUBLO = /LOOKS ONLY[\s\S]{0,80}Every set throws the same/i;
      if (!(HUBLO.test(S3.darts) || (/What it changes/i.test(S3.darts) && /How you look on the oche\. Nothing else: every dart throws the same/.test(S3.darts))) || /Stat points|vs your/.test(S3.darts)) f.push('3 Darts: what a dart changes, no stat comparison ' + S3.darts.slice(0, 600));
      if (!(/This is the dart on your oche/.test(S3.dartsEq) || HUBLO.test(S3.dartsEq)) || /Stat points|vs your/.test(S3.dartsEq)) f.push('3 Darts, equipped: looks-only copy ' + S3.dartsEq.slice(0, 300));
      if (!/Looks only\. Every dart throws the same/.test(S3.setTop)) f.push('3 Setup & gear: "Looks only" up top ' + S3.setTop.slice(0, 400));
      const all = [S3.darts, S3.setTop].concat(Object.values(S3.acc)).join('\n');
      const bad = all.match(/[Ss]pread\s*[−-]|window \+|[Ss]way\s*[−-]|[Ss]way down|composure|[Aa]rm grows|[Ff]orgiving|[Tt]ighter groups|[Ll]ess sway|[Ff]ewer deflections|Stat points|[Ll]oves the treble|[Ss]tacks well|bounce-outs rarer/g);
      if (bad) f.push('3 the shop still claims kit changes the throw ' + JSON.stringify([...new Set(bad)]));
      if (S3.gearIds.includes('coach') || S3.gearIds.includes('board') || !S3.gearIds.includes('case')) f.push('3 coaching and the practice board are not sold; the case and shirt are ' + JSON.stringify(S3.gearIds)); }
    if (errs.length) f.push('page errors (S4 shop) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  // ---- S4 off: exactly as before ----
  { const { p, errs } = await page(0);
    out.off = await p.evaluate(() => { save.barrel = 'power'; save.setup = { shaft: 'carbon', flight: 'slim', point: 'gold' }; save.gear = { case: 1, coach: 5 }; const bb = barrel();
      return { neutral: !!window.TOPS_KIT_NEUTRAL, phys: [bb.base, bb.tol, bb.sway], base: setupBaseMult(), comp: compEff(), sway: swayMult() }; });
    if (out.off.neutral || out.off.phys.join() !== '3.8,1.15,0.65' || !(out.off.base < 1) || !(out.off.comp >= 2) || !(out.off.sway < 1)) f.push('4 flag off: kit physics exactly as before ' + JSON.stringify(out.off));
    if (errs.length) f.push('page errors (off) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  await b.close();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: S4 kit is looks only: starter vs best kit give identical throw numbers in a live match (throwParams, sigma at 3 pulls, perfect window, sway, tolerance, composure, kit points), the barrel keeps its name/look, the practice board grows the arm like any throw, the shop says looks only with no stat claims and sells no stat-only gear; flag off unchanged');
  console.log(JSON.stringify({ starter: out.m && out.m.starter && { tp: out.m.starter.tp, sig: out.m.starter.sig }, arm: out.arm, gear: out.shop && out.shop.gearIds, off: out.off }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
