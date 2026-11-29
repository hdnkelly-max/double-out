// S4 group stages as real round robins (tc/circuit.js S4 rule + tc/s4groups.js, ?s4=1).
//   1 Circuit (Node): with S4 all three group games are played (no early exit after 2 wins or 2 losses); the table's verdict (lv.gThrough)
//     decides; without one (the pacing harness) 2 wins of 3 go through; Season 3 (no flag) is unchanged (2 wins / 2 losses end it)
//   2 Page: an Opens event's group of four, through the game's own result path:
//     - your three opponents are your fixtures, three different players, the same group after a reload
//     - after each game the table has your result and the round's other game (complete rounds), points 2 a win
//     - after the third the Circuit goes through exactly when the table puts you top 2 (two scenarios: W W L and L L W)
//     - TOPS_S4GROUP.view() is the 'group' board's view; Experience's board renders it
// usage: node tests/s4-groups.js [dir]
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const load = file => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
{ const C = load('tc/circuit.js'); const id = C.LEVELS[2].events.find(e => e.kind === 'groupko').id;
  const run = (s4, res, gThrough) => { C.setS4(s4); const c = C.newCareer({ level: 2, week: 10, bank: 99999 }); const b = C.book(c, id); if (!b.ok) return { err: b }; const seen = [];
    for (let i = 0; i < res.length && c.live; i++) { if (i === 2 && gThrough != null) c.live.gThrough = gThrough; const r = C.result(c, res[i]); seen.push(r && (r.done ? 'done:' + r.fin : r.through ? 'through' : 'next')); } return { seen, round: c.live ? c.live.rounds[c.live.round] : 'out' }; };
  const a = run(true, [1, 1, 0]); if (a.seen.join() !== 'next,next,through' || a.round === 'G') f.push('1 S4: all three games, 2 wins of 3 through without a verdict ' + JSON.stringify(a));
  const b = run(true, [1, 1, 0], false); if (b.seen.join() !== 'next,next,done:G') f.push('1 S4: the table says out -> out ' + JSON.stringify(b));
  const c2 = run(true, [0, 0, 1], true); if (c2.seen.join() !== 'next,next,through') f.push('1 S4: the table says through -> through ' + JSON.stringify(c2));
  const d = run(false, [1, 1]); if (d.seen.join() !== 'next,next' || d.round === 'G') f.push('1 Season 3: 2 wins end the group as before ' + JSON.stringify(d));
  out.node = { a, b, c2, d }; }
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const load2 = async () => { await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=1'); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_S4GROUP, null, { timeout: 180000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {}; }); };
  const play = won => p.evaluate(async won => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 60 && !(S && S.bull); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
    const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2), opp = op.name; Object.assign(me, { pts: 600, darts: 36 }); Object.assign(op, { pts: 600, darts: 36 });
    if (won) { me.legs = need; op.legs = need - 1; S.lastLegWinner = { name: me.name, out: 32, darts: 18 }; } else { op.legs = need; me.legs = need - 1; S.lastLegWinner = { name: opp, out: 40, darts: 20 }; }
    endLeg(); await W(400); const k = career().circuit, v = TOPS_S4GROUP.view(); return { opp, need, v, live: k.live ? { round: k.live.rounds[k.live.round], g: k.live.g } : null, hist: k.history.slice(-1)[0] }; }, won);
  for (const [nm, seq] of [['WWL', [1, 1, 0]], ['LLW', [0, 0, 1]]]) {
    await load2();
    out[nm] = { s: await p.evaluate(() => { newCareer(); const c = career(); c.bank = 90000; c.circuit.week = 10; c.circuit.level = 2; c.tier = 2; persist(); const e = TOPS_S3.view().calendar.find(x => TOPS_CIRCUIT.eventOf(x.id).kind === 'groupko'); const r = TOPS_S3.book(e.id); const G = TOPS_S4GROUP.group(); return { id: e.id, ok: r.ok, players: G && G.players, opp: TOPS_S3.view().live.opp.name }; }) };
    const games = []; for (let i = 0; i < 3; i++) { games.push(await play(seq[i])); if (i === 0) { await load2(); out[nm].reload = await p.evaluate(() => { const G = TOPS_S4GROUP.group(); return { players: G.players, results: G.g.results.length }; }); } }
    out[nm].games = games; const s = out[nm].s, G0 = s.players;
    if (!s.ok || !G0 || G0.length !== 4 || new Set(G0).size !== 4 || s.opp !== G0[games[0] && G0.indexOf(games[0].opp)]) f.push(`2 ${nm}: a group of four, tonight's opponent is your fixture ` + JSON.stringify(s));
    const opps = games.map(g => g.opp); if (new Set(opps).size !== 3 || opps.some(o => !G0.includes(o) || o === G0[0])) f.push(`2 ${nm}: three different group opponents ` + JSON.stringify(opps));
    if (!out[nm].reload || JSON.stringify(out[nm].reload.players) !== JSON.stringify(G0) || out[nm].reload.results !== 2) f.push(`2 ${nm}: the same group after a reload, round 1 complete (2 results) ` + JSON.stringify(out[nm].reload));
    games.forEach((g, i) => { const rows = g.v && g.v.rows; const played = rows ? rows.reduce((a, r) => a + r.p, 0) : 0; if (played !== (i + 1) * 4) f.push(`2 ${nm}: after game ${i + 1} the table has ${played / 2} games (want ${(i + 1) * 2}) ` + JSON.stringify(rows)); });
    const last = games[2], me = last.v && last.v.rows.find(r => r.name === G0[0]); const through = !!(me && me.pos <= 2); const went = !!(last.live && last.live.round !== 'G');
    if (!last.v || !last.v.done || through !== went || (!went && (!last.hist || last.hist.fin !== 'G'))) f.push(`2 ${nm}: the Circuit follows the table (top 2 through) ` + JSON.stringify({ me, live: last.live, hist: last.hist }));
    if (me && me.pts !== 2 * seq.reduce((a, x) => a + x, 0)) f.push(`2 ${nm}: 2 points a win ` + JSON.stringify(me));
    out[nm].html = await p.evaluate(() => TOPS_BOARDS.render(TOPS_S4GROUP.view(), { me: (save.name || 'You').split(' ')[0] }).length); if (!(out[nm].html > 500)) f.push('2 the group board renders');
  }
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: S4 groups play all three games and the table decides (harness fallback 2 of 3; Season 3 unchanged); in the page a group of four, three different fixtures, the same group after a reload, complete rounds on the table, the Circuit follows the table (W W L and L L W), 2 points a win, the board renders');
  console.log(JSON.stringify({ node: out.node, WWL: out.WWL && out.WWL.games.map(g => g.opp + ' ' + (g.live ? g.live.round : g.hist && g.hist.fin)), LLW: out.LLW && out.LLW.games.map(g => g.opp + ' ' + (g.live ? g.live.round : g.hist && g.hist.fin)), tbl: out.LLW && out.LLW.games[2].v && out.LLW.games[2].v.rows.map(r => r.pos + ' ' + r.name + ' ' + r.pts + ' ' + r.diff) }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
