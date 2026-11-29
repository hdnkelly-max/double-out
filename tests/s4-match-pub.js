// S4 Pub nights in the real match (tc/s4match.js, ?s4=1, Producer 29 Nov 20:04): Cricket and Killer played dart by dart.
//   1 Cricket night (week 3): the game's x01 rule is replaced by cricket's: marks close numbers, extra marks score while the other side is
//     open, the scoreboard number is your cricket points; the AI aims at cricket numbers (T20 down to the bull); you win the leg by closing
//     everything with the points; first to 2 legs; the Circuit records one result, no ranking points, Pub points unchanged
//   2 Killer night (week 1): you and 4 locals, every number different; your own double makes you a killer; a killer's doubles take lives;
//     the outs never throw again; the last one in wins (a win here); the scoreboard number is lives
//   3 Killer, you go out: the night ends for you at once as a loss (one result)
//   4 the events only exist with ?s4=1, and Killer and Cricket nights never count toward moving up
// usage: node tests/s4-match-pub.js [dir]
if (!process.env.TOPS_KILLER_CRICKET) { console.log('PASS (skipped): Killer and Cricket are off in Season 4 (Hayden, 30 Nov): the events are not on any calendar, their code stays inert. tests/s4-no-killer-cricket.js checks they stay off.'); process.exit(0); }
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const load = file => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
(async () => {
  { const C = load('tc/circuit.js'); C.setS4(false); const off = [1, 2, 3, 4].flatMap(w => C.calendar(C.newCareer({ week: w, bank: 999 })).map(e => e.id)); if (off.some(x => /pub_killer|pub_cricket/.test(x))) f.push('4 S4 off: no Killer or Cricket nights');
    C.setS4(true); const c = C.newCareer({ week: 1, bank: 999, pts: { pub: 50 }, res: { pub: [50] } }); C.book(c, 'pub_killer'); C.result(c, true); if ((c.pts.pub || 0) !== 50 || c.level !== 0) f.push('4 a Killer win gives no Pub points ' + JSON.stringify(c.pts));
    const c2 = C.newCareer({ week: 5, bank: 999, pts: { pub: 80 }, res: { pub: [50, 30] } }); C.book(c2, 'pub_killer'); const r = C.result(c2, true); if (r.up || c2.level !== 0) f.push('4 a Killer night never moves you up ' + JSON.stringify(r)); }
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4MATCH && window.TOPS_FORMATS, null, { timeout: 180000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { save.quick = true; window.__vis = []; const _st = startTurn; startTurn = function () { const x = _st.apply(this, arguments); try { if (S && !S.done) window.__vis.push({ cur: S.cur, ai: !!S.p[S.cur].ai, aim: S.p[S.cur].ai ? aimFor(S.p[S.cur].score, 3) : null, out: !!(S.s4 && S.s4.k && S.s4.k.players[S.cur].out) }); } catch (e) {} return x; }; });
  const start = (k, id) => p.evaluate(({ k, id }) => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), cc = c.circuit; c.bank = 500; Object.assign(cc, k); c.tier = 0; persist(); const r = TOPS_S3.book(id); if (!r.ok) return { err: r, cal: TOPS_S3.view().calendar.map(e => e.id) };
    window.__vis = []; window.__n0 = cc.history.length + (cc.live ? cc.live.results.length : 0); window.__pts0 = cc.pts.pub || 0; TOPS_S3._playNow();
    return { ok: true, bestOf: S.bestOf, n: S.p.length, s4: S.s4 ? { cr: !!S.s4.cr, k: S.s4.k ? S.s4.k.players.map(q => q.number) : null } : null, scores: S.p.map(q => q.score) }; }, { k, id });
  // my darts: 'aim' = exactly at what the format says (aimFor), 'miss' = off the board; the locals' hands: steady or wild
  const drive = async (mode, max) => { for (let i = 0; i < max; i++) { const s = await p.evaluate(mode => { try { if (!S || S.done) return 'done';
      if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; if (mode === 'miss') land(0, -320); else { const t = targetPoint(aimFor(S.p[0].score, 4 - S.dart)); land(t.x, t.y); } }
      const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }, mode).catch(() => 'nav');
    if (s !== 'play') return s; await p.waitForTimeout(100); } return 'timeout'; };
  const end = () => p.evaluate(() => { const k = career().circuit, z = S.s4; return { done: !!S.done, won: S.won, legs: S.p.map(q => q.legs), recs: k.history.length + (k.live ? k.live.results.length : 0) - window.__n0, pts: (k.pts.pub || 0) - window.__pts0,
    cr: z && z.cr ? { points: z.cr.points.slice(), closed0: [20, 19, 18, 17, 16, 15, 25].filter(n => z.cr.marks[0][n] >= 3).length } : null, k: z && z.k ? z.k.players.map(q => ({ n: q.number, l: q.lives, k: q.killer, out: q.out })) : null,
    vis: window.__vis.slice(), view: TOPS_S4MATCH.view(), chip: (() => { const d = document.createElement('div'); d.innerHTML = window.TOPS_S4BOARDS ? TOPS_S4BOARDS.html() : ''; return d.textContent; })() }; });
  // 1 Cricket
  out.c0 = await start({ level: 0, week: 3 }, 'pub_cricket'); out.c0mid = null;
  { await drive('aim', 12); out.c0mid = await end(); } const dc = await drive('aim', 3000); out.c1 = await end();
  if (!out.c0.ok || out.c0.bestOf !== 3 || !out.c0.s4 || !out.c0.s4.cr || out.c0.scores.join() !== '0,0') f.push('1 cricket set up ' + JSON.stringify(out.c0));
  else { if (dc !== 'done' || !out.c1.done || out.c1.won !== true || out.c1.legs[0] !== 2) f.push('1 cricket: perfect darts win 2-0 ' + JSON.stringify({ dc, e: out.c1 }));
    if (out.c1.recs !== 1 || out.c1.pts !== 0) f.push('1 cricket: one Circuit result, no Pub points ' + JSON.stringify({ recs: out.c1.recs, pts: out.c1.pts }));
    const aiAims = out.c1.vis.filter(v => v.ai).map(v => v.aim); if (!aiAims.length || aiAims.some(a => !/^T(1[5-9]|20)$|^BULL$/.test(a))) f.push('1 the AI aims at cricket numbers ' + JSON.stringify(aiAims.slice(0, 8)));
    const v = out.c0mid.view; if (!v || v.format !== 'cricket' || v.numbers.length !== 7 || !/You\d+.*Cricketpts201918171615B(lg|legs)/.test(out.c0mid.chip.replace(/\s/g, ''))) f.push('1 cricket scoreboard model + format board ' + JSON.stringify({ v, chip: out.c0mid.chip })); }
  // 2 Killer, a win: the locals' hands wild (they miss), mine exact
  out.k0 = await start({ level: 0, week: 1 }, 'pub_killer'); await p.evaluate(() => { for (let i = 1; i < S.p.length; i++) S.p[i].sigma = 400; });
  const dk = await drive('aim', 3000); out.k1 = await end();
  if (!out.k0.ok || out.k0.n !== 5 || !out.k0.s4 || !out.k0.s4.k || new Set(out.k0.s4.k).size !== 5 || out.k0.scores.join() !== '3,3,3,3,3' || out.k0.bestOf !== 1) f.push('2 killer set up: 5 players, different numbers, 3 lives ' + JSON.stringify(out.k0));
  else { if (dk !== 'done' || out.k1.won !== true || !out.k1.k[0].k || out.k1.k.slice(1).some(q => !q.out) || out.k1.recs !== 1 || out.k1.pts !== 0) f.push('2 killer: become a killer, knock all 4 out, one result ' + JSON.stringify({ dk, e: { won: out.k1.won, k: out.k1.k, recs: out.k1.recs } }));
    // the outs never throw again: after a player's last life, no visit of theirs
    const ghost = out.k1.vis.filter(v => v.out); if (ghost.length) f.push('2 a player who was out started a visit ' + JSON.stringify(ghost.slice(0, 3)));
    if (out.k1.vis.filter(v => v.ai).some(v => !/^D\d+$/.test(v.aim))) f.push('2 the locals aim at doubles ' + JSON.stringify(out.k1.vis.slice(0, 6))); }
  // 3 Killer, you go out: the locals steady, my darts off the board
  out.l0 = await start({ level: 0, week: 2 }, 'pub_killer'); await p.evaluate(() => { for (let i = 1; i < S.p.length; i++) S.p[i].sigma = 2; });
  const dl = await drive('miss', 4000); out.l1 = await end();
  if (dl !== 'done' || out.l1.won !== false || !out.l1.k[0].out || out.l1.recs !== 1) f.push('3 killer: you go out -> the night ends as a loss, one result ' + JSON.stringify({ dl, won: out.l1.won, k: out.l1.k, recs: out.l1.recs }));
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: Cricket night plays cricket in the real match (AI aims at cricket numbers, 2-0 with perfect darts, one result, no points); Killer night with 5 players plays killer (killer status, lives, the outs skip, last one in wins; going out ends it as a loss); S4 off has neither');
  console.log(JSON.stringify({ cricket: out.c1 && { won: out.c1.won, legs: out.c1.legs, chip: out.c0mid && out.c0mid.chip }, killer: out.k1 && out.k1.k, lost: out.l1 && out.l1.k }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
