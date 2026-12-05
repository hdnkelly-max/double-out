// career.lvrew (the last level whose extras were paid, tc/levelrewards.js extras()) must reach the stored save before a reload; if it only lives
// in memory a reload pays the same level's working-bee voucher again. Reproduces: extras() then a reload without any other save.
// usage: node tests/s4-lvrew-persist.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'lvr'); const { ok } = H;
  try {
    const p = await H.open('prod', '');
    const r = await p.evaluate(() => { if (!window.TOPS_LVREW) return { none: true }; if (!career()) newCareer(); persist(); const c = career(); delete c.lvrew;
      const out = TOPS_LVREW.extras(10, 12); const key = TOPS_SAVE_NS.key; return { none: false, n: out.length, mem: c.lvrew, stored: (JSON.parse(localStorage.getItem(key) || '{}').career || {}).lvrew, key }; });
    ok(!r.none, 'TOPS_LVREW is on in the launch build', r); ok(r.mem === 12, 'extras() sets lvrew in memory', r);
    ok(r.stored === 12, 'lvrew is in the stored save straight after extras() (no other save needed)', r);
    await H.reload(p); const after = await p.evaluate(() => (career() || {}).lvrew); ok(after === 12, 'lvrew is still there after a reload', after);
  } catch (e) { return H.crash(e); }
  return H.done('career.lvrew is stored by extras() and survives a reload');
})();
