// Two faults in the live save layer (tc/rollover.js, 25 Dec), on a Season 4 page against a throwaway Postgres. Each fails on the file as it was.
//   1 a save lands, its reply is lost, the player buys something else, then the app comes back to the front (a refresh is the first thing that runs): the newer purchase used to be set aside as
//     "Your other device was ahead". Both purchases stay in play and on the server, once each, no conflict copy
//   2 "Your guest career is safe": Continue leads back to the title. It used to leave the player on the note with nothing to tap
//   3 a real second phone that is ahead is still a conflict: its save is adopted, this phone's session kept
// usage: TOPS_PG=postgres://... node tests/s4-lostreply.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'lr'); const { ok, U } = H;
  try {
    const S = (name, bank, x) => Object.assign({ season: 1, composure: 0, name, look: {}, matches: 4, authSeen: true, lessonDone: true, schema4: 1, born4: { from: 'none', at: 't', v: 1 }, career: { tier: 0, wins: 3, losses: 1, bank, best: {}, circuit: { level: 0, week: 5, bank, history: [{ id: 'pub_night', fin: 'W', level: 0, week: 1 }], titles: [] } } }, x || {});
    const own = await H.db({ s4saves: [[U.u1, S('Hayden', 500, { sv: 4 })], [U.u2, S('Lee', 300, { sv: 2 })]], launch: false, namespace: false }); const row = async u => (await own.query('select sv, data from public.tops_saves_s4 where user_id = $1', [u])).rows[0], conf = async u => (await own.query('select data from public.tops_s4_conflict where user_id = $1', [u])).rows;
    const p = await H.open('old', ''); await H.fake(p); await H.signIn(p, U.u1); await H.still(p); const c0 = (await conf(U.u1)).length, sv0 = +(await row(U.u1)).sv;
    await p.evaluate(() => { window.__fl = []; const f = window.flash; window.flash = (a, b) => { window.__fl.push(a); return f && f(a, b); }; window.__drop.tops_save4_put = 1; save.shopBought = ['one']; persist(); return TOPS_S4SAVE.pushNow(); });
    const r = await p.evaluate(async () => { save.shopBought = save.shopBought.concat('two'); persist(); clearTimeout(NET.pushT); await TOPS_S4SAVE.pull(); return { base: save.base, b: save.shopBought }; }); await H.settle(p); const a = await row(U.u1), b = a.data.shopBought || [];
    ok(r.base === sv0 + 1 && r.b.join() === 'one,two' && b.join() === 'one,two' && (await conf(U.u1)).length === c0 && !(await p.evaluate(() => window.__fl)).includes('Your other device was ahead'), '1 a refresh after a lost reply: both purchases once, nothing set aside', { r, sv0, server: b, conf: (await conf(U.u1)).length - c0 });
    const d = await row(U.u1); await H.as(U.u1, 'rpc', 'tops_save4_put', { p_data: Object.assign({}, d.data, { composure: 9, base: +d.sv, owner: U.u1, pn: 'other' }) }); await p.evaluate(async () => { save.shopBought = save.shopBought.concat('three'); persist(); clearTimeout(NET.pushT); await TOPS_S4SAVE.pull(); }); await H.settle(p);
    ok(await p.evaluate(() => save.composure) === 9 && (await conf(U.u1)).slice(c0).some(x => (x.data.shopBought || []).includes('three')), '3 a real second phone is still a conflict: adopted, this session kept'); await p.context().close();
    const g = await H.open('old', '', { 'doubleout_s4:guest': JSON.stringify(S('Guesty', 90)), tops_s4_who: 'guest', tops_s3_welcome: '1' }); await H.fake(g); await g.evaluate(() => { save.v3NewLook = 1; persist(); }); await H.signIn(g, U.u2);
    const up = await g.waitForFunction(() => /Sign out to return to it/i.test(document.getElementById('msg').innerText) && !document.getElementById('msg').hidden && [...document.querySelectorAll('#msg button')].some(x => x.textContent.trim() === 'Continue' && x.offsetParent), null, { timeout: 40000 }).then(() => true, () => false);
    await g.evaluate(() => { const x = [...document.querySelectorAll('#msg button')].find(x => x.textContent.trim() === 'Continue' && x.offsetParent); if (x) x.click(); }); await g.waitForTimeout(2000); const v = await g.evaluate(() => ({ title: !document.getElementById('title').hidden, msg: !document.getElementById('msg').hidden, name: save.name })); ok(up && v.title && !v.msg && v.name === 'Lee', '2 Continue on the guest note leads to the title', { up, v });
  } catch (e) { return H.crash(e); }
  return H.done('a refresh after a lost reply keeps everything in play and sends it once; a real second phone is still a conflict; the guest note is left by its button');
})();
