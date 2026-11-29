// S4 the TAB and the town's career hookup in the page (tc/tab.js glue, tc/towncareer.js, ?s4=1), through the game's own result path
// (endLeg -> endMatch -> careerAfterMatch -> the Circuit; the match log from tc/living.js):
//   1 entered tonight -> a quote: markets, stake chips from the level minimum, the floor kept
//   2 a double (win + 180) at its biggest allowed stake: the stake leaves the bank; one slip a match (a second is refused)
//   3 you win with a 180 -> the slip pays exactly its price; the next screen's line says so (TOPS_TOWN.back via TOPS_TAB.last)
//   4 an event bet at the semi, then you lose the semi -> the event bet is lost, nothing left open
//   5 your darts at doubles land in the career save (career().circuit.dbl), and an old device record (tops_town_stats) is moved in once
//   6 TOPS_TOWN reads form and head-to-head from the match log; tips need 30 darts at doubles
//   7 ?s4=0: no TAB, no TOPS_TOWN from Career
// usage: node tests/s4-tab-page.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = async s4 => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_town_stats', JSON.stringify({ d: { D20: [10, 3] }, h2h: {}, m: [] })); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=' + s4); await p.waitForFunction(() => window.TOPS_S3, null, { timeout: 180000 }); await p.waitForTimeout(1500); return { p, errs }; };
  // start tonight's round (bull-up skipped), and end it through the game's own endLeg with the numbers given
  const play = (p, x) => p.evaluate(async x => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
    const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2); Object.assign(me, { pts: 600, darts: 36, hf: x.hc || 40, bestLeg: 18, t180: x.t180 || 0 }); Object.assign(op, { pts: 500, darts: 36 });
    S.log.push({ player: me.name, scoreBefore: 32, hit: 'S16', score: 16 }, { player: me.name, scoreBefore: 32, hit: 'D16', score: 32 });
    if (x.won) { me.legs = need; op.legs = 0; S.lastLegWinner = { name: me.disp || me.name, out: 32, darts: 18 }; } else { op.legs = need; me.legs = 0; S.lastLegWinner = { name: op.name, out: 40, darts: 20 }; }
    endLeg(); await W(400); return { need }; }, x);
  { const { p, errs } = await page(1);
    out.q = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; $('login').hidden = true; V.walkOn = () => {}; newCareer(); const c = career(); c.bank = 400; c.circuit.week = 3; c.circuit.level = 0; persist();
      const none = TOPS_TAB.quote(); TOPS_S3.book('pub_night'); const q = TOPS_TAB.quote(); return { none, q, town: TOPS_TOWN.betQuote() && TOPS_TOWN.by, bank: career().bank }; });
    const q = out.q.q; if (out.q.none !== null || !q || !q.markets.some(m => m.id === 'match') || !q.stake.can || q.stake.chips[0] !== 5 || out.q.bank - q.stake.max < q.stake.reserve || out.q.town !== 'career') f.push('1 entered -> a quote with markets and stakes, the floor kept ' + JSON.stringify(out.q).slice(0, 600));
    out.b = await p.evaluate(() => { const dry = TOPS_TOWN.bet(['match', '180'], 5); const st = Math.min(dry.maxStake, TOPS_TAB.quote().stake.max); const b0 = career().bank; const r = TOPS_TOWN.placeBet(['match', '180'], st); const again = TOPS_TAB.place(['co100'], 5);
      return { dry, st, r, again, b0, b1: career().bank }; });
    if (!out.b.r.ok || out.b.b0 - out.b.b1 !== out.b.st || out.b.again.ok) f.push('2 a double placed, stake taken, one slip a match ' + JSON.stringify(out.b).slice(0, 600));
    await play(p, { won: 1, t180: 1 }); out.w = await p.evaluate(() => { const k = career().circuit; return { bank: career().bank, open: TOPS_TAB.open().length, log: (k.betlog || []).slice(-1)[0], last: k.betNew, mlog: (k.mlog || []).slice(-1)[0], dbl: k.dbl, form: TOPS_TOWN.form(), tips: TOPS_TOWN.tips() }; });
    if (out.w.bank !== out.b.b1 + out.b.r.bet.pays || out.w.open !== 0 || !out.w.log || !out.w.log.won || !out.w.last) f.push('3 the win with a 180 pays the slip exactly ' + JSON.stringify({ bank: out.w.bank, b1: out.b.b1, pays: out.b.r.bet.pays, log: out.w.log }));
    if (!out.w.dbl || JSON.stringify(out.w.dbl.D16) !== '[2,1]' || JSON.stringify(out.w.dbl.D20) !== '[10,3]') f.push('5 doubles in the save, the old device record moved in once ' + JSON.stringify(out.w.dbl));
    if (!out.w.form || out.w.form.n !== 1 || !out.w.form.h2h || Object.values(out.w.form.h2h)[0].join() !== '1,0' || out.w.tips.need !== 30 - 12) f.push('6 form and head-to-head from the match log; tips need 30 darts at doubles ' + JSON.stringify({ form: out.w.form, tips: out.w.tips }));
    // the semi: an event bet, then a loss
    out.e = await p.evaluate(() => { const q = TOPS_TAB.quote(); const ev = q && q.markets.find(m => m.id === 'event'); const dry = TOPS_TAB.slip(['event'], 5); const r = TOPS_TAB.place(['event'], Math.min(dry.maxStake || 5, q.stake.max)); return { ev, r, b1: career().bank, round: q && q.round }; });
    if (!out.e.ev || !out.e.r.ok) f.push('4 an event bet at the semi ' + JSON.stringify(out.e).slice(0, 500));
    else { await play(p, { won: 0 }); out.e2 = await p.evaluate(() => ({ bank: career().bank, open: TOPS_TAB.open().length, log: (career().circuit.betlog || []).slice(-1)[0] })); const prize = await p.evaluate(() => { const h = career().circuit.history.slice(-1)[0]; return h ? h.prize : 0; });
      if (out.e2.open !== 0 || out.e2.log.won || out.e2.bank !== out.e.b1 + prize) f.push('4 losing the semi loses the event bet ' + JSON.stringify({ e2: out.e2, b1: out.e.b1, prize })); }
    if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  { const { p, errs } = await page(0); out.off = await p.evaluate(() => ({ tab: !!(window.TOPS_TAB && !TOPS_TAB.off), town: !!(window.TOPS_TOWN && TOPS_TOWN.by === 'career') })); if (out.off.tab || out.off.town) f.push('7 ?s4=0: nothing ' + JSON.stringify(out.off));
    if (errs.length) f.push('page errors (off) ' + errs.slice(0, 3).join(' | ')); await p.context().close(); }
  await b.close();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: a quote once entered (floor kept), a double placed at its biggest allowed stake (one slip a match), the win with a 180 pays it exactly, an event bet lost with the semi, doubles in the career save (old device record moved in), form + head-to-head from the match log, off without ?s4=1');
  console.log(JSON.stringify({ quote: out.q && out.q.q && out.q.q.markets.map(m => m.id + ' x' + m.mult).join(', '), stake: out.q && out.q.q && out.q.q.stake, slip: out.b && out.b.r && out.b.r.bet }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
