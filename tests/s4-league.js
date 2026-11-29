// S4 Premier League nights as a real league (tc/s4league.js + tc/circuit.js pl_playoffs, ?s4=1), through the game's own result path.
//   1 night 1: your quarter-final opponent is your pair in the table-seeded draw; your semi opponent is the winner of the other quarter in
//     your half; after you go out the whole night is played and scored (winner 5, runner-up 3, semis 2, quarters 0), legs counted
//   2 the same league after a reload; nights you skip are played without you (0 points)
//   3 the last night ends the league: the top four have their semis; outside the top four the play-offs aren't on your calendar and are
//     decided without you (a champion); inside, week 22 shows the play-offs and you play them: win both = league champion
//   4 the board: TOPS_S4LEAGUE.view() renders with Experience's league board (8 rows, moves)
// usage: node tests/s4-league.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const load = async () => { await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4LEAGUE, null, { timeout: 180000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; }); };
  const play = won => p.evaluate(async won => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
    const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2), opp = op.name; Object.assign(me, { pts: 900, darts: 30 }); Object.assign(op, { pts: 800, darts: 30 });
    if (won) { me.legs = need; op.legs = need - 2; S.lastLegWinner = { name: me.name, out: 32, darts: 15 }; } else { op.legs = need; me.legs = need - 2; S.lastLegWinner = { name: opp, out: 40, darts: 15 }; }
    const k = career().circuit, rd = k.live.rounds[k.live.round]; endLeg(); await W(400); return { opp, rd, need }; }, won);
  const L = () => p.evaluate(() => { const P = TOPS_S4LEAGUE.league(); return P && { night: P.L.night, pts: P.L.pts, players: P.players, draw0: P.night[0] && P.night[0].draw, qf0: P.night[0] && P.night[0].qf, sf0: P.night[0] && P.night[0].sf, fin0: P.night[0] && P.night[0].fin, legs: P.L.legs, top4: P.top4, playoff: P.L.playoff, champ: P.L.champion }; });
  await load();
  out.s = await p.evaluate(() => { newCareer(); const c = career(); c.bank = 2e6; c.circuit.week = 6; c.circuit.level = 6; c.tier = 6; c.circuit.grants = { 6: 1 }; persist(); const r = TOPS_S3.book('pl_night'); return { ok: r.ok, why: r.why }; });
  const g1 = await play(1), g2 = await play(0); out.n1 = await L();
  { const P = out.n1; if (!out.s.ok || !P) f.push('set up ' + JSON.stringify(out.s));
    else { const mi = P.draw0.findIndex(([a, c]) => a === 0 || c === 0), qfOpp = P.players[P.draw0[mi][0] === 0 ? P.draw0[mi][1] : P.draw0[mi][0]], sib = P.qf0[mi ^ 1];
      if (g1.rd !== 'QF' || g1.opp !== qfOpp) f.push('1 the QF opponent is your pair in the draw ' + JSON.stringify({ g1, qfOpp }));
      if (g2.rd !== 'SF' || !sib || g2.opp !== P.players[sib[2]]) f.push('1 the SF opponent is the winner of the other quarter in your half ' + JSON.stringify({ g2, sib }));
      const sum = P.pts.reduce((a, x) => a + x, 0); if (P.night !== 1 || P.pts[0] !== 2 || sum !== 5 + 3 + 2 + 2 || Object.values(P.fin0).filter(x => x === 'QF').length !== 4 || P.legs[0] !== g1.need + (g2.need - 2)) f.push('1 night 1 scored: you 2 (semi), 12 points in all, legs counted ' + JSON.stringify({ pts: P.pts, fin: P.fin0, legs: P.legs })); } }
  await load(); out.rl = await L(); if (JSON.stringify(out.rl.pts) !== JSON.stringify(out.n1.pts) || JSON.stringify(out.rl.players) !== JSON.stringify(out.n1.players)) f.push('2 the same league after a reload');
  // skip to the last night (nights 2-7 played without you), make sure you're top four, win the last night
  out.s8 = await p.evaluate(() => { const c = career(); c.circuit.week = 20; persist(); const P = TOPS_S4LEAGUE.league(); P.L.pts[0] += 30; const r = TOPS_S3.book('pl_night'); return { ok: r.ok, why: r.why }; });
  const h1 = await play(1), h2 = await play(1), h3 = await play(1); out.n8 = await L();
  { const P = out.n8; if (!out.s8.ok || P.night !== 8 || !P.playoff || !P.top4) f.push('3 the last night ends the league; you are top four ' + JSON.stringify({ s8: out.s8, P: P && { night: P.night, top4: P.top4, playoff: P.playoff, pts: P.pts } }));
    const skipped = [1, 2, 3, 4, 5, 6]; out.skipped = skipped; }
  out.po = await p.evaluate(() => { const c = career(); c.circuit.week = 22; persist(); const cal = TOPS_S3.view().calendar.map(e => e.id); const r = cal.includes('pl_playoffs') ? TOPS_S3.book('pl_playoffs') : { ok: false }; return { cal, ok: r.ok }; });
  if (!out.po.cal.includes('pl_playoffs') || !out.po.ok) f.push('3 week 22: the play-offs are on your calendar (top four) ' + JSON.stringify(out.po));
  else { const s1 = await play(1), s2 = await play(1); out.champ = await L(); if (s1.rd !== 'SF' || s2.rd !== 'F' || out.champ.champ !== 0) f.push('3 win the semi and the final: league champion ' + JSON.stringify({ s1, s2, champ: out.champ.champ })); }
  out.view = await p.evaluate(() => { const v = TOPS_S4LEAGUE.view(); return { rows: v && v.rows.length, champion: v && v.champion, html: v ? TOPS_BOARDS.render(v, { me: (save.name || 'You').split(' ')[0] }).length : 0 }; });
  if (out.view.rows !== 8 || !(out.view.html > 800)) f.push('4 the league board ' + JSON.stringify(out.view));
  // outside the top four: a fresh season, no boost, the last night lost early -> no play-offs for you, decided without you
  await load(); out.o = await p.evaluate(() => { newCareer(); const c = career(); c.bank = 2e6; c.circuit.week = 20; c.circuit.level = 6; c.tier = 6; c.circuit.grants = { 6: 1 }; persist(); const r = TOPS_S3.book('pl_night'); return { ok: r.ok }; });
  await play(0); out.o2 = await p.evaluate(() => { const c = career(); c.circuit.week = 22; persist(); const P = TOPS_S4LEAGUE.league(); return { night: P.L.night, top4: P.top4, champ: P.L.champion, cal: TOPS_S3.view().calendar.map(e => e.id), pts0: P.L.pts[0] }; });
  if (out.o2.night !== 8 || out.o2.top4 || out.o2.champ == null || out.o2.cal.includes('pl_playoffs') || out.o2.pts0 !== 0) f.push('3 outside the top four: no play-offs for you, decided without you; skipped nights score 0 ' + JSON.stringify(out.o2));
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: league night 1 (QF = your pair, SF = the other quarter\'s winner, the night scored 5/3/2/0 with legs), the same league after a reload, skipped nights played without you, the last night ends the league, top four play off in week 22 (won = champion), outside the top four the play-offs go on without you, the league board renders');
  console.log(JSON.stringify({ n1: out.n1 && out.n1.pts, n8: out.n8 && out.n8.pts, champ: out.champ && out.champ.champ, o2: out.o2 }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
