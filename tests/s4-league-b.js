// S4 Premier League, part b (ChatGPT P1-2 / P1-3): bracket integrity and the play-offs' every route.
//   1 night 1 with reloads between the quarter and the semi and between the semi and the final: decided matches never change; the night
//     has exactly seven matches; you lose the final -> 3 points, your final opponent wins the night
//   2 night 2: out in the quarter -> 0; reprocessing a finished night changes nothing; after the season (skipped nights played without you)
//     the league holds exactly 8 x 12 = 96 points
//   3 play-offs, qualified each time: lose the semi -> a champion who isn't you; win the semi, lose the final -> your final opponent is
//     champion; skip the play-offs (week 22 goes by) -> they finish without you; the next year: a fresh league, last year's champion kept
// usage: node tests/s4-league-b.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
// 0 (Node) fourth and fifth level on points: nights won, then legs, then the seed decide who plays off, the same on every sort
{ const F = require(path.join(dir, 'tc/formats.js')); const mk = () => { const L = F.league({ players: 'ABCDEFGH'.split(''), nights: 8, playoff: 4 }); return L; };
  const L = mk(); L.pts = [30, 28, 26, 20, 20, 10, 6, 4]; L.wins = [3, 3, 2, 1, 2, 0, 0, 0]; L.legs = [60, 55, 50, 40, 30, 20, 10, 5];
  const t1 = F.leagueTable(L).map(r => r.i); if (t1[3] !== 4 || t1[4] !== 3) f.push('0 level on points: more nights won plays off ' + t1);
  L.wins[3] = 2; const t2 = F.leagueTable(L).map(r => r.i); if (t2[3] !== 3) f.push('0 level on points and nights: more legs plays off ' + t2);
  L.legs[4] = 40; const t3 = F.leagueTable(L).map(r => r.i), t4 = F.leagueTable(L).map(r => r.i); if (t3[3] !== 3 || t3.join() !== t4.join()) f.push('0 all level: the seed plays off, every time ' + t3); }
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const load = async () => { await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4LEAGUE, null, { timeout: 180000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; }); };
  const play = won => p.evaluate(async won => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
    const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2), opp = op.name; Object.assign(me, { pts: 900, darts: 30 }); Object.assign(op, { pts: 800, darts: 30 });
    if (won) { me.legs = need; op.legs = need - 2; S.lastLegWinner = { name: me.name, out: 32, darts: 15 }; } else { op.legs = need; me.legs = need - 2; S.lastLegWinner = { name: opp, out: 40, darts: 15 }; }
    const k = career().circuit, rd = k.live.rounds[k.live.round]; endLeg(); await W(400); return { opp, rd }; }, won);
  const st = () => p.evaluate(() => { const P = TOPS_S4LEAGUE.league(); return P && JSON.parse(JSON.stringify({ night: P.L.night, pts: P.L.pts, players: P.players, n: P.night, top4: P.top4, playoff: P.L.playoff, champ: P.L.champion, hist: TOPS_S4LEAGUE.history() })); });
  const fresh = (week, boost) => p.evaluate(({ week, boost }) => { newCareer(); const c = career(); c.bank = 5e6; c.circuit.week = week; c.circuit.level = 6; c.tier = 6; c.circuit.grants = { 6: 1 }; persist(); if (boost) { const k = c.circuit; } const r = TOPS_S3.book('pl_night'); return r.ok; }, { week, boost });
  // 1
  await load(); await fresh(6); const q = await play(1); const a1 = await st(); await load(); const s1 = await play(1); const a2 = await st(); await load(); const f1 = await play(0); const a3 = await st();
  { const n0 = a3.n[0]; const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    if (!same(a1.n[0].qf.filter(Boolean), a2.n[0].qf.filter(Boolean).slice(0, a1.n[0].qf.filter(Boolean).length)) || !same(a2.n[0].qf.filter(Boolean).concat(a2.n[0].sf.filter(Boolean)), a3.n[0].qf.filter((x, i) => a2.n[0].qf[i]).concat(a3.n[0].sf.filter((x, i) => a2.n[0].sf[i])))) f.push('1 decided matches never change across reloads ' + JSON.stringify({ a1: a1.n[0], a2: a2.n[0], a3: n0 }));
    const m = n0.qf.filter(Boolean).length + n0.sf.filter(Boolean).length + (n0.f ? 1 : 0); if (m !== 7 || !n0.done) f.push('1 the night has exactly seven matches ' + JSON.stringify(n0));
    if (q.rd !== 'QF' || s1.rd !== 'SF' || f1.rd !== 'F' || a3.pts[0] !== 3 || a3.players[n0.f[2]] !== f1.opp || a3.pts.reduce((x, y) => x + y, 0) !== 12) f.push('1 lose the final: 3 points, your opponent wins the night ' + JSON.stringify({ rd: [q.rd, s1.rd, f1.rd], pts: a3.pts, f: n0.f, opp: f1.opp })); }
  // 2
  await p.evaluate(() => { const c = career(); c.circuit.week = 8; persist(); TOPS_S3.book('pl_night'); }); await play(0); const b1 = await st();
  const again = await p.evaluate(() => { const P = TOPS_S4LEAGUE.league(); const before = JSON.stringify(P.L.pts); TOPS_S4LEAGUE._finishNight(P, 1, null); TOPS_S4LEAGUE._finishNight(P, 0, null); return before === JSON.stringify(P.L.pts); });
  if (b1.pts[0] !== 3 || b1.night !== 2 || !again) f.push('2 out in the quarter = 0; a finished night reprocessed changes nothing ' + JSON.stringify({ pts: b1.pts, again }));
  await p.evaluate(() => { const c = career(); c.circuit.week = 23; persist(); TOPS_S3.view(); }); const b2 = await st();
  if (b2.night !== 8 || b2.pts.reduce((x, y) => x + y, 0) !== 96 || b2.champ == null) f.push('2 the season: 8 nights, 96 points, a champion ' + JSON.stringify({ night: b2.night, sum: b2.pts.reduce((x, y) => x + y, 0), champ: b2.champ }));
  // 3 the play-offs, qualified: boost your points before the last night, win it, then each route
  const toPlayoffs = async () => { await fresh(20); await p.evaluate(() => { const P = TOPS_S4LEAGUE.league(); P.L.pts[0] += 40; }); await play(1); await play(1); await play(1); const s = await st(); return s; };
  for (const route of ['win', 'loseSF', 'loseF', 'skip']) { await load(); const s0 = await toPlayoffs(); if (!s0.top4) { f.push('3 ' + route + ': not in the top four ' + JSON.stringify(s0.pts)); continue; }
    let s = null; if (route === 'skip') { await p.evaluate(() => { const c = career(); c.circuit.week = 23; persist(); TOPS_S3.view(); }); s = await st(); if (s.champ == null || s.champ === 0) f.push('3 skipped: the play-offs finish without you ' + JSON.stringify(s.champ)); }
    else { const b0 = await p.evaluate(() => { const c = career(); c.circuit.week = 22; persist(); TOPS_S3.book('pl_playoffs'); return { bank: c.circuit.bank != null ? c.circuit.bank : c.bank, h: (c.circuit.history || []).length }; });
      const r1 = await play(route !== 'loseSF'); let r2 = null; if (route !== 'loseSF') r2 = await play(route === 'win'); s = await st();
      if (route === 'win') { const a = await p.evaluate(() => { const c = career(), k = c.circuit, W = TOPS_CIRCUIT.prizeFor(TOPS_CIRCUIT.eventOf('pl_playoffs'), 'W');
          const titles = (k.history || []).filter(h => h.id === 'pl_playoffs' && h.fin === 'W').length; const bank = k.bank != null ? k.bank : c.bank;
          TOPS_S3.view(); TOPS_S4LEAGUE.league(); const bank2 = k.bank != null ? k.bank : c.bank;   // a second look pays nothing more
          k.week = 23; persist(); const cal = TOPS_S3.view().calendar.map(e => e.id); return { W, titles, bank, bank2, cal, live: !!k.live, h: (k.history || []).length }; });
        if (s.champ !== 0 || a.titles !== 1 || a.bank2 !== a.bank || a.live || a.cal.includes('pl_playoffs') || a.h !== b0.h + 1) f.push('3 win the play-offs: one title, one payout, nothing stale after week 22 ' + JSON.stringify({ champ: s.champ, a, b0 }));
        const paid = a.bank - b0.bank; if (Math.abs(paid - a.W) > 1) f.push('3 the winner is paid the winner\'s prize once (net of travel, booked before) ' + JSON.stringify({ paid, W: a.W })); }
      if (route === 'loseSF' && (s.champ == null || s.champ === 0 || r1.rd !== 'SF')) f.push('3 lose the semi: a champion who isn\'t you ' + JSON.stringify({ champ: s.champ, r1 }));
      if (route === 'loseF' && (s.champ == null || s.players[s.champ] !== r2.opp)) f.push('3 lose the final: your final opponent is champion ' + JSON.stringify({ champ: s.champ, players: s.players, r2 })); }
    out[route] = { champ: s && s.players[s.champ] };
    if (route === 'skip') { await p.evaluate(() => { const c = career(); c.circuit.week = 52 + 6; persist(); TOPS_S3.book('pl_night'); }); const ny = await st(); const old = s.players[s.champ];
      if (!ny || ny.night !== 0 || !ny.hist.length || ny.hist[ny.hist.length - 1].champion !== old) f.push('3 next year: a fresh league, last year\'s champion kept ' + JSON.stringify({ ny: ny && { night: ny.night, hist: ny.hist }, old })); } }
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: fourth and fifth level on points split by nights won, legs, then seed; decided matches never change across reloads, seven matches a night, lose the final = 3 points and your opponent wins the night; a quarter-final exit = 0, reprocessing changes nothing, the season holds 96 points; play-offs: win = one title, one payout, nothing stale after week 22; lose the semi / lose the final / skip all crown the right champion; next year a fresh league keeps last year\'s champion');
  console.log(JSON.stringify(out));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
