// Head-to-head records and activity feed (doc 139): pure derivation from tops_mp_results rows. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const H = require(path.join(dir, 'tc/s4h2h.js')); const f = [];
const P = (pid, name, legs, avg, x) => Object.assign({ pid, name, legs, avg }, x || {});
const R = (i, a, b, w, room) => ({ room: room || 'r' + i, created_at: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(), players: [a, b], winner: w });
const rows = [R(0, P('h', 'Hayden', 3, 62.1, { hf: 100, t180: 1, coA: 10, coH: 4 }), P('j', 'Joel', 1, 48), 'h'), R(1, P('j', 'Joel', 3, 55), P('h', 'Hayden', 2, 60), 'j'), R(2, P('h', 'Hayden', 3, 64), P('j', 'Joel', 0, 40), 'h'), R(3, P('h', 'Hayden', 3, 66), P('j', 'Joel', 2, 50), 'h'), R(4, P('h', 'Hayden', 3, 70, { hf: 124 }), P('j', 'Joel', 1, 45), 'h'),
  R(5, P('h', 'Hayden', 3, 61), P('p', 'Phil', 2, 58), 'h')];
let r = H.record(rows, 'h', 'j', { since: new Date(Date.UTC(2026, 10, 3)).toISOString() });
if (!r || r.lifetime.p !== 5 || r.lifetime.w !== 4 || r.lifetime.l !== 1) f.push('lifetime ' + JSON.stringify(r && r.lifetime));
if (r.season.p !== 3 || r.season.w !== 3) f.push('season window ' + JSON.stringify(r.season));
if (r.lifetime.legsFor !== 14 || r.lifetime.legsAgainst !== 7) f.push('legs');
if (r.lifetime.bestHfMe !== 124 || r.lifetime.t180Me !== 1 || r.lifetime.coPctMe !== 40) f.push('checkout stats ' + JSON.stringify(r.lifetime));
if (r.form.join('') !== 'WLWWW' || r.streak.who !== 'me' || r.streak.n !== 3) f.push('form/streak ' + r.form.join('') + JSON.stringify(r.streak));
const rj = H.record(rows, 'j', 'h'); if (rj.lifetime.w !== 1 || rj.lifetime.l !== 4 || rj.streak.who !== 'them') f.push('other side of the same pair');
if (H.record(rows, 'h', 'zz') !== null) f.push('unknown pair should be null');
// junk and duplicates never throw or count
const junk = rows.concat([null, {}, { players: [P('h', 'H', 1, 1)] }, { players: [P('h', 'H', 1, 1), P('h', 'H', 1, 1)], winner: 'h' }, R(0, P('h', 'Hayden', 3, 62.1), P('j', 'Joel', 1, 48), 'h'), { players: [P('a', 'A', 1, 1), P('b', 'B', 1, 1), P('c', 'C', 1, 1)], winner: 'a' }, { players: [P('a', 'A', 1, 1), P('b', 'B', 1, 1)], winner: 'zz' }]);
if (H.build(junk).count !== 6) f.push('junk or duplicates counted: ' + H.build(junk).count);
if (H.build(undefined).count !== 0 || H.feed(null).length !== 0) f.push('empty input');
// feed: newest first, first meeting, streak of 3, 5th meeting, bestAvg, 180
const fd = H.feed(rows); const kinds = k => fd.filter(e => e.kind === k);
if (fd[0].at < fd[fd.length - 1].at) f.push('feed not newest first');
if (kinds('first').length !== 2) f.push('first meetings ' + kinds('first').length);
if (kinds('streak').length < 1 || kinds('streak')[0].data.n < 3) f.push('streak event');
if (kinds('meetN').length !== 1 || kinds('meetN')[0].data.n !== 5) f.push('5th meeting');
if (!kinds('ton80').length) f.push('180 event');
if (new Set(fd.map(e => e.id)).size !== fd.length) f.push('duplicate event ids');
if (H.feed(rows, { limit: 3 }).length !== 3) f.push('limit');
// read-only
const snap = JSON.stringify(rows); H.build(rows); H.feed(rows); H.record(rows, 'h', 'j'); if (JSON.stringify(rows) !== snap) f.push('mutated input');
// ChatGPT review: canonical pids, bad stats, deterministic order
{ const mk = (pa, pb, o) => Object.assign({ created_at: '2026-12-01T10:00:00Z', room: 'rz', players: [{ pid: pa, name: 'A', legs: 2, avg: 60, coA: 4, coH: 9, hf: -5, t180: NaN }, { pid: pb, name: 'B', legs: 1, avg: 55 }], winner: pa }, o || {});
  const rows = [mk('AAA', 'bbb'), mk('aaa', 'BBB', { room: 'rz2', created_at: '2026-12-02T10:00:00Z', winner: 'AAA' })]; const B = H.build(rows); const ks = Object.keys(B.pairs); if (ks.length !== 1) f.push('upper and lower case pids are one pair: ' + ks);
  const P = B.pairs[ks[0]]; if (P && P.life.coHitA > P.life.coAttA) f.push('hits never above attempts'); if (P && (P.life.bestHfA !== 0 || P.life.t180A !== 0)) f.push('negative or NaN stats count as 0');
  { const R = H.record(rows, 'AAA', 'BBB'); if (!R || R.lifetime.w !== 2) f.push('record() accepts any pid case ' + JSON.stringify(R && R.lifetime).slice(0, 80)); }
  const same = [mk('a', 'b', { room: 'r2' }), mk('a', 'b', { room: 'r1' })], o1 = H.clean(same).map(r => r.room).join(), o2 = H.clean(same.slice().reverse()).map(r => r.room).join(); if (o1 !== o2) f.push('same timestamp: order must not depend on input order ' + o1 + ' vs ' + o2); }
if (f.length) { console.log('s4-h2h FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-h2h PASS');
