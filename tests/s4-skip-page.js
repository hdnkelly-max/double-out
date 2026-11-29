// S4 skip across the Premier League in the page (tc/circuit.js skipTo + tc/s4league.js), ChatGPT skip r1: play night 1, then skip from
// week 8 to the Grand Slam (week 45) passing nights 2-8 and the play-offs; look at the league again and again and reload:
//   the league is complete (8 nights, 96 points, a champion who isn't you), your points are what night 1 gave you (skipped nights 0),
//   no money moved and no record was added by the skip, no play-off fixture or payment for you, and the same after a reload
// usage: node tests/s4-skip-page.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const load = async () => { await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4LEAGUE && window.TOPS_CIRCUIT, null, { timeout: 180000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; }); };
  const play = won => p.evaluate(async won => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
    const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2); Object.assign(me, { pts: 900, darts: 30 }); Object.assign(op, { pts: 800, darts: 30 });
    if (won) { me.legs = need; op.legs = need - 2; S.lastLegWinner = { name: me.name, out: 32, darts: 15 }; } else { op.legs = need; me.legs = need - 2; S.lastLegWinner = { name: op.name, out: 40, darts: 15 }; }
    endLeg(); await W(400); }, won);
  const st = () => p.evaluate(() => { const c = career(), k = c.circuit, P = TOPS_S4LEAGUE.league(); return JSON.parse(JSON.stringify({ week: k.week, bank: k.bank != null ? k.bank : c.bank, cbank: c.bank, h: (k.history || []).map(x => x.id + ':' + x.fin), live: !!k.live,
    night: P && P.L.night, pts: P && P.L.pts, champ: P && P.L.champion, top4: P && P.top4, cal: TOPS_S3.view().calendar.map(e => e.id) })); });
  await load();
  out.setup = await p.evaluate(() => { newCareer(); const c = career(); c.bank = 2e6; c.circuit.week = 6; c.circuit.level = 6; c.tier = 6; c.circuit.grants = { 6: 1 }; c.circuit.card = true; persist(); return TOPS_S3.book('pl_night').ok; });
  await play(1); await play(0); const a = await st();   // night 1: a semi-final = 2 points
  out.plan = await p.evaluate(() => { const k = career().circuit; k.week = 8; persist(); const pl = TOPS_CIRCUIT.skipPlan(k, 'grand_slam'); return pl; });
  const b0 = await st(); out.skip = await p.evaluate(() => { const k = career().circuit, r = TOPS_CIRCUIT.skipTo(k, 'grand_slam'); persist(); return r; });
  const looks = []; for (let i = 0; i < 3; i++) looks.push(await st()); await load(); const after = await st(); out.a = { a, b0, after };
  if (!out.setup || !out.skip.ok || after.week !== 45) f.push('the skip lands on the Grand Slam ' + JSON.stringify({ setup: out.setup, skip: out.skip, week: after.week }));
  if (!out.plan.warn || out.plan.missed.premierLeague !== 7 || out.plan.missed.playoffs !== 'possible') f.push('the plan warns: 7 PL nights, the play-offs possible ' + JSON.stringify(out.plan.missed));
  const sum = x => x.reduce((s, v) => s + v, 0);
  if (after.night !== 8 || sum(after.pts) !== 96 || after.champ == null || after.champ === 0 || after.top4) f.push('the league completes without you: 8 nights, 96 points, a champion ' + JSON.stringify({ night: after.night, sum: sum(after.pts), champ: after.champ, top4: after.top4 }));
  if (after.pts[0] !== a.pts[0] || a.pts[0] !== 2) f.push('your points are night 1\'s only (skipped nights 0) ' + JSON.stringify({ night1: a.pts[0], after: after.pts[0] }));
  if (after.bank !== b0.bank || after.cbank !== b0.cbank || after.h.join() !== b0.h.join() || after.h.some(x => /pl_playoffs/.test(x)) || after.live) f.push('no money moved, no record added, no play-offs for you ' + JSON.stringify({ b0: [b0.bank, b0.h.length], after: [after.bank, after.h.length], live: after.live }));
  if (looks.some(l => JSON.stringify(l.pts) !== JSON.stringify(after.pts) || l.champ !== after.champ)) f.push('looking again and reloading changes nothing ' + JSON.stringify(looks.map(l => [sum(l.pts), l.champ])));
  if (!after.cal.includes('grand_slam')) f.push('the Grand Slam is on ' + after.cal);
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: a skip across Premier League nights 2-8 and the play-offs: the plan warned (7 nights, play-offs possible); the league completes without you (8 nights, 96 points, another champion), your points are night 1\'s, no money or record moved, the same on every look and after a reload');
  console.log(JSON.stringify({ plan: out.plan.missed, skip: out.skip, pts: after.pts, champ: after.champ }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
