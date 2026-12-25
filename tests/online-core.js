// The online match core (tc/look/60netcore.js), pure Node. usage: node tests/online-core.js
const C = require('../tc/look/60netcore.js'); const f = []; const ok = (c, m) => { if (!c) f.push(m); };
const at = l => { const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; if (l === 'BULL') return [0, 0]; if (l === '25') return [10, 0]; if (l === 'MISS') return [0, -200]; const m = l[0] === 'T' ? 103 : l[0] === 'D' ? 166 : 130, n = +l.replace(/^[TD]/, ''), a = ORD.indexOf(n) * 18 * Math.PI / 180; return [Math.sin(a) * m, -Math.cos(a) * m]; };
for (const l of ['T20', 'D20', '20', 'T19', 'D1', '5', 'BULL', '25', 'MISS']) ok(C.hit(...at(l)).label === l, 'bed ' + l);
const mk = (n, o) => Object.assign({ players: Array.from({ length: n }, (_, i) => ({ key: 'k' + i })), start: 501, legs: 3 }, o || {});
const run = (cfg, L) => { const list = []; L.forEach(([s, l], i) => { const [x, y] = at(l); list.push({ n: i, s, t: 'd', x: +x.toFixed(2), y: +y.toFixed(2) }); }); return { list, g: C.fold(cfg, list) }; };
{ // bull off: the closest throws first, whatever seat; then turns pass
  const r = run(mk(3), [[0, '25'], [1, '20'], [2, 'BULL']]); ok(r.g.phase === 'leg' && r.g.cur === 2 && r.g.starter === 2, 'bull winner starts');
  const r2 = run(mk(3), [[0, '25'], [1, '20'], [2, 'BULL'], [2, 'T20'], [2, 'T20'], [2, 'T20']]); ok(r2.g.cur === 0 && r2.g.p[2].score === 321 && r2.g.p[2].t180 === 1, '180 and the turn passes'); }
{ // 170 out, leg start rotates, match ends, busts restore
  const c = mk(2, { start: 170, legs: 3, bull: false, first: 1 }); const r = run(c, [[1, 'T20'], [1, 'T20'], [1, 'BULL'], [0, '20'], [0, '20'], [0, '20'], [1, 'T20'], [1, 'T20'], [1, '20']]);
  ok(r.g.p[1].legs === 1 && r.g.p[1].hf === 170 && r.g.starter === 0, '170 out'); ok(r.g.p[1].score === 30 && r.g.cur === 0, 'second leg');
  const b = run(c, [[1, 'T20'], [1, 'T20'], [1, 'T20']]); ok(b.g.p[1].score === 170 && b.g.p[1].busts === 1 && b.g.cur === 0, 'bust restores');
  const w = run(c, [[1, 'T20'], [1, 'T20'], [1, 'BULL'], [0, '1'], [0, '1'], [0, '1'], [1, 'T20'], [1, 'T20'], [1, 'BULL'], [0, 'T20']]); ok(w.g.done && w.g.winner === 1 && w.g.p[0].darts === 3, 'match over, late darts ignored'); }
{ // the same set in any order, with doubles, is the same board; a dart out of turn is ignored
  const c = mk(4, { start: 301, legs: 5 }); const L = []; let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const list = []; const g = C.game(c); let n = 0;
  while (!g.done && n < 3000) { const e = { n: n++, s: g.cur, t: 'd', x: +((rnd() - .5) * 120).toFixed(2), y: +(-103 + (rnd() - .5) * 140).toFixed(2) }; if (n === 200) { const x = { n: e.n, s: 3, t: 'x', r: 'gone' }; g.apply(x); list.push(x); if (g.cur !== e.s) { continue; } } if (n === 260) { const x = { n: e.n, s: 3, t: 'b' }; g.apply(x); list.push(x); } g.apply(e); list.push(e); }
  const sh = list.slice().sort(() => rnd() - .5); const m = []; C.merge(m, sh.slice(0, 80)); C.merge(m, sh); const a = C.fold(c, list), b = C.fold(c, m); ok(m.length === list.length, 'merge drops doubles'); ok(JSON.stringify(a.p) === JSON.stringify(b.p) && a.cur === b.cur && a.done === b.done, 'same set, same board (' + n + ' darts)');
  const bad = m.concat([{ n: 7, s: (m[7].s + 1) % 4, t: 'd', x: 0, y: -103 }]).sort(C.cmp); ok(JSON.stringify(C.fold(c, bad).p) === JSON.stringify(b.p), 'a dart out of turn does nothing'); }
{ // leaving: two players = a win; three = turns skipped, back in when they return; mid visit the turn passes
  const c = mk(2, { bull: false }); const g = C.fold(c, [{ n: 0, s: 0, t: 'd', x: 0, y: -103 }, { n: 1, s: 0, t: 'x', r: 'quit' }]); ok(g.done && g.winner === 1 && g.walkover && g.p[1].legs === 2, 'walkover');
  const t = C.fold(mk(3, { bull: false }), [{ n: 0, s: 0, t: 'd', x: 0, y: -103 }, { n: 1, s: 0, t: 'x' }]); ok(!t.done && t.cur === 1 && t.dart === 1, 'the turn passes when the thrower leaves');
  const v = C.fold(mk(3), [{ n: 0, s: 0, t: 'd', x: 0, y: 0 }, { n: 1, s: 1, t: 'x' }, { n: 2, s: 2, t: 'd', x: 50, y: 0 }]); ok(v.phase === 'leg' && v.cur === 0, 'someone leaves during the bull off'); }
{ // teams: one score a side
  const g = C.fold(mk(4, { teams: true, bull: false }), [...'012'].map((_, i) => ({ n: i, s: 0, t: 'd', x: 0, y: -103 })).concat([0, 1, 2].map(i => ({ n: 3 + i, s: 1, t: 'd', x: 0, y: -130 }))).concat([{ n: 6, s: 2, t: 'd', x: 0, y: -103 }])); ok(g.p[0].score === 261 && g.p[2].score === 261 && g.p[1].score === 441 && g.p[3].score === 441 && g.cur === 2, 'team score ' + g.p.map(p => p.score)); }
{ // double in
  const g = C.fold(mk(2, { din: true, bull: false }), [{ n: 0, s: 0, t: 'd', x: 0, y: -103 }, { n: 1, s: 0, t: 'd', x: 0, y: -166 }, { n: 2, s: 0, t: 'd', x: 0, y: -103 }]); ok(g.p[0].score === 401, 'double in ' + g.p[0].score); }
{ // records: one person, two ids; a match saved twice counts once; walkover; streak; night
  const now = Date.now(), row = (m, w, a, b, ago, o) => Object.assign({ created_at: new Date(now - ago * 3600e3).toISOString(), fmt: { mid: m }, winner: w === 0 ? a[0] : b[0], players: [{ pid: a[0], name: a[1], legs: 2 - (w === 1), avg: 60 }, { pid: b[0], name: b[1], legs: w === 1 ? 2 : 1, avg: 55, hf: 80 }] }, o || {});
  const H = ['u:1', 'Hayden Kelly'], D = ['u:2', 'David Marsh'], D2 = ['d:x', 'David'], L = ['u:3', 'Lee Carter']; const rows = [row('e', 0, H, D, 1), row('e', 0, H, D, 1), row('d', 0, H, D2, 2), row('c', 1, H, D, 3), row('b', 0, L, H, 30), row('a', 0, H, D, 40)];
  const K = C.clean(rows); ok(K.rows.length === 5, 'doubles out ' + K.rows.length); const h = C.h2h(K, 'u:1', 'u:2'); ok(h.w === 3 && h.l === 1 && h.run === 2, 'h2h ' + JSON.stringify([h.w, h.l, h.run])); ok(C.night(K, now).length === 3, 'night ' + C.night(K, now).length); const t = C.table(K.rows).sort(C.byWins); ok(t[0].name === 'Hayden' && t[0].w === 3 && t[0].l === 2 && t.length === 3, 'table ' + JSON.stringify(t.map(x => [x.name, x.w, x.l]))); }
if (f.length) { console.log('FAIL\n - ' + f.join('\n - ')); process.exit(1); } console.log('online core: all checks passed');
