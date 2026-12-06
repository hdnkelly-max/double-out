// Sponsor life (tc/s4spons.js): bonus clause per NEW contract + wall gear. Node only.
//  1 clauses are deterministic, valid, and each kind can be met and cannot be met by the wrong thing
//  2 PRESTIGE ONLY: a contract's cash, goals and result are identical with or without a clause (no cash, no stat)
//  3 old contracts (no clause) and old saves behave as before; reads never write
//  4 wall gear by clauses completed
globalThis.TOPS_SPONS_TEST = 1; require('../tc/s4spons.js');
const { LIST, RULES: R } = TOPS_SPONSORS; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
// 1
for (const s of LIST) for (let lv = 0; lv < 7; lv++) for (let n = 0; n < 12; n++) { const a = R.bonusFor(s, lv, n), b = R.bonusFor(s, lv, n);
  ok(JSON.stringify(a) === JSON.stringify(b), 'deterministic'); ok(R.BN_KINDS.includes(a.k) && a.need >= 1 && !a.done && a.got === 0, 'shape ' + s.id); ok(R.bonusText(a).length > 10 && !/—/.test(R.bonusText(a)), 'text'); }
const kinds = new Set(); LIST.forEach(s => { for (let n = 0; n < 12; n++) kinds.add(R.bonusFor(s, 2, n).k); }); ok(kinds.size === 5, 'all five kinds appear: ' + [...kinds]);
const mkbn = k => { const s = LIST.find(x => R.bonusFor(x, 3, 0)); for (const sp of LIST) for (let n = 0; n < 30; n++) { const b = R.bonusFor(sp, 3, n); if (b.k === k) return b; } };
{ let b = mkbn('title'); ok(!R.bonusFeed(b, { won: true }, { done: true, fin: 'F' }) && !b.done, 'title: a final loss is not a title'); ok(R.bonusFeed(b, { won: true }, { done: true, fin: 'W' }) && b.done, 'title met'); ok(!R.bonusFeed(b, {}, { done: true, fin: 'W' }), 'a met clause does not fire twice');
  b = mkbn('bigco'); ok(!R.bonusFeed(b, { bigCos: [b.t - 1] }) && R.bonusFeed(b, { bigCos: [20, b.t] }), 'bigco threshold');
  b = mkbn('pair180'); ok(!R.bonusFeed(b, { n180: 1 }) && R.bonusFeed(b, { n180: 2 }), 'two 180s in one match');
  b = mkbn('run'); R.bonusFeed(b, { won: true }); R.bonusFeed(b, { won: true }); ok(!b.done, 'run of two'); R.bonusFeed(b, { won: false }); ok(b.run === 0, 'loss resets'); [1, 1, 1].forEach(() => R.bonusFeed(b, { won: true })); ok(b.done, 'run of three');
  b = mkbn('avg'); ok(!R.bonusFeed(b, { avg: b.t - 1 }) && R.bonusFeed(b, { avg: b.t }), 'avg threshold');
  ok(!R.bonusFeed(null, {}) && !R.bonusFeed(undefined), 'no clause is a no-op'); }
// 2: same matches, with and without a clause: cash, goals, result identical
for (const s of LIST.slice(0, 6)) for (let lv = 0; lv < 7; lv += 3) { const a = R.newContract(s, lv, 1, false), b = R.newContract(s, lv, 1, false, 3); ok(a.bn === undefined && b.bn, 'clause only when asked');
  let pa = 0, pb = 0; for (let i = 0; i < 10; i++) { const st = { won: i % 3 !== 0, n180: i % 4 === 0 ? 2 : 0, bigCo: i % 5 === 0 ? 1 : 0, avgOk: i % 2 === 0 }; pa += R.count(a, st); pb += R.count(b, st); R.bonusFeed(b.bn, { won: st.won, n180: st.n180, bigCos: [], avg: 70 }, {}); }
  ok(pa === pb && a.cap === b.cap && a.goal === b.goal && a.beat === b.beat && R.result(a) === R.result(b), 'clause changes no cash/goal/result ' + s.id + lv);
  const sa = R.settle(a, 0, 1), sb = R.settle(b, 0, 1); ok(JSON.stringify(sa) === JSON.stringify(sb), 'settle identical'); }
// 3: an old contract JSON (no bn) survives and counts
{ const old = JSON.parse(JSON.stringify(R.newContract(LIST[0], 1, 1, false))); ok(!('bn' in old), 'old has no bn'); for (let i = 0; i < 10; i++) R.count(old, { won: true }); ok(['hit', 'beat', 'miss'].includes(R.result(old)), 'old result'); }
// 4: wall gear
ok(R.wallGear(0, 'X').length === 0 && R.wallGear(1, 'X').length === 1 && R.wallGear(3, 'X').length === 2 && R.wallGear(6, 'X').length === 3 && R.wallGear(10, 'X').length === 4 && R.wallGear(99, 'X').length === 4, 'wall steps 1,3,6,10');
ok(R.wallGear(10, 'Shank').every(g => /^spw_/.test(g.id) && g.name.startsWith('Shank ')) && new Set(R.wallGear(10, 'S').map(g => g.id)).size === 4, 'wall ids');
ok(R.wallGear('x').length === 0 && R.wallGear(undefined).length === 0, 'garbage count');
// 5: ChatGPT review P2s: odd saves and thresholds
ok(R.cnt(-5) === 0 && R.cnt('7') === 7 && R.cnt('abc') === 0 && R.cnt(NaN) === 0 && R.cnt(Infinity) === 0 && R.cnt(2 ** 40) === 9999 && R.cnt(3.9) === 3 && R.cnt(null) === 0 && R.cnt({}) === 0, 'cnt sanitises');
ok(R.wallGear(-3).length === 0 && R.wallGear('6').length === 3 && R.wallGear(2 ** 40).length === 4 && R.wallGear(Infinity).length === 0, 'wall gear with odd counts');
for (const s of LIST) for (let lv = -3; lv < 12; lv++) for (let n = 0; n < 6; n++) { const b = R.bonusFor(s, lv, n); ok(R.bnOk(b), 'every generated clause is valid ' + s.id + lv); if (b.k === 'bigco') ok(b.t <= 170 && b.t > 0, 'bigco target in range'); if (b.k === 'avg') ok(b.t <= 140 && b.t > 0, 'avg target in range'); }
for (const junk of [{ k: 'nope', need: 1 }, { k: 'run', need: 'x' }, { k: 'run', need: 99 }, { k: 'bigco', need: 1, t: NaN }, { k: 'bigco', need: 1, t: 999 }, { k: 'avg', need: 1, t: -4 }, 'str', 7, [], { k: 'title', need: 0 }]) {
  let r; try { r = R.bonusFeed(junk, { won: true, n180: 9, bigCos: [170], avg: 130 }, { done: true, fin: 'W' }); } catch (e) { r = 'threw'; } ok(r === false, 'malformed clause is inactive: ' + JSON.stringify(junk)); }
{ const b = R.bonusFor(LIST[0], 3, 0); b.k = 'run'; b.need = 3; b.run = 'zz'; R.bonusFeed(b, { won: true }); ok(b.run === 1, 'bad run counter restarts'); b.run = -9; R.bonusFeed(b, { won: true }); ok(b.run === 1, 'negative run counter restarts'); }
// the same qualifying match fed twice only completes the clause once
{ const b = R.bonusFor(LIST[0], 3, 0); b.k = 'pair180'; let n = 0; for (let i = 0; i < 3; i++) if (R.bonusFeed(b, { n180: 2 })) n++; ok(n === 1 && b.done, 'completes exactly once'); }
console.log(bad ? 'FAILED ' + bad : 'ok s4-sponslife'); process.exit(bad ? 1 : 0);
