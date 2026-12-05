// Trophy bugs (Career, 5 Dec): Palace wins other than the World Championship must not light World Champion, and nothing is lost. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d) : '')); };
const src = fs.readFileSync(path.join(dir, 'tc/s4troph.js'), 'utf8'), data = fs.readFileSync(path.join(dir, 'tc/data.js'), 'utf8');
const D = new Function('window', data + '\nreturn window.TC_DATA;')({ TOPS_S4FLAG: true });
function run(circuit, t) { t = t || { troph: [] }; const calls = { persist: 0 };
  globalThis.TOPS_S4TROPH_TEST = 1; globalThis.TC_API = { st: () => t, D, addTrophy: () => {} }; globalThis.career = () => ({ circuit }); globalThis.persist = () => { calls.persist++; };
  delete globalThis.TOPS_S4TROPH; new Function(src)(); return { api: globalThis.TOPS_S4TROPH, t, calls }; }
const WC = D.TROPHIES[6].id, row = (id, week, d) => ({ id, level: 6, week, fin: 'W', date: d });
const wcWins = t => { const g = t.troph.find(x => x.id === WC); return g ? g.wins : []; };
// 1 a Premier League night / Euro / Pro Tour win does not light World Champion
let C = { level: 6, history: [row('pl_night', 8, 'd1'), row('pt_euro', 9, 'd2'), row('pt_floor', 10, 'd3')], titles: [] }, r = run(C);
r.api.sync(false); ok(wcWins(r.t).length === 0 && !r.t.troph.some(x => x.id === WC), 'Palace non-world wins leave World Champion dark', r.t.troph);
ok((r.t.trophX || []).length === 3 && r.t.trophX.every(w => /^ev:/.test(w.k)), 'they are kept, keyed, in trophX', r.t.trophX);
// 2 the World Championship does light it
C = { level: 6, history: [row('pl_night', 8, 'd1'), row('worlds', 52, 'd9')], titles: [] }; r = run(C); r.api.sync(false);
ok(wcWins(r.t).length === 1 && wcWins(r.t)[0].k === 'ev:worlds:d9' && (r.t.trophX || []).length === 1, 'worlds lights it, pl_night is held', r.t);
// 3 old save: wrong wins already filed on World Champion move out with no loss, a real worlds win stays
const old = { troph: [{ id: WC, tier: 6, wins: [{ at: 1, k: 'ev:pl_night:d1', venue: 'a' }, { at: 2, k: 'ev:worlds:d9' }, { at: 3, k: 'ev:grand_slam:d4' }, { at: 4, score: 'S2 title' }] }, { id: D.TROPHIES[0].id, tier: 0, wins: [{ at: 1, k: 'ev:pub_night:x' }] }] };
r = run({ level: 0, history: [], titles: [] }, old); r.api.sync(false);
const keys = [...wcWins(old), ...(old.trophX || [])].map(w => w.k || w.score).sort().join('|');
ok(keys === 'S2 title|ev:grand_slam:d4|ev:pl_night:d1|ev:worlds:d9'.split('|').sort().join('|'), 'no win lost on migration', keys);
ok(wcWins(old).map(w => w.k || w.score).sort().join() === 'S2 title,ev:worlds:d9', 'World Champion keeps worlds and the unkeyed legacy win', wcWins(old));
ok(old.troph.length === 2 && old.troph.find(x => x.id === D.TROPHIES[0].id).wins.length === 1, 'other trophies untouched');
// 4 only wrong wins filed: group removed (so the hub shows nothing for it) yet every win is in trophX
const only = { troph: [{ id: WC, tier: 6, wins: [{ at: 1, k: 'ev:pt_euro:a' }, { at: 2, k: 'ev:pl_night:b' }] }] }; r = run({ level: 0, history: [], titles: [] }, only); r.api.sync(false);
ok(only.troph.length === 0 && only.trophX.length === 2, 'emptied World Champion group is dropped, 2 wins held', only);
// 4b a repair on its own is not persisted (persist marks the save unsent: save-v3 treats that as unsent progress)
r = run({ level: 0, history: [], titles: [] }, { troph: [{ id: WC, tier: 6, wins: [{ at: 1, k: 'ev:pt_euro:a' }] }] }); r.api.sync(false); ok(r.calls.persist === 0, 'repair-only load does not persist', r.calls.persist);
// 5 idempotent
const snap = JSON.stringify(old); r = run({ level: 0, history: [], titles: [] }, old); r.api.sync(false); r.api.sync(false); ok(JSON.stringify(old) === snap, 'second and third run change nothing');
// 6 hub strip: the NEWEST 3 trophies, oldest first (was the 3 highest levels)
{ const T = D.TROPHIES, g = (i, at, k) => ({ id: T[i].id, tier: i, wins: [{ at, k: k || 'ev:x:' + at }] });
  const t = { troph: [g(6, 100), g(0, 900), g(2, 500), g(3, 700), g(1, 50)] }; r = run({ level: 0, history: [], titles: [] }, t);
  ok(r.api.newest(t, T, 3).map(x => x.id).join() === [T[2], T[3], T[0]].map(x => x.id).join(), 'newest 3 by latest win, shown oldest first', r.api.newest(t, T, 3).map(x => x.id));
  const t2 = { troph: [g(1, 10, 'up:0'), g(0, 20, 'up:1'), g(4, 5)] }; r = run({ level: 0, history: [], titles: [] }, t2);
  ok(r.api.newest(t2, T, 3).map(x => x.id).join() === [T[0], T[1], T[4]].map(x => x.id).join() || r.api.newest(t2, T, 3).slice(-1)[0].id === T[4].id, 'a real win outranks promotion plates', r.api.newest(t2, T, 3).map(x => x.id));
  ok(r.api.newest({ troph: [] }, T, 3).length === 0 && r.api.newest({}, T, 3).length === 0, 'none won: none shown');
  const t3 = { troph: [g(5, 300), g(6, 300)] }; r = run({ level: 0, history: [], titles: [] }, t3); ok(r.api.newest(t3, T, 3).map(x => x.id).join() === [T[5], T[6]].map(x => x.id).join(), 'ties go to the higher level, shown last'); }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: Palace non-world wins stay off World Champion, none lost'); process.exit(f.length ? 1 : 0);
