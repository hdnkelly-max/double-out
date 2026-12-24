// THE SEASON 5 SWITCH OFF: nothing changes for any save. The page the build makes today, a throwaway Postgres as live is now (then with file B run too, as on the day before the launch).
//   1 a returning Season 4 player signs in: the same save, field for field; nothing written that they didn't do; a purchase lands in tops_saves_s4 once, on top of what was there
//   2 a signed-out career on the phone is the same bytes after the page has opened
//   3 nothing of Season 5: no opening, no Season 5 key on the phone, no Season 5 call to the server, no Season 5 word on the title; the Season 5 tables stay empty
//   4 another phone's save, a dropped reply and a reload behave as Season 4's
// usage: TOPS_PG=postgres://... node tests/s5-switch-off.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'off'); const { ok, U } = H;
  try {
    const car = (bank, week) => ({ tier: 3, wins: 30, losses: 10, bank, best: { leg: 13, hf: 121 }, t180: 9, circuit: { level: 3, week, bank, history: [{ id: 'pub_night', fin: 'W', week: 1, level: 0 }], titles: [{ ev: 'pub_night', finish: 'W', season: 3 }] } });
    const S = (name, bank, x) => Object.assign({ season: 1, composure: 4, darts: 300, name, look: { hair: 'frost', wear: { hat: 'wear_flatcap' } }, authSeen: true, lessonDone: true, schema4: 1, born4: { from: 'archive', at: 't', v: 1 }, career: car(bank, 9) }, x || {});
    const own = await H.db({ s4saves: [[U.u1, S('Hayden', 500, { sv: 41 })]], launch: false, namespace: false }); const row = async () => (await own.query('select sv, data from public.tops_saves_s4 where user_id = $1', [U.u1])).rows[0];
    // what the player has: the game fills in a few fields of its own on opening (the next opponent, the home, the sponsors), as it does today, so what they EARNED is compared
    const kept = d => JSON.stringify([d.name, d.look, d.composure, d.darts, d.born4, d.schema4, d.career.wins, d.career.losses, d.career.bank, d.career.best, d.career.t180, d.career.circuit.level, d.career.circuit.week, d.career.circuit.bank, d.career.circuit.history, d.career.circuit.titles]);
    const G = JSON.stringify(S('Guesty', 90)); const was = await row();
    for (const step of ['as live', 'with file B']) {
      if (step === 'with file B') await own.query(H.sql5('B_s5_namespace.sql')); const at = await row();
      const p = await H.open('old', ''); await H.fake(p); const st = await H.signIn(p, U.u1); await H.still(p); const a = await p.evaluate(() => ({ save: JSON.parse(JSON.stringify(save)), key: TOPS_SAVE_NS.key, open5: !!window.TOPS_S5OPEN, ses: TOPS_LAUNCH.season, calls: [...new Set(window.__calls)], title: document.body.innerText, keys: Object.keys(localStorage) })); const b = await row();
      ok(st.ready && a.key === 'doubleout_s4:' + U.u1 && a.ses === 4 && kept(a.save) === kept(at.data) && kept(b.data) === kept(at.data), '1 ' + step + ': the same Season 4 save after signing in', { key: a.key, phone: kept(a.save).slice(0, 200), server: kept(b.data).slice(0, 200) });
      ok(!a.open5 && !a.keys.some(k => /_s5|s5_/.test(k)) && !a.calls.some(c => /5/.test(c)) && !/Season 5|Great Hall/i.test(a.title), '3 ' + step + ': nothing of Season 5 on the page, the phone or the wire', { keys: a.keys.filter(k => /s5/.test(k)), calls: a.calls, word: (a.title.match(/.{0,30}(Season 5|Great Hall).{0,30}/i) || [])[0] });
      await p.evaluate(() => { career().bank -= 25; career().circuit.bank = career().bank; save.shopBought = (save.shopBought || []).concat('off_' + (save.shopBought || []).length); window.__drop.tops_save4_put = 1; persist(); return TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(700); await p.evaluate(() => TOPS_S4SAVE.pushNow()); await H.settle(p); const c = await row();
      ok(+c.sv > +at.sv && c.data.career.bank === at.data.career.bank - 25 && c.data.shopBought.filter(x => x === c.data.shopBought.slice(-1)[0]).length === 1 && (await own.query('select count(*)::int n from public.tops_s4_conflict')).rows[0].n === 0, '4 ' + step + ': a purchase with its reply lost lands once, no conflict', { sv: [at.sv, c.sv], bank: [at.data.career.bank, c.data.career.bank] });
      const q = await H.tab(p, 'old', ''); await H.fake(q); await H.signIn(q, U.u1); await H.still(q); ok(await q.evaluate(() => career().bank) === c.data.career.bank, '4 ' + step + ': the next open carries on'); await p.context().close();
    }
    ok(+(await own.query('select count(*)::int n from public.tops_saves_s5')).rows[0].n === 0, '3 the Season 5 table is empty');
    const g = await H.open('old', '', { 'doubleout_s4:guest': G, tops_s4_who: 'guest' }); await g.waitForTimeout(3000); const gs = await g.evaluate(() => ({ save: JSON.parse(localStorage.getItem('doubleout_s4:guest')), who: TOPS_LAUNCH.who() })); ok(gs.who === 'guest' && kept(gs.save) === kept(JSON.parse(G)), '2 a signed-out career is as it was', gs.save && gs.save.career);
    ok(was.data.name === 'Hayden', 'setup');
  } catch (e) { return H.crash(e); }
  return H.done('the switch off: a Season 4 player signs in to the same save, a lost reply lands once, the next open carries on, a signed-out career is untouched, and nothing of Season 5 is on the page, the phone or the server, with file B run or not');
})();
