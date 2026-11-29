// S4 Pub nights, the rules dart by dart in the real match (tc/s4match.js, ?s4=1; ChatGPT round 1 on Killer/Cricket, P1-1..P1-4).
// Every dart is scripted (per seat, per leg) so the rules are checked exactly; the locals throw with a near-zero spread and the game's own
// aiming, flight, visits and turns run as normal. Bounce-outs are off for the script.
//   1 CRICKET: excess marks on the closing dart score; a number both sides have closed scores nothing; inner + outer bull marks (2 + 1);
//     closing everything while behind doesn't end the leg; the next scoring dart wins it and the visit stops; the AI wins leg 2; leg 3 (the
//     decider) starts from clean marks and points; 2-1 to you; one result. The AI's aim when it has closed everything but is behind: score.
//   2 KILLER, the scheduler: locals go out at different places in the order (2nd, 3rd, 4th, 5th seat); an AI killer knocks out another AI;
//     a killer on one life hitting their own double goes out and the visit stops on that dart; an elimination on dart 1; the outs never
//     start a visit; the last local knocks themselves out and the night is YOURS; one result, one prize.
//   3 KILLER, you go out on an AI's dart 1: the night ends there as a loss, one result.
//   4 x01 statistics stay x01 (P1-1): no change to the career average, 180s, bests, recent averages, achievements or the x01 form meter.
//   5 a Killer night then a normal 501 night: two seats, no format state, the x01 aim, the plain legs board (nothing of Killer's left).
//   6 the format board (Experience's boards via tc/s4boards.js; docked during your visit): cricket shows both sides' marks on every
//     number; killer shows every double, lives and killer status.
// usage: node tests/s4-match-pub-rules.js [dir]
if (!process.env.TOPS_KILLER_CRICKET) { console.log('PASS (skipped): Killer and Cricket are off in Season 4 (Hayden, 30 Nov): the events are not on any calendar, their code stays inert. tests/s4-no-killer-cricket.js checks they stay off.'); process.exit(0); }
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4MATCH && window.TOPS_FORMATS, null, { timeout: 180000 }); await p.waitForTimeout(1000);
  // the script: window.__q[leg][seat] = labels (or {x,y}); an empty queue throws '1' (a single 1: nothing in cricket or killer)
  await p.evaluate(() => { save.quick = true; boDecide = () => false; window.__log = []; window.__cam = 0;
    const legNo = () => S.p.reduce((a, q) => a + (q.legs || 0), 0) - (S.s4 && S.s4.sets ? 0 : 0);
    window.__peek = () => { const q = window.__q && window.__q[legNo()] && window.__q[legNo()][S.cur]; return q && q.length ? q[0] : '1'; };
    const _af = aimFor; aimFor = function (sc, d) { if (window.__q && S && S.s4 && (S.s4.cr || S.s4.k) && !S.done) { const x = window.__peek(); return typeof x === 'string' ? x : '25'; } return _af.apply(this, arguments); };
    window.__realAim = _af;
    const _ld = land; land = function (x, y) { if (S && S.bull) return _ld.apply(this, arguments); const leg = legNo(), cur = S.cur, dart = S.dart, q = window.__q && window.__q[leg] && window.__q[leg][cur];
      const lbl = q && q.length ? q.shift() : '1'; const r = _ld.apply(this, arguments);
      try { const z = S.s4; window.__log.push({ leg, cur, dart, lbl: typeof lbl === 'string' ? lbl : 'raw', pts: z.cr ? z.cr.points.slice() : null, m25: z.cr ? z.cr.marks[0][25] : null,
        lives: z.k ? z.k.players.map(q => q.out ? -1 : q.lives) : null, killers: z.k ? z.k.players.map(q => q.killer) : null, legs: S.p.map(q => q.legs) }); } catch (e) {}
      return r; };
    const _cam = careerAfterMatch; careerAfterMatch = function () { window.__cam++; return _cam.apply(this, arguments); };
    window.__vis = []; const _st = startTurn; startTurn = function () { const r = _st.apply(this, arguments); try { const lv = window.__vis[window.__vis.length - 1]; if (S && !S.done && !S.bull && (!lv || lv.t !== S.turnN)) window.__vis.push({ t: S.turnN, cur: S.cur, out: !!(S.s4 && S.s4.k && S.s4.k.players[S.cur].out) }); } catch (e) {} return r; }; });
  const stats = () => p.evaluate(() => { const c = career(), st = save.st2 || {}; return JSON.stringify({ pts: c.pts || 0, darts: c.darts || 0, t180: c.t180 || 0, best: c.best || null, recent: c.recent || null, feats: c.feats || null,
    ach: Object.keys(save.ach || {}).sort(), form: st.form || null, v: st.v || null, respect: c.respect || 0 }); });
  const start = (k, id) => p.evaluate(({ k, id }) => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), cc = c.circuit; c.bank = 500; Object.assign(cc, k); c.tier = 0; persist(); const r = TOPS_S3.book(id); if (!r.ok) return { err: r, cal: TOPS_S3.view().calendar.map(e => e.id) };
    window.__log = []; window.__vis = []; window.__cam = 0; window.__n0 = cc.history.length + (cc.live ? cc.live.results.length : 0); window.__bank0 = c.bank; TOPS_S3._playNow();
    for (let i = 1; i < S.p.length; i++) S.p[i].sigma = 0.01;   // the locals hit what they aim at (the script)
    return { ok: true, n: S.p.length, nums: S.s4 && S.s4.k ? S.s4.k.players.map(q => q.number) : null }; }, { k, id });
  const drive = async max => { for (let i = 0; i < max; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done';
      if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; if (S.bull) { land(0, 0); return 'play'; } const a = window.__peek(); const t = typeof a === 'string' ? targetPoint(a) : a; land(t.x, t.y); }
      const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
    if (s !== 'play') return s; await p.waitForTimeout(60); } return 'timeout'; };
  const end = () => p.evaluate(() => { const k = career().circuit; return { won: S.won, legs: S.p.map(q => q.legs), recs: k.history.length + (k.live ? k.live.results.length : 0) - window.__n0, cam: window.__cam,
    bank: career().bank - window.__bank0, prize: S.s3res ? S.s3res.prize || 0 : null, log: window.__log.slice(), vis: window.__vis.slice() }; });

  // 1 CRICKET. Leg 1 (me 13 darts, them 12), leg 2 theirs, leg 3 mine.
  const OB = { x: 0, y: -11 };   // the outer bull (25): targetPoint has no outer-bull aim, so the script throws at the ring itself
  out.c0 = await start({ level: 0, week: 3 }, 'pub_cricket');
  out.s0 = await stats();
  await p.evaluate(OB => { window.__q = [
    [['D20', 'T20', '1', 'T20', 'BULL', OB, 'T19', 'T18', 'T17', 'T16', 'T15', 'T20', 'T15'], ['T19', 'T19', 'T19', '1', '1', '1', 'T20', 'T20', '1']],
    [[], ['T20', 'T19', 'T18', 'T17', 'T16', 'T15', 'BULL', 'BULL']],
    [['T20', 'T19', 'T18', 'T17', 'T16', 'T15', 'BULL', 'BULL'], []]]; }, OB);
  out.cb = null; { await drive(40); out.cb = await p.evaluate(() => { const d = (() => { const d = document.createElement('div'); d.innerHTML = window.TOPS_S4BOARDS ? TOPS_S4BOARDS.html() : ''; return d; })(); return { text: d.textContent, shown: TOPS_S4BOARDS.shown(), mode: TOPS_S4BOARDS.mode(), html: d.innerHTML }; }); }
  const dc = await drive(4000); out.c1 = await end(); out.s1 = await stats();
  if (!out.c0.ok) f.push('1 cricket set up ' + JSON.stringify(out.c0));
  else { const L = out.c1.log, mine = (leg, n) => L.filter(e => e.leg === leg && e.cur === 0)[n], theirs = (leg, n) => L.filter(e => e.leg === leg && e.cur === 1)[n];
    const a = mine(0, 1); if (!a || a.pts[0] !== 40) f.push('1 excess marks on the closing dart score (D20 then T20 = closed + 40) ' + JSON.stringify(a));
    const t5 = theirs(0, 7); if (!t5 || t5.pts[1] !== 114) f.push('1 a number both sides have closed scores nothing (their T20 x2 after mine) ' + JSON.stringify(t5));
    const m6 = mine(0, 5); if (!m6 || m6.m25 !== 3 || m6.pts[0] !== 100) f.push('1 inner + outer bull = 3 bull marks; my T20 into their open 20 scored ' + JSON.stringify(m6));
    const m12 = mine(0, 11); if (!m12 || m12.pts[0] !== 100) f.push('1 my T20 once both closed: no points ' + JSON.stringify(m12));
    if (!m12 || m12.legs[0] !== 0 || !(m12.pts[0] < m12.pts[1])) f.push('1 all closed while behind: the leg goes on ' + JSON.stringify(m12));
    const n0 = L.filter(e => e.leg === 0 && e.cur === 0).length, m13 = mine(0, 12); if (n0 !== 13 || !m13 || m13.legs[0] !== 1) f.push('1 the next scoring dart wins the leg and the visit stops (13 darts of mine in leg 1) ' + JSON.stringify({ n0, m13 }));
    const l2 = L.filter(e => e.leg === 1 && e.cur === 1); if (!l2.length || l2[l2.length - 1].legs[1] !== 1 || l2.length !== 8) f.push('1 the AI closes everything and wins leg 2 on its 8th dart ' + JSON.stringify(l2.slice(-2)));
    const l3 = L.filter(e => e.leg === 2); const f3 = l3[0]; if (!f3 || (f3.cur === 0 ? f3.pts[1] !== 0 : f3.pts[0] !== 0) || l3.some(e => e.cur === 1 && e.pts[1] !== 0)) f.push('1 the deciding leg starts from clean marks and points ' + JSON.stringify(l3.slice(0, 3)));
    if (dc !== 'done' || out.c1.won !== true || out.c1.legs.join() !== '2,1') f.push('1 cricket 2-1 to you ' + JSON.stringify({ dc, won: out.c1.won, legs: out.c1.legs }));
    if (out.c1.recs !== 1 || out.c1.cam !== 1) f.push('1 one result ' + JSON.stringify({ recs: out.c1.recs, cam: out.c1.cam }));
    if (out.s1 !== out.s0) f.push('4 cricket: x01 stats untouched ' + JSON.stringify({ before: out.s0, after: out.s1 }));
    if (!out.cb.shown || !/Cricket/.test(out.cb.text) || !/20.*19.*18.*17.*16.*15.*B/.test(out.cb.text) || (out.cb.mode === 'dock' && (out.cb.html.match(/<tr/g) || []).length !== 3) || (out.cb.mode === 'full' && !/YOU/i.test(out.cb.text)))   /* docked (your visit): the compact 3-row grid; full (theirs, CI timing): the designed board */ f.push('6 cricket board: both sides, every number ' + JSON.stringify(out.cb)); }
  // the AI's cricket aim when it has closed everything but is behind: a number it owns (or any it can score on), never a dead one
  out.ai = await p.evaluate(() => { const R = TOPS_FORMATS.cricket({ legs: 1, sides: [{ name: 'a' }, { name: 'b' }] }); S = S || {}; const s0 = S.s4, c0 = S.cur, d0 = S.done;
    [20, 19, 18, 17, 16, 15, 25].forEach(n => { R.marks[1][n] = 3; R.marks[0][n] = n === 20 ? 1 : 3; }); R.points = [90, 30]; S.s4 = { cr: R }; S.cur = 1; S.done = false;
    const a = window.__realAim(0, 3); R.points = [10, 30]; const b2 = window.__realAim(0, 3); S.s4 = s0; S.cur = c0; S.done = d0; return [a, b2]; });
  if (out.ai[0] !== 'T20') f.push('1 the AI, all closed and behind: scores on the number you still have open ' + JSON.stringify(out.ai));

  // 2 KILLER, the scheduler (5 seats, 3 lives)
  out.k0 = await start({ level: 0, week: 1 }, 'pub_killer'); out.ks0 = await stats();
  if (!out.k0.ok || out.k0.n !== 5) f.push('2 killer set up ' + JSON.stringify(out.k0));
  else { await p.evaluate(() => { const n = S.s4.k.players.map(q => 'D' + q.number), x = '1';
      window.__q = [[
        [n[0], x, x, n[4], n[4], x, n[4], x, x, x, x, x],   // me: killer; P4 to 1 life; P4 out on dart 1; then nothing
        [n[1], x, x, n[2], n[2], n[2], n[1], n[1], x, n[1]], // Tama: killer; knocks P2 out (an AI killer on an AI); self-hits to 1; then her own double: out, the last local -> you win
        [n[2], x, x],                                         // killer, then out before her next turn
        [n[3], x, x, n[3], n[3], x, n[3], x, x],              // killer; self-hits to 1; own double on dart 1: out, the visit stops
        [x, x, x, x, x, x]]]; });
    await p.waitForTimeout(200); out.kb = await p.evaluate(() => { const d = (() => { const d = document.createElement('div'); d.innerHTML = window.TOPS_S4BOARDS ? TOPS_S4BOARDS.html() : ''; return d; })(); return { text: d.textContent, mode: TOPS_S4BOARDS.mode(), cells: d.querySelectorAll('.kp>div').length || d.querySelectorAll('.kr').length }; });
    const dk = await drive(4000); out.k1 = await end(); out.ks1 = await stats();
    const L = out.k1.log, seat = i => L.filter(e => e.cur === i);
    if (dk !== 'done' || out.k1.won !== true || out.k1.recs !== 1 || out.k1.cam !== 1) f.push('2 the last local knocks themselves out: the night is yours, one result ' + JSON.stringify({ dk, won: out.k1.won, recs: out.k1.recs, cam: out.k1.cam, last: L.slice(-3) }));
    if (!(out.k1.prize > 0) || out.k1.bank !== out.k1.prize) f.push('2 one prize, paid once ' + JSON.stringify({ prize: out.k1.prize, bank: out.k1.bank }));
    const p2 = seat(1)[5]; if (!p2 || p2.lives[2] !== -1) f.push('2 an AI killer knocks out another AI ' + JSON.stringify(p2));
    const me7 = seat(0)[6]; if (!me7 || me7.dart !== 1 || me7.lives[4] !== -1) f.push('2 an elimination on dart 1 ' + JSON.stringify(me7));
    const p3 = seat(3); if (p3.length !== 7 || p3[6].lives[3] !== -1 || p3[6].dart !== 1) f.push('2 a killer on one life hits their own double: out, and the visit stops on that dart ' + JSON.stringify(p3.slice(-2)));
    const p1 = seat(1); if (p1.length !== 10 || p1[9].dart !== 1 || p1[9].lives[1] !== -1) f.push('2 the last local goes out on her own double, dart 1, and nothing more is thrown ' + JSON.stringify(p1.slice(-2)));
    if (seat(2).length !== 3 || seat(4).length !== 6) f.push('2 the outs never throw again ' + JSON.stringify({ p2: seat(2).length, p4: seat(4).length }));
    const ghost = out.k1.vis.filter(v => v.out); if (ghost.length) f.push('2 a player who was out started a visit ' + JSON.stringify(ghost.slice(0, 3)));
    const order = out.k1.vis.map(v => v.cur).join(''); if (order !== '01234013401301') f.push('2 the turn order skips the outs and nothing else ' + order);
    if (out.ks1 !== out.ks0) f.push('4 killer: x01 stats untouched ' + JSON.stringify({ before: out.ks0, after: out.ks1 }));
    if (out.kb.cells !== 5 || !/D\d+/.test(out.kb.text) ||  !/Killer · 5 left/.test(out.kb.text)) f.push('6 killer board: every double, lives and status ' + JSON.stringify(out.kb)); }

  // 3 KILLER, you go out on Tama's first dart
  out.l0 = await start({ level: 0, week: 2 }, 'pub_killer');
  if (out.l0.ok) { await p.evaluate(() => { const n = S.s4.k.players.map(q => 'D' + q.number), x = '1'; window.__q = [[[x, x, x, x, x, x], [n[1], n[0], n[0], n[0], x, x], [x, x, x], [x, x, x], [x, x, x]]]; });
    const dl = await drive(3000); out.l1 = await end(); const t = out.l1.log.filter(e => e.cur === 1);
    if (dl !== 'done' || out.l1.won !== false || out.l1.recs !== 1 || out.l1.cam !== 1 || t.length !== 4 || t[3].dart !== 1 || out.l1.log.slice(-1)[0].cur !== 1) f.push('3 you go out on an AI dart 1: the night ends there, a loss, one result ' + JSON.stringify({ dl, won: out.l1.won, recs: out.l1.recs, cam: out.l1.cam, t })); }
  else f.push('3 set up ' + JSON.stringify(out.l0));

  // 5 then a normal 501 night (Pub night, odd week: singles)
  out.n = await p.evaluate(() => { window.__q = null; save.authSeen = true; const c = career(), cc = c.circuit; c.bank = 500; cc.week = 5; cc.live = null; persist();
    const cal = TOPS_S3.view().calendar.map(e => e.id); const id = cal.find(x => x === 'pub_night') || cal.find(x => !/killer|cricket/.test(x)); const r = TOPS_S3.book(id); if (!r.ok) return { err: r, cal };
    TOPS_S3._playNow(); const v = TOPS_S4MATCH.view();
    return { id, n: S.p.length, k: !!(S.s4 && S.s4.k), cr: !!(S.s4 && S.s4.cr), cls: document.body.className.match(/s4-(cricket|killer)/g), aim: aimFor(501, 3), score: S.p[0].score, board: v && v.format, kboard: /Killer|>D\d+</.test(TOPS_S4BOARDS.html()) ? TOPS_S4BOARDS.html().replace(/<[^>]+>/g, ' ').slice(0, 300) : false }; });
  if (!out.n.id || out.n.n !== 2 || out.n.k || out.n.cr || out.n.cls || out.n.aim !== 'T20' || out.n.score !== 501 || out.n.board !== 'legs' || out.n.kboard) f.push('5 a 501 night after Killer: 2 seats, no format state, x01 aim, the legs board (no killer board left) ' + JSON.stringify(out.n));
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: cricket rules dart by dart (excess marks, dead numbers, both bulls, closed-but-behind, clean decider, AI wins a leg, 2-1, AI scores when closed and behind); killer scheduler (outs at seats 2-5, AI on AI, self-out on one life stops the visit, dart-1 outs, last local self-out = your win, one result and prize; you out on an AI dart 1 = loss); x01 stats untouched; 501 next night is clean; format boards show marks / doubles, lives, status');
  console.log(JSON.stringify({ board: out.cb && out.cb.text, kboard: out.kb && out.kb.text, order: out.k1 && out.k1.vis.map(v => v.cur).join('') }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
