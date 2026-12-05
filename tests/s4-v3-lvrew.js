// Save v3, part 4: the level-reward persist surfaces errors and never pays twice (tc/levelrewards.js, ChatGPT review 95 section D).
// extras() sets career.lvrew and pays that level's working-bee voucher; both live in the career save. persist() swallows storage errors, so extras()
// reads the stored copy back. A save that fails to land is reported (event lvrew_persist_failed + a notice); after a reload the level is paid ONCE.
// usage: node tests/s4-v3-lvrew.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'v3d'); const { ok } = H;
  try {
    const p = await H.open('prod', '');
    const wrap = () => p.evaluate(() => { window.__ev = []; const l0 = TOPS_LOG.log; TOPS_LOG.log = function (k, d) { window.__ev.push([k, d]); return l0.apply(this, arguments); }; }); await wrap();
    const held = () => p.evaluate(() => TOPS_HOME.vouchers(career()).held);
    const pay = () => p.evaluate(() => { const c = career(); const out = TOPS_LVREW.extras(8, 9); return { n: out.length, persisted: out.persisted, lv: c.lvrew, held: TOPS_HOME.vouchers(c).held, stored: (JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || '{}').career || {}).lvrew }; });
    const seed = () => p.evaluate(() => { if (!career()) newCareer(); const c = career(); delete c.lvrew; TOPS_HOME.vouchers(c); const h = (c.home = c.home || {}); h.vouchers = 0; persist(); return TOPS_HOME.vouchers(c).held; });
    ok((await seed()) === 0, 'setup: no vouchers held');
    // storage works: paid once, stored, no event
    let r = await pay(); ok(r.n >= 1 && r.held === 1 && r.lv === 9 && r.stored === 9 && r.persisted !== false, 'a healthy store: level 9 paid once and stored', r);
    ok((await p.evaluate(() => window.__ev.filter(e => e[0] === 'lvrew_persist_failed').length)) === 0, 'no failure event when it stored');
    await H.reload(p); await wrap(); const after = await p.evaluate(() => ({ lv: career().lvrew, held: TOPS_HOME.vouchers(career()).held })); ok(after.lv === 9 && after.held === 1, 'after a reload: still level 9, one voucher', after);
    r = await p.evaluate(() => { TOPS_LVREW.extras(8, 9); return { held: TOPS_HOME.vouchers(career()).held }; }); ok(r.held === 1, 'extras again after the reload pays nothing', r);
    // the store refuses the save: reported, and a reload pays the level once
    await seed(); await p.evaluate(() => { window.__lsFail = new RegExp('^' + TOPS_SAVE_NS.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'); });
    r = await pay(); ok(r.persisted === false && r.lv === 9 && r.stored !== 9, 'the store refuses the save: extras() says it was not persisted (not in the stored copy)', r);
    const evs = await p.evaluate(() => window.__ev.filter(e => e[0] === 'lvrew_persist_failed').map(e => e[1])); ok(evs.length === 1 && evs[0].lvrew === 9, 'the failure is an event (lvrew_persist_failed)', evs);
    ok(await p.evaluate(() => /Progress not saved/.test(document.getElementById('callout').textContent)), 'and the player sees a notice');
    await p.evaluate(() => { window.__lsFail = null; }); await H.reload(p); await wrap();
    const re = await p.evaluate(() => ({ lv: career().lvrew, held: TOPS_HOME.vouchers(career()).held }));
    r = await p.evaluate(() => { TOPS_LVREW.extras(8, 9); return { held: TOPS_HOME.vouchers(career()).held, lv: career().lvrew }; });
    ok(r.held === 1 && r.lv === 9 && re.held <= 1, 'after a reload the unsaved level is paid once, never twice (the voucher and lvrew are in the same save)', { re, r });
  } catch (e) { return H.crash(e); }
  return H.done('career.lvrew: a failed persist is reported, a reload pays the level once');
})();
