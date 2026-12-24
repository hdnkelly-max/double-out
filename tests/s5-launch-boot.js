// Season 5 launch (first written for Season 4): the first-open Season 4 dress (src's tc/s4boot.html, in the page head) follows the launch's one decision (tc/launch.js, now
// just before it in the head), not ?s4 / tops_s4 on its own. Local Postgres harness (no server calls needed).
//   normal build (launch off): exactly today's rule: ?s4=1 dresses, a plain open doesn't
//   production (LAUNCH_ON): a plain open, an old tops_s4='0' and ?s4=1 all dress as Season 4 from the first frame; ?s4=0 (the archive) doesn't
//   maintenance build: never dressed, whatever the address or the saved key
// usage: TOPS_PG=postgres://... node tests/s5-launch-boot.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'bt'); const { ok } = H; const out = {};
  try {
    const p = await H.open('normal', '');
    const look = async (page, qs, key) => { if (key != null) await p.evaluate(k => { try { localStorage.setItem('tops_s4', k); } catch (e) {} }, key); else await p.evaluate(() => { try { localStorage.removeItem('tops_s4'); sessionStorage.removeItem('tops_s4'); } catch (e) {} });
      await H.goto(p, page, qs); return p.evaluate(() => ({ s4class: document.documentElement.classList.contains('s4'), boot: !!window.TOPS_S4BOOT, launch: window.TOPS_LAUNCH ? { s4: TOPS_LAUNCH.s4, maint: TOPS_LAUNCH.maint } : null, order: (() => { const h = document.documentElement.outerHTML; return h.indexOf('const LAUNCH_ON') < h.indexOf('TOPS_S4BOOT=1') ? 'launch-first' : 'boot-first'; })() })); };
    out.n1 = await look('normal', '?s4=1'); out.n0 = await look('normal', '', null);
    ok(out.n1.s4class && !out.n0.s4class && out.n0.launch === null, 'launch off: today\'s rule (?s4=1 dresses, a plain open doesn\'t)', [out.n1, out.n0]);
    out.p = await look('prod', '', null); out.pOld = await look('prod', '', '0'); out.p1 = await look('prod', '?s4=1', null); out.pa = await look('prod', '?s4=0', '1');
    ok(out.p.s4class && out.pOld.s4class && out.p1.s4class && out.p.order === 'launch-first', 'launch on: a plain open, an old tops_s4=0 and ?s4=1 are all Season 4 from the first frame', [out.p, out.pOld, out.p1]);
    ok(!out.pa.s4class && out.pa.launch && out.pa.launch.s4 === false, 'launch on, ?s4=0: the archive is not dressed as Season 4 (even with a saved tops_s4=1)', out.pa);
    for (const [qs, key] of [['', null], ['?s4=1', '1'], ['?s4launch=1', '1']]) { const m = await look('maint', qs, key); ok(!m.s4class && m.launch && m.launch.maint, 'maintenance build ' + (qs || '(plain)') + ': never dressed as Season 4', m); }
  } catch (e) { return H.crash(e); }
  return H.done('the first-open dress follows the launch decision: off = today\'s rule; on = Season 4 for a plain open, an old key or ?s4=1, the archive for ?s4=0; the maintenance build never');
})();
