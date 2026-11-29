// S4 EVERY FORMAT in the real match (tc/s4match.js, ?s4=1), Producer 29 Nov 16:30. Real game matches on the page: the AI throws for itself and
// for your partner; the test throws your darts with the game's own land().
//   1 Pub pairs league night (even week): the order is You, opp A, your partner, opp B, You ...; one team score each side (your partner's
//     darts come off your team's score); the scoreboard event carries the pairs rotation; finishing wins the leg for the team
//   2 the same league night on an odd week is singles (no partner)
//   3 the Worlds in sets: first to 3 sets of first to 3 legs; legs reset each set; set 2 starts with the other side; 3-0 in sets ends the
//     match as a win (the game's own result), 9 legs played; the leg intro says "Set N · Leg M"
//   4 Premier League night: first to 6 legs (best of 11); World Cup pairs: your partner is NZ's (fixed), the opposition alternates
//   5 ?s4=0: the same Pub night plays as Season 3 (no pairs, best of 3) and TOPS_S4MATCH is absent
// usage: node tests/s4-match.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const go = async q => { await p.goto('file://' + path.join(dir, 'index.html') + q); await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_CIRCUIT, null, { timeout: 180000 }); await p.waitForTimeout(1200); };
  // set up a career, book the event, start the real match (TOPS_S3._playNow -> beginMatch), record every visit's thrower
  const start = (k, id) => p.evaluate(({ k, id }) => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), cc = c.circuit; c.bank = 1e6; Object.assign(cc, k); c.tier = cc.level; persist(); const r = TOPS_S3.book(id); if (!r.ok) return { err: r };
    window.__vis = []; window.__ev = 0; window.__legs = [];
    if (!window.__hooked) { window.__hooked = 1; window.addEventListener('tops:s4board', () => { window.__ev++; });   // once per page: start() runs several matches
      const _el = endLeg; endLeg = function () { const x = _el.apply(this, arguments); try { window.__legs.push({ set: S.s4 && S.s4.sets ? S.s4.sets.setNo : 0, legs: S.p.map(q => q.legs), sets: S.s4 && S.s4.sets ? S.s4.sets.won.slice() : null, cur: S.cur, tier: (document.getElementById('introTier') || {}).textContent || '' }); } catch (e) {} return x; };
    const _st = startTurn; startTurn = function () { const x = _st.apply(this, arguments); try { if (S && !S.done) window.__vis.push({ bull: !!S.bull, cur: S.cur, who: S.cur === 0 ? (S.mateTurn ? 'mate:' + S.p[0].mate.name : 'me') : 'opp:' + S.p[1].name, team: S.p.map(q => q.score), leg: S.p.map(q => q.legs) }); } catch (e) {} return x; }; }
    TOPS_S3._playNow(); return { ok: true, bestOf: S && S.bestOf, pairs: !!(S && S.pairs), mate: S && S.p[0].mate ? S.p[0].mate.name : null, opp: S && S.p[1].disp, s4: S && S.s4 ? JSON.parse(JSON.stringify({ id: S.s4.id, sets: S.s4.sets, pair: S.s4.pair && { names: S.s4.pair.names, avgs: S.s4.pair.avgs } })) : null, api: !!window.TOPS_S4MATCH }; }, { k, id });
  // drive the match: my darts T20 until near the end, then D20 / quick (score set to 40) when `quick`; tap through leg intros
  const drive = async (quick, maxLoops, stopAt) => { for (let i = 0; i < maxLoops; i++) { const s = await p.evaluate(([quick, stopAt]) => { try { if (!S || S.done) return 'done';
      if (stopAt && window.__vis.length >= stopAt) return 'stop';
      if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
      if (S.cur === 0 && !S.mateTurn && !S.busy && !S.p[0].ai && S.view !== 1) { const me = S.p[0]; S.busy = true; if (quick) { me.score = 40; land(0, -166); } else if (me.score > 200) land(0, -103); else if (me.score - 20 >= 40) land(0, -60); else { me.score = 40; land(0, -166); } }
      const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }, [quick, stopAt]).catch(() => 'nav');
    if (s !== 'play') return s; await p.waitForTimeout(120); } return 'timeout'; };
  const state = () => p.evaluate(() => ({ done: !!(S && S.done), won: S ? S.won : null, legs: S ? S.p.map(q => q.legs) : null, sets: S && S.s4 && S.s4.sets ? JSON.parse(JSON.stringify(S.s4.sets)) : null, vis: window.__vis.slice(0, 40), ev: window.__ev, legLog: (window.__legs || []).slice(),
    view: window.TOPS_S4MATCH ? window.TOPS_S4MATCH.view() : null, chip: (() => { const e = document.getElementById('s4Chip'); return e && !e.hidden ? e.textContent : null; })(), tier: (document.getElementById('introTier') || {}).textContent || '' }));

  await go('?s3=1&s4=1');
  // 1 pairs night, week 2
  out.pairs0 = await start({ level: 0, week: 2 }, 'pub_night'); out.pairsDrive = await drive(false, 900, 8); out.pairs = await state();
  // 2 odd week singles
  out.single0 = await start({ level: 0, week: 3 }, 'pub_night');
  // 3 Worlds in sets (quick legs)
  out.sets0 = await start({ level: 6, week: 52, grants: { 6: 1 } }, 'worlds'); out.setsMid = null;
  { let r; for (let i = 0; i < 40; i++) { r = await drive(true, 60, 0); const s = await state(); if (s.chip && !out.setsChip) out.setsChip = s.chip; if (s.sets && s.sets.setNo === 2 && !out.setsMid) out.setsMid = s; if (r === 'done' || s.done) break; } out.setsDrive = r; out.sets = await state(); }
  // 4 Premier League night, World Cup pairs
  out.pl0 = await start({ level: 6, week: 8, grants: { 6: 1 } }, 'pl_night');
  out.wc0 = await start({ level: 6, week: 23, grants: { 6: 1 } }, 'wc_pairs'); out.wcDrive = await drive(false, 900, 6); out.wc = await state();
  // 5 S4 off
  await go('?s3=1&s4=0'); out.off0 = await start({ level: 0, week: 2 }, 'pub_night');
  await b.close();

  const P = out.pairs0, V = out.pairs.vis.map(v => v.who);
  if (!P.ok || !P.pairs || !P.mate || P.bestOf !== 3 || !P.s4 || !P.s4.pair) f.push('1 pairs night set up ' + JSON.stringify(P));
  else { const [A, B] = P.s4.pair.names, want = V[0] === 'me' ? ['me', 'opp:' + A, 'mate:' + P.mate, 'opp:' + B, 'me', 'opp:' + A, 'mate:' + P.mate, 'opp:' + B] : ['opp:' + A, 'me', 'opp:' + B, 'mate:' + P.mate, 'opp:' + A, 'me', 'opp:' + B, 'mate:' + P.mate];   // the game picks who starts leg 1; each side's first player leads
    if (JSON.stringify(V.slice(0, 8)) !== JSON.stringify(want)) f.push('1 pairs order ' + JSON.stringify(V.slice(0, 8)) + ' want ' + JSON.stringify(want));
    const m = out.pairs.vis; const mateIdx = m.findIndex(v => v.who.startsWith('mate')); if (mateIdx < 0 || !(m[mateIdx + 1] && m[mateIdx + 1].team[0] <= m[mateIdx].team[0])) f.push('1 the partner throws off the team score ' + JSON.stringify(m.slice(0, 5)));
    if (!out.pairs.chip || !/ to throw · .+ next$/.test(out.pairs.chip)) f.push('1 pairs chip ' + out.pairs.chip);
    const v = out.pairs.view; if (!v || v.format !== 'pairs' || !v.rotation || v.rotation.length !== 4 || !v.sides[0].name.includes(' + ') || !(out.pairs.ev > 4)) f.push('1 scoreboard model/event ' + JSON.stringify({ v, ev: out.pairs.ev })); }
  if (!out.single0.ok || out.single0.pairs || out.single0.mate) f.push('2 odd week singles ' + JSON.stringify(out.single0));
  const S3 = out.sets, z = S3.sets;
  if (!out.sets0.ok || out.sets0.bestOf !== 99 || !out.sets0.s4 || !out.sets0.s4.sets || out.sets0.s4.sets.toWin !== 3 || out.sets0.s4.sets.legs !== 3) f.push('3 Worlds set up ' + JSON.stringify(out.sets0));
  else { if (!out.setsChip || !/^Set \d · Sets \d–\d · first to 3$/.test(out.setsChip)) f.push('3 the sets chip shows the set score ' + out.setsChip);
    if (!S3.done || S3.won !== true || !z || JSON.stringify(z.won) !== '[3,0]' || z.log.length !== 3) f.push('3 sets 3-0 ends the match as a win ' + JSON.stringify({ done: S3.done, won: S3.won, z, drive: out.setsDrive }));
    const L = S3.legLog, k2 = L.findIndex(x => x.set === 2); const a = L[k2];
    if (k2 < 0 || JSON.stringify(a.legs) !== '[0,0]' || !/^Set 2 · Leg 1/.test(a.tier) || a.cur !== 1) f.push('3 set 2: legs reset, the intro says Set 2 · Leg 1, the other side starts it ' + JSON.stringify(L.slice(0, 5)));
    const l2 = L[1]; if (!l2 || l2.set !== 1 || l2.cur !== 0 || !/Set 1 · Leg 3/.test(l2.tier)) f.push('3 inside a set legs alternate (set 1 leg 3: You again) ' + JSON.stringify(L.slice(0, 3)));
    if (L.length < 8) f.push('3 nine legs: the log has ' + L.length + ' leg ends before the match end'); }
  if (!out.pl0.ok || out.pl0.bestOf !== 11 || out.pl0.pairs) f.push('4 Premier League night first to 6 ' + JSON.stringify(out.pl0));
  if (!out.wc0.ok || !out.wc0.pairs || out.wc0.mate !== 'Haupai Puha' || out.wc0.bestOf !== 7) f.push('4 World Cup pairs ' + JSON.stringify(out.wc0));
  else { const w = out.wc.vis.map(v => v.who), [A, B] = out.wc0.s4.pair.names; if (JSON.stringify(w.slice(0, 4)) !== JSON.stringify(['me', 'opp:' + A, 'mate:Haupai Puha', 'opp:' + B])) f.push('4 World Cup order ' + JSON.stringify(w.slice(0, 6))); }
  if (!out.off0.ok || out.off0.pairs || out.off0.bestOf !== 3 || out.off0.s4 || out.off0.api) f.push('5 S4 off: Season 3 night ' + JSON.stringify(out.off0));
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: pairs nights play You, A, partner, B with team scores; odd weeks singles; the Worlds first to 3 sets of 3 legs (legs reset, set starters alternate, 3-0 = win); Premier League nights best of 11; World Cup pairs with NZ\'s partner; S4 off = Season 3');
  console.log(JSON.stringify({ pairs: V.slice(0, 8), sets: out.sets.sets, legLog: out.sets.legLog.map(x => x.set + ':' + x.legs.join('-') + ':' + x.cur), wc: out.wc.vis.slice(0, 6).map(v => v.who) }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
