// TOPS Masters state machine (doc 139): fixtures, table, final, earned-only trophy, no mutation. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const M = require(path.join(dir, 'tc/s4masters.js')); const f = [];
const P = ['h', 'j', 'p', 'm']; let m = M.create('mx1', 4, P, { names: { h: 'Hayden', j: 'Joel', p: 'Phil', m: 'Matt' } });
if (m.state !== 'league' || m.fixtures.length !== 12) f.push('12 fixtures ' + m.fixtures.length);
const pairs = {}; m.fixtures.forEach(x => { const k = [x.a, x.b].sort().join(); pairs[k] = (pairs[k] || 0) + 1; }); if (Object.keys(pairs).length !== 6 || Object.values(pairs).some(n => n !== 2)) f.push('every pair twice');
const per = {}; m.fixtures.forEach(x => { per[x.round + x.a] = 1; per[x.round + x.b] = 1; }); [1, 2, 3, 4, 5, 6].forEach(r => { const c = m.fixtures.filter(x => x.round === r); if (c.length !== 2 || new Set(c.flatMap(x => [x.a, x.b])).size !== 4) f.push('round ' + r + ' has everyone once'); });
if (M.create('x', 1, ['a', 'b', 'c']).state !== 'signup' || M.create('x', 1, ['a', 'a', 'b', 'c']).state !== 'signup') f.push('needs four distinct players');
// play: Hayden wins everything 2-0, Joel beats Phil and Matt, Phil beats Matt
const result = (x) => { const hw = x.a === 'h' || x.b === 'h' ? 'h' : (x.a === 'j' || x.b === 'j') ? 'j' : 'p'; return hw; };
const snap = JSON.stringify(m); let r = M.report(m, 'f1', m.fixtures[0].a, [2, 0]); if (!r.ok || JSON.stringify(m) !== snap) f.push('report mutated the input or failed');
if (M.report(m, 'f1', 'zz', [2, 0]).ok || M.report(m, 'nope', 'h', [2, 0]).ok || M.report(m, 'f1', m.fixtures[0].a, [1, 2]).ok || M.report(m, 'f1', m.fixtures[0].a, null).ok) f.push('bad reports must be refused');
m = r.masters; const again = M.report(m, 'f1', m.fixtures[0].a, [2, 0]); if (!again.ok || !again.already) f.push('same result twice is a no-op'); if (M.report(m, 'f1', m.fixtures[0].b, [0, 2]).ok) f.push('a played fixture cannot change');
m.fixtures.slice(1).forEach(x => { const w = result(x), L = w === x.a ? [2, 0] : [0, 2]; const rr = M.report(m, x.id, w, L); if (!rr.ok) f.push('play ' + x.id + ' ' + rr.why); else m = rr.masters; });
// f1 was played by whoever was A (not forced to Hayden): table must still be consistent
const t = M.table(m); if (t.length !== 4 || t.reduce((s, x) => s + x.p, 0) !== 24 || t.reduce((s, x) => s + x.pts, 0) !== 24) f.push('table totals');
if (m.state !== 'final' || !m.final || m.final.a !== t[0].pid || m.final.b !== t[1].pid) f.push('final is 1st v 2nd: ' + JSON.stringify(m.final));
if (m.playoffs[0].a !== t[2].pid || m.playoffs[0].b !== t[3].pid) f.push('third-place match 3rd v 4th');
if (M.nextFor(m, t[0].pid).id !== 'final' || M.nextFor(m, t[3].pid) !== null) f.push('nextFor');
if (M.trophy(m) !== null) f.push('no trophy before the final');
if (M.reportFinal(m, 'zz').ok) f.push('final winner must be a finalist');
const done = M.reportFinal(m, t[1].pid); if (!done.ok || done.masters.state !== 'done' || done.masters.champion !== t[1].pid) f.push('final result');
const tr = M.trophy(done.masters); if (!tr || tr.pid !== t[1].pid || tr.id !== 'masters_4' || !tr.earnedOnly) f.push('earned-only champion trophy ' + JSON.stringify(tr));
// tiebreak: stable and total (no ties left, pos 1..4)
if (t.map(x => x.pos).join() !== '1,2,3,4') f.push('positions');
// ChatGPT review: forfeits, unfinished season, trophy exactly once
{ const m0 = M.create('mxf', 4, P, {}), a = m0.fixtures[0], snapF = JSON.stringify(m0); const r1 = M.forfeit(m0, a.id, a.a); if (!r1.ok || JSON.stringify(m0) !== snapF) f.push('forfeit ok and no mutation');
  const g = r1.masters.fixtures[0]; if (g.winner !== a.b || g.legs.join() !== '0,2' || !g.forfeit || g.state !== 'played') f.push('forfeit gives the other player 2-0: ' + JSON.stringify(g));
  if (M.forfeit(r1.masters, a.id, a.b).ok) f.push('a played fixture cannot be forfeited again'); if (M.forfeit(m0, 'nope', a.a).ok || M.forfeit(m0, a.id, 'zz').ok) f.push('forfeit needs a real fixture and player');
  const z = M.close(m0); if (z.state !== 'abandoned' || z.champion !== null || M.trophy(z) !== null || m0.state !== 'league') f.push('unfinished season: no champion, no trophy, input untouched');
  const d = JSON.parse(JSON.stringify(m)); const dn = M.close(d); if (M.close(null) !== null) f.push('close(null)'); }
if (f.length) { console.log('s4-masters FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-masters PASS');
