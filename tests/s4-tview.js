// S4 trophy data model (tc/s4tview.js): one id per event, classes, count badges, old-save derivation with no win lost. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 300) : '')); };
const V = require(path.join(dir, 'tc/s4tview.js')), C = require(path.join(dir, 'tc/circuit.js'));
const D0 = new Function('window', fs.readFileSync(path.join(dir, 'tc/data.js'), 'utf8') + '\nreturn window.TC_DATA;')({ TOPS_S4FLAG: true }), TR = D0.TROPHIES;
const O = { circuit: C, troph: TR }, defs = V.defs(O), live = defs.filter(d => !d.dormant), WC = TR[6].id;
// 1 the list: 29 live events + 7 level titles = 36, 2 dormant, every circuit event once, ids unique and never colliding with a level id
const evs = []; C.LEVELS.forEach(L => L.events.forEach(e => evs.push(e.id)));
ok(evs.length === 31 && live.length === 38 && defs.length === 40, 'counts 31 events, 38 live trophies, 40 with dormant', [evs.length, live.length, defs.length]);
ok(new Set(defs.map(d => d.id)).size === defs.length && new Set(defs.map(d => d.art)).size === defs.length - 2, 'ids unique; art unique but for the two S5 events that borrow a cup');
ok(evs.every(id => live.filter(d => d.ev === id).length === 1), 'every circuit event has exactly one trophy');
ok(TR.every(T => defs.filter(d => d.id === T.id).length === 1) && live.filter(d => d.cls === 'level').length === 7, 'the 7 level titles keep their old ids');
ok(defs.filter(d => d.ev).every(d => d.id === 'ev_' + d.ev), 'event ids use the ev_ prefix (club_night event vs club_night title)');
// 2 classes (Overseer 5 Dec): worlds world; wc_pairs, grand_slam, tt_bne majors; pt_euro Premier
const cls = id => defs.find(d => d.ev === id).cls;
ok(cls('worlds') === 'world' && ['wc_pairs', 'grand_slam', 'tt_bne'].every(i => cls(i) === 'major') && cls('pt_euro') === 'prem', 'class calls', ['worlds', 'wc_pairs', 'grand_slam', 'tt_bne', 'pt_euro'].map(cls));
ok(live.filter(d => d.cls === 'world').length === 1 && live.filter(d => d.cls === 'major').length === 6 && live.filter(d => d.cls === 'std').length === 3 && live.filter(d => d.cls === 'prem').length === 21, 'class sizes 1 / 6 / 3 / 21 + 7 level', ['world', 'major', 'std', 'prem'].map(c => live.filter(d => d.cls === c).length));
ok(defs.filter(d => d.dormant).map(d => d.ev).sort().join() === 'pub_cricket,pub_killer' && defs.filter(d => d.dormant).every(d => d.cls === 'std'), 'Killer and Cricket are dormant Standard');
// 3 badges
ok(V.badge(0) === '' && V.badge(1) === '' && V.badge(2) === 'x2' && V.badge(50) === 'x50' && V.badge(99) === 'x99' && V.badge(140) === 'x99', 'badge: none under 2, x2.., capped x99');
// 4 view: counts per event, level titles, legacy wins, dormant hidden, level 6 filter
const w = (k, at, extra) => Object.assign({ at, k, venue: 'v' }, extra);
const save = { troph: [
  { id: TR[0].id, tier: 0, wins: [w('ev:pub_night:2026-11-30T23:48:13.791Z', 1), w('ev:pub_night:w2', 2), w('ev:kauri_cup:2026-12-01T01:02:03.000Z', 3), { at: 4, opp: 'x', score: 'S2 league title' }] },
  { id: TR[1].id, tier: 1, wins: [w('up:1', 0)] },
  { id: WC, tier: 6, wins: [w('ev:worlds:2027-01-01', 10), w('ev:pl_night:w8', 11), w('ev:pt_euro:w9', 12), { at: 13, score: 'S2 world' }] }],
  trophX: [w('ev:grand_slam:w45', 20)] };
const snap = JSON.stringify(save), v = V.view(save, O), g = id => v.find(r => r.def.id === id);
ok(JSON.stringify(save) === snap, 'view never mutates the save');
ok(g('ev_pub_night').count === 2 && g('ev_pub_night').badge === 'x2' && g('ev_kauri_cup').count === 1 && g('ev_kauri_cup').badge === '', 'pub_night x2, kauri_cup 1 no badge');
ok(g(TR[0].id).count === 4, 'Pub League title keeps every win filed under it (incl. the legacy S2 title)', g(TR[0].id).count);
ok(g(WC).count === 2 && g(WC).wins.map(x => x.k || x.score).join() === 'ev:worlds:2027-01-01,S2 world', 'World Champion title: the worlds win + the unkeyed legacy win only', g(WC).wins);
ok(g('ev_pl_night').count === 1 && g('ev_pt_euro').count === 1 && g('ev_grand_slam').count === 1 && g('ev_worlds').count === 1, 'other Palace events show on their own trophies (also those held in trophX)');
ok(!v.some(r => r.def.dormant), 'dormant events hidden until owned');
const withKiller = JSON.parse(snap); withKiller.troph[0].wins.push(w('ev:pub_killer:w3', 30)); ok(V.view(withKiller, O).some(r => r.def.ev === 'pub_killer' && r.count === 1), 'a dormant event you own (old save) shows');
ok(v.filter(r => r.owned).length === v.filter(r => r.count > 0).length, 'owned = count > 0');
// 5 no loss: a keyed win is never dropped, whatever shape the save is in
const accounted = st => { const all = []; (st.troph || []).forEach(gp => gp && Array.isArray(gp.wins) && gp.wins.forEach(x => { if (x && x.k) all.push(x.k); })); (st.trophX || []).forEach(x => { if (x && x.k) all.push(x.k); });
  const vv = V.view(st, O), inEv = new Set(); vv.forEach(r => r.def.ev && r.wins.forEach(x => inEv.add(x.k))); const un = new Set(V.unmapped(st, O).map(x => x.k));
  return all.filter(k => /^ev:/.test(k) && !inEv.has(k) && !un.has(k)); };
const fixtures = { hayden: { troph: [{ id: TR[0].id, tier: 0, wins: [w('ev:pub_night:2026-11-30T23:48:13.791Z', 1), w('ev:pub_night:2026-12-01T00:00:00.000Z', 2)] }] },
  upOnly: { troph: [{ id: TR[0].id, tier: 0, wins: [w('up:0', 0)] }, { id: TR[1].id, tier: 1, wins: [w('up:1', 0)] }] },
  oldPalace: { troph: [{ id: WC, tier: 6, wins: [w('ev:pl_night:w6', 1), w('ev:pl_night:w8', 2), w('ev:pt_floor:w10', 3), w('ev:worlds:y1', 4)] }] },
  unknown: { troph: [{ id: TR[2].id, tier: 2, wins: [w('ev:removed_event:w1', 1), w('ev:northland:w2', 2)] }] },
  dupKeys: { troph: [{ id: TR[0].id, tier: 0, wins: [w('ev:pub_night:w1', 1), w('ev:pub_night:w1', 1)] }] },
  junk: { troph: [null, {}, { id: TR[0].id, wins: 'x' }, { id: TR[1].id, wins: [null, {}, w(5, 1), w('ev:', 2), w('ev:club_night', 3)] }], trophX: [null, 5] },
  empty: {}, nullSave: null };
Object.keys(fixtures).forEach(n => { let vv; try { vv = V.view(fixtures[n], O); } catch (e) { ok(false, 'view threw on ' + n, String(e)); return; } ok(accounted(fixtures[n] || {}).length === 0, 'no win lost: ' + n, accounted(fixtures[n] || {})); });
ok(V.view(fixtures.dupKeys, O).find(r => r.def.ev === 'pub_night').count === 1, 'two records with the same key are one win (s4troph guards the same way)');
ok(V.unmapped(fixtures.unknown, O).length === 1 && V.unmapped(fixtures.unknown, O)[0].k === 'ev:removed_event:w1', 'an unknown event is listed, not dropped');
ok(V.view(fixtures.hayden, O).find(r => r.def.ev === 'pub_night').count === 2 && V.view(fixtures.hayden, O).find(r => r.def.id === TR[0].id).count === 2, "Hayden's two Pub wins: Pub night x2 and the Pub League title x2");
ok(V.view(fixtures.upOnly, O).every(r => r.def.cls === 'level' || r.count === 0), 'promotion plates light level titles only');
// 6 repair (car-trophy-bugs) then view: nothing changes for any event
const T = fs.readFileSync(path.join(dir, 'tc/s4troph.js'), 'utf8'); globalThis.TOPS_S4TROPH_TEST = 1; delete globalThis.TOPS_S4TROPH; globalThis.TC_API = { st: () => ({}), D: D0 }; new Function(T)();
const old = JSON.parse(JSON.stringify(fixtures.oldPalace)), before = V.view(old, O).filter(r => r.def.ev).map(r => r.def.ev + ':' + r.count).join();
globalThis.TOPS_S4TROPH.repair(old, D0); const after = V.view(old, O).filter(r => r.def.ev).map(r => r.def.ev + ':' + r.count).join();
ok(before === after && /pl_night:2/.test(after) && /worlds:1/.test(after), 'repair moves wrong wins out of World Champion and every event count is the same before and after', [before, after]);
ok(V.view(old, O).find(r => r.def.id === WC).count === 1, 'and the World Champion title now counts the worlds win only');
// 7 property test: random saves, event count = distinct keys, no ev: win lost
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; let bad = 0;
for (let n = 0; n < 300; n++) { const st = { troph: [], trophX: [] }; const nk = (rnd() * 40) | 0; const keys = new Set();
  for (let i = 0; i < nk; i++) { const ev = evs[(rnd() * evs.length) | 0], k = 'ev:' + ev + ':' + (rnd() < .5 ? 'w' + ((rnd() * 20) | 0) : '2026-12-0' + (1 + ((rnd() * 5) | 0))); keys.add(k);
    const lv = C.eventOf(ev).level, grp = rnd() < .2 ? null : TR[rnd() < .3 ? 6 : lv]; const rec = w(k, i);
    if (!grp) st.trophX.push(rec); else { let gp = st.troph.find(x => x.id === grp.id); if (!gp) st.troph.push(gp = { id: grp.id, wins: [] }); gp.wins.push(rec); } }
  const vv = V.view(st, O), sum = vv.filter(r => r.def.ev).reduce((a, r) => a + r.count, 0); if (sum !== keys.size) bad++; if (accounted(st).length) bad++; }
ok(bad === 0, 'property: 300 random saves, event counts = distinct keys, nothing lost', bad);
const bj = require('./_page0').collapse(fs.readFileSync(path.join(dir, 'build.js'), 'utf8')); ok(/tc\/s4tview\.js/.test(bj) && /\+s4tr\+s4tv\+/.test(bj), 'build.js ships tc/s4tview.js');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: 36 live trophies (29 events + 7 titles), classes, x-badges, old saves derive with no win lost (' + Object.keys(fixtures).length + ' fixtures + 300 random)'); process.exit(f.length ? 1 : 0);
