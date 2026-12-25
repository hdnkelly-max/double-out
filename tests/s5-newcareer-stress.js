// The step where s5-launch-e2e once never came back (start a career, book tonight, take a price, bet), many times over with fresh chance each time, in Season 4's page and Season 5's. A loop that chance can leave open would stop here; the slowest single step is printed.
// usage: node tests/s5-newcareer-stress.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'str'); const { ok } = H;
  try { for (const pg of ['old', 'prod']) { const p = await H.open(pg, ''); let slow = 0, n = 0, bad = 0, bets = 0;
      for (let b = 0; b < 100; b++) { const r = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; let slow = 0, bad = 0, bets = 0; for (let i = 0; i < 25; i++) { const t = performance.now(); save.career = null; newCareer(); const c = career(); c.bank = 400; c.circuit.week = 1 + Math.floor(Math.random() * 20); c.circuit.level = 0; persist(); const bk = TOPS_S3.book('pub_night'); window.TOPS_TAB_SHUT = false; const q = TOPS_TAB.quote(); if (q && TOPS_TAB.place(['match'], Math.min(10, q.stake.max)).ok) bets++; if (!c.circuit) bad++; slow = Math.max(slow, performance.now() - t); } return { slow, bad, bets }; }); slow = Math.max(slow, r.slow); bad += r.bad; bets += r.bets; n += 25; }
      console.log('    TABS ' + pg + ': ' + n + ' careers, ' + bets + ' bets, slowest ' + Math.round(slow) + ' ms'); ok(!bad && n === 2500 && slow < 5000, pg + ': every career came back', { n, bad, slow }); await p.context().close(); } } catch (e) { return H.crash(e); }
  return H.done('2500 careers in each season, none of them stuck');
})();
