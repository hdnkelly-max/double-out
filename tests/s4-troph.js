// S4 trophy cabinet counts the Circuit (tc/s4troph.js). Node only. usage: node tests/s4-troph.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d) : '')); };
const src = fs.readFileSync(path.join(dir, 'tc/s4troph.js'), 'utf8'), data = fs.readFileSync(path.join(dir, 'tc/data.js'), 'utf8');
const D = new Function('window', data + '\nreturn window.TC_DATA;')({ TOPS_S4FLAG: true });
// the module reads globalThis when window is undefined; give it the fakes there
function run(circuit, troph) { const t = { troph: troph || [] }, calls = { persist: 0, add: [] };
  globalThis.TOPS_S4TROPH_TEST = 1; globalThis.TC_API = { st: () => t, D, addTrophy: tier => { calls.add.push(tier); const T = D.TROPHIES[tier], ex = t.troph.find(x => x.id === T.id), rec = { at: 1, opp: 'Mate', score: '3–1' }; if (ex) ex.wins.push(rec); else t.troph.push({ id: T.id, tier, wins: [rec] }); } };
  globalThis.career = () => ({ circuit }); globalThis.persist = () => { calls.persist++; };
  delete globalThis.TOPS_S4TROPH; new Function(src)(); return { api: globalThis.TOPS_S4TROPH, t, calls }; }
// Hayden's save at 3:28pm 1 Dec: two Pub nights won (history + titles), level 1
const H = { level: 1, history: [{ id: 'pub_night', level: 0, week: 1, fin: 'W', date: '2026-11-30T23:48:13.791Z', n: 'Kauri Arms league night' }, { id: 'pub_night', level: 0, week: 2, fin: 'W', date: '2026-12-01T05:27:20.470Z', n: 'Kauri Arms league night' }],
  titles: [{ ev: 'pub_night', n: 'Kauri Arms league night', level: 0, finish: 'W', date: '2026-11-30T23:48:13.791Z' }, { ev: 'pub_night', n: 'Kauri Arms league night', level: 0, finish: 'W', date: '2026-12-01T05:27:20.470Z' }] };
let r = run(H); const p = r.api.plan(H);
ok(p.length === 2 && p.every(x => x.tier === 0), 'two Pub wins (history and titles are one win each, not four)', p);
ok(r.api.sync(false) === 2 && r.t.troph.length === 1 && r.t.troph[0].id === 'club_night' && r.t.troph[0].wins.length === 2, 'backfill: Pub League lit with 2 wins', r.t.troph);
ok(r.calls.persist === 1 && r.calls.add.length === 0, 'backfill is saved once and quiet');
ok(r.api.sync(false) === 0 && r.t.troph[0].wins.length === 2 && r.calls.persist === 1, 'running again adds nothing');
// a promotion with no event win at that level lights the level you left, once
const P = { level: 2, history: [{ id: 'club_night', level: 1, week: 5, fin: 'W', date: 'd1' }, { id: 'pub_night', level: 0, week: 2, fin: 'SF', date: 'd0' }], titles: [] };
const pp = r.api.plan(P); ok(pp.some(x => x.k === 'up:0' && x.tier === 0) && !pp.some(x => x.k === 'up:1') && pp.some(x => x.tier === 1 && x.k.startsWith('ev:')), 'promoted past Pub with no Pub win = Pub lit; Club has its win so no extra plate', pp);
// only wins count; finals lost, level 6 clamps, junk is ignored
const J = { level: 9, history: [{ id: 'a', level: 3, week: 1, fin: 'F' }, { id: 'b', level: 6, week: 2, fin: 'W' }, null, { fin: 'W' }, { id: 'c', fin: 'W' }], titles: 'x' };
const jp = r.api.plan(J); ok(jp.filter(x => x.k.startsWith('ev:')).length === 1 && jp.find(x => x.k.startsWith('ev:')).tier === 6, 'a lost final is not a win; level 6 is Palace; junk rows ignored', jp);
ok(r.api.plan(null).length === 0 && r.api.plan({}).length === 0 && r.api.plan({ level: 0 }).length === 0, 'no Circuit, nothing');
// live: after the first count, a new win toasts through core's addTrophy and is keyed (never doubled on the next count)
r = run({ level: 0, history: [{ id: 'pub_night', level: 0, week: 1, fin: 'L', date: 'x' }] }); r.api.sync(false);
const live = { level: 0, history: [{ id: 'pub_night', level: 0, week: 1, fin: 'L', date: 'x' }, { id: 'pub_night', level: 0, week: 2, fin: 'W', date: 'y', n: 'Kauri Arms league night' }] };
globalThis.career = () => ({ circuit: live }); ok(r.api.sync(true) === 1 && r.calls.add.join() === '0' && r.t.troph[0].wins[0].k === 'ev:pub_night:y', 'a live win shows core\'s toast once and carries its key', [r.calls.add, r.t.troph]);
ok(r.api.sync(true) === 0 && r.calls.add.length === 1, 'and is not counted again');
// an existing S2-style cabinet keeps what it has
r = run(H, [{ id: 'dpnz', tier: 3, wins: [{ at: 5, opp: 'x', score: '1-0' }] }]); r.api.sync(false); ok(r.t.troph.length === 2 && r.t.troph.find(x => x.id === 'dpnz').wins.length === 1, 'old cabinet entries are kept');
// not a Circuit career (a Run, or none): nothing happens
r = run(null); ok(r.api.sync(true) === 0 && r.t.troph.length === 0, 'no Circuit: nothing added');
// the build includes it
ok(/s4tr=fs\.existsSync\('tc\/s4troph\.js'\)/.test(require('./_page0').collapse(fs.readFileSync(path.join(dir, 'build.js'), 'utf8'))) && /\+s4hp\+s4tr[+;]/.test(require('./_page0').collapse(fs.readFileSync(path.join(dir, 'build.js'), 'utf8'))), 'build.js ships tc/s4troph.js');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the cabinet counts Circuit wins and promotions (Hayden\'s save: Pub lit with 2 wins), backfilled once and quietly, keyed so nothing doubles, live wins toast, old cabinet kept, flag-gated build');
process.exit(f.length ? 1 : 0);
