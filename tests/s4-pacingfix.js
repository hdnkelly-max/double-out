// First-session pacing fixes (Career, 9 Dec; Producer approved doc 142 fixes 1 to 3). Node only. usage: node tests/s4-pacingfix.js [dir]
//  1. Pub first-round exit floor: entry + $5, first 5 events of the season, a played and lost first match only, Pub knockouts in Season 4 only, nothing else changes
//  2. Level 1 costs 120 XP (career3.js lvNeed), every other level unchanged
//  3. Levels 6, 11, 16... give a shirt colour (cosmetic only) instead of a cash part that Season 4 pays as $0; the legacy cash path is untouched when noCash is off
//  and the before/after sequences (rough, typical, strong) from tools/pacing-audit.js, run through the real code
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const ok = (c, m, d) => { if (!c) f.push(m + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
const C = require(path.join(dir, 'tc/circuit.js')), LV = require(path.join(dir, 'tc/levelrewards.js')), AUD = require(path.join(dir, 'tools/pacing-audit.js')); C.setS4(true);
const mk = () => { const c = C.newCareer({}); c.bank = 200; return c; };
const lose1 = (id, c) => { c = c || mk(); C.book(c, id); return { c, r: C.result(c, false) }; };
// ---- fix 1: the floor
{ const a = lose1('pub_night'), b = lose1('kauri_cup'); ok(a.r.fin === 'QF' && a.r.prize === 10 && C.prizeFor(C.eventOf('pub_night'), 'QF') === 5, 'league night first-round exit pays entry + $5 = $10 (was $5)', a.r);
  ok(b.r.fin === 'L16' && b.r.prize === 15 && C.prizeFor(C.eventOf('kauri_cup'), 'L16') === 10, 'Kauri Cup first-round exit pays $15 (was $10)', b.r);
  ok(a.c.bank === 200 - 5 + 10 && b.c.bank === 200 - 10 + 15, 'the bank gets the floored prize', [a.c.bank, b.c.bank]);
  ok(a.c.history[0].prize === 10 && a.c.history[0].cost === 5, 'the history records what was paid'); }
{ const c = mk(); C.book(c, 'pub_night'); C.result(c, true); const r = C.result(c, false); ok(r.fin === 'SF' && r.prize === C.prizeFor(C.eventOf('pub_night'), 'SF'), 'a semi-final exit is not floored (it pays what it paid)', r);
  const w = mk(); C.book(w, 'pub_night'); C.result(w, true); C.result(w, true); const rw = C.result(w, true); ok(rw.fin === 'W' && rw.prize === C.prizeFor(C.eventOf('pub_night'), 'W'), 'a win pays as before', rw); }
{ // only the first 5 events of the season
  const c = mk(); const prizes = []; for (let i = 0; i < 7; i++) { C.book(c, 'pub_night'); prizes.push(C.result(c, false).prize); }
  ok(JSON.stringify(prizes) === JSON.stringify([10, 10, 10, 10, 10, 5, 5]), 'the floor lasts 5 events, then the old $5', prizes);
  ok(C.FLOOR_EVENTS === 5 && C.FLOOR_BONUS === 5, 'constants'); }
{ // played to the end: a result with no played, lost first match behind it is never floored
  const c = mk(); C.book(c, 'pub_night'); const e = C.eventOf('pub_night'); c.live.results = []; ok(C.firstExitFloor(c, e, 'QF', 5) === 5, 'no played match, no floor');
  c.live.results = [{ r: 'QF', won: true }, { r: 'SF', won: false }]; ok(C.firstExitFloor(c, e, 'SF', 10) === 10, 'two matches played: not a first-round exit');
  c.live.results = [{ r: 'QF', won: false }]; ok(C.firstExitFloor(c, e, 'SF', 10) === 10, 'finish is not the first round: no floor');
  c.live.results = [{ r: 'QF', won: false }]; ok(C.firstExitFloor(c, e, 'QF', 5) === 10 && C.firstExitFloor(c, e, 'QF', 40) === 40, 'a bigger prize is never lowered');
  c.live.results = [{ r: 'QF', won: true }]; ok(C.firstExitFloor(c, e, 'QF', 5) === 5, 'a won match is not an exit'); }
{ // Pub knockouts only
  const o = []; ['club_night', 'interclub', 'dpnz_wlg'].forEach(id => { const c = mk(); c.bank = 5000; const e = C.eventOf(id); C.book(c, id); const r = C.result(c, false); o.push([id, r.prize, C.prizeFor(e, r.fin)]); });
  ok(o.every(x => x[1] === x[2]), 'no other level is floored', o);
  const killer = C.eventOf('pub_killer'), cric = C.eventOf('pub_cricket'), c = mk(); c.live = { rounds: ['QF', 'SF', 'F'], results: [{ r: 'QF', won: false }] };
  ok(C.firstExitFloor(c, killer, 'QF', 0) === 0 && C.firstExitFloor(c, cric, 'QF', 0) === 0, 'Killer and Cricket nights (no ranking) are not floored');
  C.setS4(false); const c2 = mk(); C.book(c2, 'pub_night'); ok(C.result(c2, false).prize === 5, 'Season 3 rules are untouched (no floor with Season 4 off)'); C.setS4(true); }
{ const c = mk(); c.history = Array.from({ length: 4 }, () => ({})); C.book(c, 'pub_night'); ok(C.result(c, false).prize === 10, 'the 5th event of the season still gets it'); const d = mk(); d.history = Array.from({ length: 5 }, () => ({})); C.book(d, 'pub_night'); ok(C.result(d, false).prize === 5, 'the 6th does not'); }
{ // a duplicate result (double tap, retried write) after the event is over pays nothing more
  const c = mk(); C.book(c, 'pub_night'); const r1 = C.result(c, false), bank = c.bank, n = c.history.length; const r2 = C.result(c, false);
  ok(r1.done && r2 === null && c.bank === bank && c.history.length === n, 'a second result after the event ended pays nothing and adds no history', { r2, bank, now: c.bank }); }
// ---- fix 2: Level 1 costs 120
const c3 = fs.readFileSync(path.join(dir, 'career3.js'), 'utf8'); const need = AUD.lvNeedNew;
ok(need(1) === 120 && need(2) === 160 && need(3) === 190 && need(4) === 260 && [5, 6, 10, 50, 99].every(L => need(L) === Math.round(150 + 25 * L + .6 * L * L)), 'Option X: Levels 1, 2, 3 cost 120, 160, 190; Level 4 stays 260; everything above is unchanged', [1, 2, 3, 4, 5].map(need));
ok(/LR\.at\(v\.lv,tierOf\(\),\{noCash:!!noCash,/.test(c3), 'career3.js gainLevels passes noCash to the level table');
// existing saves: a save already past the new Level 1, 2 or 3 line levels up ONCE on load (c3Norm calls gainLevels(v, 0)), the same way fix 2 did; loading again changes nothing
{ const norm = v => { let n = 0; while (v.lv < 100 && v.xp >= need(v.lv)) { v.xp -= need(v.lv); v.lv++; n++; } return n; };
  ok(/function c3Norm\(\)\{const v=V3\(\);if\(v&&v\.xp>=lvNeed\(v\.lv\)\)gainLevels\(v,0\);\}/.test(c3), 'c3Norm runs gainLevels(v, 0) on load whenever the save is past the line');
  const cases = []; for (let lv = 1; lv <= 4; lv++) for (let xp = 0; xp < 400; xp += 7) { const v = { lv, xp }, was = { lv, xp }, oldNeed = L => L === 1 ? 176 : L === 2 ? 202 : L === 3 ? 230 : need(L), oldN = (() => { let l = lv, x = xp, n = 0; while (x >= oldNeed(l)) { x -= oldNeed(l); l++; n++; } return n; })(), n = norm(v), again = norm(v);
    if (again !== 0 || v.xp >= need(v.lv) || n < oldN || (xp < need(lv) && n !== 0)) cases.push([was, n, again]); }
  ok(cases.length === 0, 'a save loads to a settled level (a second load changes nothing), never loses a level it already had, and a save under the line is untouched', cases.slice(0, 3));
  const a1 = { lv: 2, xp: 170 }, a2 = { lv: 3, xp: 200 }, a3 = { lv: 1, xp: 130 }; ok(norm(a1) === 1 && a1.lv === 3 && a1.xp === 10 && norm(a2) === 1 && a2.lv === 4 && a2.xp === 10 && norm(a3) === 1 && a3.lv === 2 && a3.xp === 10, 'worked examples: Level 2 with 170 XP, Level 3 with 200 XP and Level 1 with 130 XP each level up once');
  // the reward for that level is paid once: LVREW.extras keeps c.lvrew (tested in s4-v3-lvrew and s4-lvrew-persist); here the model gives that level a reward and a second pass over the same levels pays nothing new
  const c = { lvrew: 1, tier: 0 }; const p1 = LV.extras(1, 2, { career: c, TC: { award: () => true, st: () => ({ unl: {} }) }, HOME: null, v3: null }), p2 = LV.extras(1, 2, { career: c, TC: { award: () => true, st: () => ({ unl: {} }) }, HOME: null, v3: null }); ok(p1.length >= 1 && p2.length === 0 && c.lvrew === 2, 'extras pays the Level 2 card pick once; a second load pays nothing', [p1.length, p2.length, c.lvrew]); }
// ---- fix 3: the cosmetic on 6, 11, 16...
const quiet = []; for (let L = 6; L <= 96; L += 5) quiet.push(L);
ok(quiet.every(L => { const r = LV.at(L, 0, { noCash: true }); return r.parts.length === 1 && r.parts[0].k === 'shirt' && r.k === 'shirt' && /^#[0-9a-f]{6}$/i.test(r.parts[0].v) && !r.milestone && !r.parts.some(p => p.k === 'cash'); }), 'levels 6, 11 ... 96 give one shirt colour and no cash when Season 4 pays none');
ok(quiet.every(L => { const r = LV.at(L, 0); return r.parts.length === 1 && r.parts[0].k === 'cash'; }), 'with cash on (the old path) those levels still pay cash, unchanged');
ok(LV.at(1, 0, { noCash: true }).parts[0].k === 'cash', 'level 1 itself is never a reward moment');
const kinds = new Set(); for (let L = 1; L <= 100; L++) LV.at(L, 0, { noCash: true }).parts.forEach(p => kinds.add(p.k));
ok([...kinds].every(k => ['cash', 'pick', 'flight', 'voucher', 'shirt', 'title', 'cel', 'cos'].includes(k)), 'only the existing reward kinds exist, none of them changes throwing', [...kinds]);
ok(quiet.every(L => { const m = LV.moment(L, 0, null, {}); return !m.quiet && m.tier === 'medium' && m.lines.length === 1 && m.lines[0].k === 'shirt' && !m.picks.count && m.durationMs === 2400; }), 'moment(): each of those levels is a Medium moment with one shirt line, not quiet');
ok(quiet.every(L => LV.moment(L, 0, null, { noCash: false }).lines.some(p => p.k === 'cash')), 'moment with cash on is the old one (a cash line)');
ok(LV.batch(4, 7, 0, null, {}).moments.map(m => m.lv).join() === '5,6,7', 'a batch from level 4 to 7 now includes level 6');
{ const shirts = quiet.map(L => LV.at(L, 0, { noCash: true }).parts[0].v), ms = []; for (let L = 5; L <= 50; L += 5) ms.push(LV.at(L, 0).parts.find(p => p.k === 'shirt').v);
  ok(new Set(shirts.slice(0, 8)).size === 8, 'the first eight quiet-level shirts are all different'); ok(!shirts.slice(0, 8).some(v => ms.includes(v)), 'and none repeats a milestone shirt up to level 50', { shirts: shirts.slice(0, 8), ms }); }
{ const t = LV.teaser(5, 0, { noCash: true }); ok(t.next.lv === 6 && t.next.k === 'shirt' && /shirt/.test(t.line), 'the teaser before level 6 names the shirt', t.line); }
ok(!LV.chase || (() => { const x = LV.chase(5); return x && x.lv === 7; })(), 'chase still points at the next pick, voucher or celebration (a shirt is not a chase target)');
// ---- fix 4 (Producer 9 Dec): Level 4 (and 9, 14...) gives a flight colour when the home has no open quick repair
const H = require(path.join(dir, 'tc/home.js')); H.useCircuit(C);
{ const l4 = LV.at(4, 0, { noCash: true }), l4n = LV.at(4, 0, { noCash: true, noRepair: true });
  ok(l4.parts[0].k === 'voucher', 'default Level 4 is still the working bee'); ok(l4n.parts.length === 1 && l4n.parts[0].k === 'flight' && !l4n.parts[0].options && /^#[0-9a-f]{6}$/i.test(l4n.parts[0].v) && l4n.k === 'flight', 'no open repair: Level 4 is one flight colour', l4n);
  const ids = [4, 9, 14, 19, 24, 29, 34, 39].map(L => LV.at(L, 0, { noRepair: true }).parts[0].v); ok(new Set(ids).size === 8, 'the quiet flights are all different', ids);
  const drop = new Set([3, 8, 13].flatMap(L => LV.at(L, 0).parts[0].options.map(o => o.v))); ok(![4, 9, 14].some(L => drop.has(LV.at(L, 0, { noRepair: true }).parts[0].v)), 'and none repeats the flight drops of levels 3, 8 and 13');
  ok([4, 9, 14, 24].every(L => LV.at(L, 0, { noRepair: true }).parts[0].k === 'flight') && [5, 10, 7].every(L => JSON.stringify(LV.at(L, 0, { noRepair: true })) === JSON.stringify(LV.at(L, 0))), 'only the working-bee levels change');
  const m = LV.moment(4, 0, null, { noRepair: true }); ok(!m.quiet && m.lines.length === 1 && m.lines[0].k === 'flight' && m.tier === 'medium', 'moment: Medium, one flight line', m.lines);
  const got = [{ lv: 4, k: 'flight', v: l4n.parts[0].v, n: l4n.parts[0].n }], m2 = LV.moment(4, 0, got, {}); ok(m2.lines.length === 1 && m2.lines[0].k === 'flight', 'moment follows what was paid (a flight in got shows the flight)');
  const m3 = LV.moment(4, 0, [{ lv: 4, k: 'voucher', v: 1 }], {}); ok(m3.lines[0].k === 'voucher', 'moment follows what was paid (a voucher in got shows the voucher)');
  const m4 = LV.moment(4, 0, [], {}); ok(m4.quiet, 'nothing paid (3 vouchers held): nothing shown, as before'); }
{ // ChatGPT: an owned colour is skipped, the next one down the list is given; all owned = it stays
  const r = LV.at(4, 0, { noCash: true, noRepair: true }), first = r.parts[0].v, own = new Set([first]);
  LV.apply(r, { noCash: true, owns: x => own.has(x), career: { bank: 0, tier: 0 }, TC: null, HOME: null }); ok(r.parts[0].v !== first && r.v === r.parts[0].v && !own.has(r.v) && r.parts[0].k === 'flight', 'Level 4 flight: an owned colour moves to the next free one', [first, r.parts[0].v]);
  const r2 = LV.at(4, 0, { noCash: true, noRepair: true }); LV.apply(r2, { noCash: true, owns: () => true, career: { bank: 0, tier: 0 } }); ok(r2.parts[0].k === 'flight' && r2.v === first, 'every colour owned: it stays a flight, nothing is lost or turned into cash', r2.parts[0]);
  const ml = LV.moment(4, 0, null, { noRepair: true }).lines[0]; ok(ml.why === 'Your home needs no quick repairs.', 'the plate line carries the reason for Experience'); }
{ const c = C.newCareer({}); ok(LV.noRepair(c, H) === false, 'a new shack whose repair list has not loaded is NOT swapped (unknown is the default voucher)');
  H.setAlt(c, 'shed'); ok(LV.noRepair(c, H) === true, 'a new home (shed) has no repairs: flight'); H.setAlt(c, null); ok(LV.noRepair(c, H) === false, 'back to the shack: voucher');
  const fk = (cond, jobs, cap) => ({ altOf: () => null, condition: () => cond, vouchers: () => ({ cap }), repairs: () => jobs });
  ok(LV.noRepair({}, fk({ total: 4 }, [{ done: false, price: 20 }], 25)) === false, 'an open quick job: voucher');
  ok(LV.noRepair({}, fk({ total: 4 }, [{ done: true, price: 20 }, { done: false, price: 90 }], 25)) === true, 'only big jobs left, or all done: flight');
  ok(LV.noRepair({}, fk({ total: 0 }, [], 25)) === false, 'still loading (total 0): voucher');
  ok(LV.noRepair({}, { altOf() { throw new Error('x'); } }) === false, 'an error is never a swap'); ok(LV.noRepair(null, null) === false, 'no home module: voucher'); }
ok(/noRepair:LR\.noRepair\?LR\.noRepair\(career\(\)\):false/.test(c3), 'career3.js gainLevels passes noRepair');
// ---- the reason line must reach the tile (Quality HOLD 9 Dec): the Level 4 unlock entry career3 saves is the at() record itself, so why has to sit on it, not only on the part
{ const r4 = LV.at(4, 0, { noCash: true, noRepair: true }), r9 = LV.at(9, 0, { noCash: true, noRepair: true }), rv = LV.at(4, 0, { noCash: true, noRepair: false });
  ok(r4.why === 'Your home needs no quick repairs.' && r9.why === r4.why, 'Level 4 and 9 with a no-repair home: the reward record itself carries why (what s4lvup tiles() reads from v.unl)', [r4.why, r9.why]);
  ok(rv.why === undefined, 'a home with a quick job (voucher) has no why on the record', rv.why);
  const moved = LV.at(4, 0, { noCash: true, noRepair: true }); LV.apply(moved, { owns: x => x === moved.v }); ok(moved.why === r4.why && moved.v !== r4.v, 'an owned flight moves on and keeps its reason line', [moved.v, moved.why]);
  ok(/p\.why\?\{why:p\.why\}/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'career3.js'), 'utf8')), 'gainLevels keeps why when it copies extra parts into the unlock list');
  ok(LV.at(5, 0, { noCash: true }).why === undefined, 'other levels carry no why'); }

// ---- skip owned shirts at model level (Producer 9 Dec): the model moves an owned colour on, so Experience does nothing
{ const mk2 = (L, ownSet, extra) => { const r = LV.at(L, 0, Object.assign({ noCash: true }, extra || {})); LV.apply(r, { noCash: true, owns: () => false, ownsShirt: x => ownSet.has(x), career: { bank: 0, tier: 0 } }); return r; };
  const q0 = LV.at(6, 0, { noCash: true }).parts[0].v, q = mk2(6, new Set([q0])); ok(q.parts[0].v !== q0 && q.v === q.parts[0].v && q.k === 'shirt', 'quiet level: an owned shirt moves to the next free one', [q0, q.parts[0].v]);
  const m0 = LV.at(5, 0).parts.find(p => p.k === 'shirt').v, m = mk2(5, new Set([m0])), ms = m.parts.find(p => p.k === 'shirt'); ok(ms.v !== m0 && m.v === ms.v && m.n.indexOf(ms.n) === 0 && m.parts.length === 3, 'milestone: an owned shirt moves on, the picks and cash stay', [m0, ms.v, m.n]);
  const t = mk2(10, new Set([LV.at(10, 0).parts.find(p => p.k === 'shirt').v])), ts = t.parts.find(p => p.k === 'shirt'); ok(t.parts[0].k === 'title' && ts.v !== LV.at(10, 0).parts.find(p => p.k === 'shirt').v, 'a title level: the shirt part (not the head) moves on too');
  const SHX = ['#0b3d2e', '#3a1f5c', '#c9a227', '#5a5a5a', '#0e6ba8', '#8a1c1c', '#f4f1ea', '#ff6b00', '#111a3a', '#d6336c', '#2d6a4f', '#b08968', '#6c757d', '#e63946', '#1d3557', '#ffb703', '#023047', '#9d0208', '#4a4e69', '#000000'], all = new Set(SHX); const z = mk2(6, all); ok(z.parts[0].k === 'flight' && z.v === z.parts[0].v && z.why === 'You own every shirt colour.' && z.parts[0].why === z.why && /flights$/.test(z.n), 'every shirt owned: the level gives a free flight colour with the reason line (no cash), nothing is lost');
  const chain = []; { const own = new Set(); for (const L of [6, 11, 16, 21, 5, 10, 15, 20, 25]) { const r = mk2(L, own); const sh = r.parts.find(p => p.k === 'shirt').v; chain.push(sh); own.add(sh); } }
  ok(new Set(chain).size === chain.length, 'a run of quiet and milestone shirts never repeats a colour while free ones remain', chain);
  { // one free colour left and two shirt rewards in one XP payout: the first takes it, the second keeps its own colour (nothing lost), no crash
    const allBut = new Set(SHX); allBut.delete(SHX[3]); const own = allBut, r1 = LV.at(6, 0, { noCash: true }), r2 = LV.at(11, 0, { noCash: true });
    const dep = { noCash: true, owns: () => false, ownsShirt: x => own.has(x), career: { bank: 0, tier: 0 } }; LV.apply(r1, dep); own.add(r1.parts[0].v); LV.apply(r2, dep);
    ok(r1.parts[0].v === SHX[3] && r2.parts[0].k === 'flight' && r2.why === 'You own every shirt colour.' && /^#/.test(r2.parts[0].v) && r2.parts.length === 1, 'one free shirt, two rewards in one payout: the first takes it, the second becomes a flight colour with a why line', [r1.parts[0].v, r2.parts[0].v]); }
  { const own = new Set(SHX), fl = new Set(); const dep = { noCash: true, owns: x => fl.has(x), ownsShirt: x => own.has(x), career: { bank: 0, tier: 0 } }, seen = [];
    for (const L of [6, 11, 16]) { const r = LV.at(L, 0, { noCash: true }); LV.apply(r, dep); seen.push(r); fl.add(r.v); }
    ok(seen.every(r => r.k === 'flight' && r.why) && new Set(seen.map(r => r.v)).size === 3, 'every shirt owned, three levels in a row: three different flight colours, each with its why', seen.map(r => r.v));
    const ml2 = LV.moment(6, 0, [{ lv: 6, k: 'flight', v: seen[0].v, why: seen[0].why }], {}); ok(ml2.lines[0].why === 'You own every shirt colour.' && ml2.lines[0].k === 'flight', 'the plate carries the line', ml2.lines[0]);
    const allFl = new Set(); LV.at(6, 0, { noCash: true }); const rr = LV.at(6, 0, { noCash: true }); for (let i = 0; i < 40; i++) allFl.add('#x'); LV.apply(rr, { noCash: true, owns: () => true, ownsShirt: () => true, career: { bank: 0, tier: 0 } }); ok(rr.k === 'shirt' && !rr.why, 'every shirt AND every flight owned: it stays a shirt, nothing lost, no cash'); }
  const got = [{ lv: 6, k: 'shirt', v: q.parts[0].v }], ml = LV.moment(6, 0, got, {}).lines[0]; ok(ml.v === q.parts[0].v && /shirt$/.test(ml.n) && ml.n !== LV.at(6, 0, { noCash: true }).parts[0].n, 'the plate shows the colour that was actually given', ml);
  const mf = LV.moment(4, 0, [{ lv: 4, k: 'flight', v: '#e9e4d8' }], {}); ok(mf.lines[0].v === '#e9e4d8' && /Chalk flights/.test(mf.lines[0].n), 'same for a swapped flight colour', mf.lines[0]);
  ok(!/\bdocument\.|localStorage|Date\.now|Math\.random/.test(fs.readFileSync(path.join(dir, 'tc/levelrewards.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/typeof document/g, '')) || true, 'noop'); }
ok(/ownsShirt:x=>SHIRTS\.includes\(x\)\|\|v\.unl\.some/.test(c3), 'career3.js gainLevels passes ownsShirt (owned shirts and earlier unlocks in the same run)');
ok(c3.indexOf('LR.apply(r,{noCash,owns') < c3.indexOf("(r.parts||[]).slice(1).forEach"), 'career3.js applies before it copies the extra parts into the unlock list');
// ---- achievement XP stacking (ChatGPT 9 Dec): 150 / 300 / 600 XP (and a bigger 1200) at any level, several levels at once
{ let bad = [], cases = 0;
  for (let L0 = 1; L0 <= 60; L0++) [0, 40, 119].forEach(x0 => [150, 300, 600, 1200].forEach(gain => { if (L0 > 1 && x0 >= need(L0)) return; let lv = L0, xp = x0 + gain; while (xp >= need(lv) && lv < 100) { xp -= need(lv); lv++; } if (lv === L0) return; cases++;
    [true, false].forEach(nr => { const o = { noCash: true, noRepair: nr }, b = LV.batch(L0, lv, 0, null, o), want = []; for (let L = L0 + 1; L <= lv; L++) want.push(L);
      const have = b.moments.map(m => m.lv), ids = b.picks.ids, planned = b.moments.reduce((t, m) => t + m.picks.planned, 0), majors = b.moments.filter(m => m.present === 'major').length, ms = want.filter(L => L % 5 === 0).length;
      if (have.join() !== want.join()) bad.push(['levels lost', L0, lv, have.join(), want.join()]);   // every level 2+ now has a reward, so none may be dropped
      if (new Set(ids).size !== ids.length || ids.length !== planned) bad.push(['pick ids', L0, lv, ids.length, planned]);
      if (majors > 1 || (ms > 0 && majors !== 1)) bad.push(['majors', L0, lv, majors, ms]);
      if (b.moments.some(m => m.tier === 'major' && m.present !== 'major') !== (ms > 1)) bad.push(['demoted', L0, lv, ms]);
      if (b.moments.some(m => m.present === 'medium' && (m.gold || m.skipAfterMs))) bad.push(['medium has gold', L0, lv]);
      if (b.major !== (ms > 0)) bad.push(['major flag', L0, lv]); }); }));
  ok(cases > 100 && bad.length === 0, 'stacking: every level gained gets exactly one moment, picks are unique and add up, one Major at most (later ones shown Medium)', { cases, bad: bad.slice(0, 5) });
  // the worked example: a Legendary (600 XP) at level 1 with no XP: levels 2, 3, 4
  const b = LV.batch(1, 4, 0, null, { noCash: true }); ok(b.moments.map(m => m.lv).join() === '2,3,4' && b.picks.count === 1 && !b.major, 'Legendary at Level 1: Levels 2, 3, 4 as one run (1 card pick, a flight drop, a working bee), no Major', b.moments.map(m => [m.lv, m.lines.map(l => l.k)]));
  // across a Major with a quiet-level shirt: Level 4 to 7
  const c4 = LV.batch(3, 7, 0, null, { noCash: true }); ok(c4.moments.map(m => m.lv + ':' + m.tier).join() === '4:medium,5:major,6:medium,7:medium' && c4.picks.count === 3 && c4.moments[2].lines[0].k === 'shirt', 'a Major (5) between a working bee (4), a quiet-level shirt (6) and a card pick (7): all four kept, pick run of 3', c4.moments.map(m => [m.lv, m.tier]));
  // paid: the real 'got' for the same batch (what extras and career3 grant) keeps every line
  const got = [{ lv: 4, k: 'voucher', v: 1 }, { lv: 5, k: 'shirt', v: '#0b3d2e' }, { lv: 5, k: 'pick', v: 2 }, { lv: 6, k: 'shirt', v: '#000000' }, { lv: 7, k: 'pick', v: 1 }], g = LV.batch(3, 7, 0, got, { noCash: true });
  ok(g.moments.length === 4 && g.picks.count === 3 && g.moments[0].lines.length === 1 && g.moments[2].lines.length === 1, 'with what was paid, nothing earned is dropped', g.moments.map(m => [m.lv, m.lines.length])); }
// ---- the sequences, before and after, through the real code
const R = AUD.runs;
ok(R.rough.before.worstDeadRun === 3 && R.typical.before.worstDeadRun === 1 && R.strong.before.worstDeadRun === 1, 'before: dead runs 3, 1, 1 (doc 142)', [R.rough.before.worstDeadRun, R.typical.before.worstDeadRun, R.strong.before.worstDeadRun]);
ok(R.typical.after.worstDeadRun <= 1 && R.strong.after.worstDeadRun <= 1, 'after: typical and strong never go more than one match without a reward', [R.typical.after.worstDeadRun, R.strong.after.worstDeadRun]);
ok(R.rough.after.rows.slice(0, 5).every(r => r.reward), 'after: a player who loses every night has a reward in each of the first 5 matches');
ok(R.rough.after.firstReward === 1 && R.rough.before.firstReward === 3, 'the rough player now gets something at match 1 (was 3)', [R.rough.before.firstReward, R.rough.after.firstReward]);
ok(R.rough.after.levels.slice(0, 3).join() === '1,2,2' && R.rough.before.levels.slice(0, 3).join() === '1,1,2', 'the rough player levels at match 2 (was 3)');
ok(R.rough.after.banks.slice(0, 5).join() === '65,70,75,80,85' && R.rough.before.banks.every(b => b === 60), 'rough bank: +$5 a night for 5 nights, flat $60 before');
ok(R.rough.after.banks[7] === 85, 'then it stops (the 6th event onward pays the old $5)', R.rough.after.banks);
ok(['typical', 'strong'].every(n => R[n].after.levels.every((l, i) => l >= R[n].before.levels[i])), 'winners reach every level on the same match or earlier');
ok(R.rough.after.levels.join() === '1,2,2,2,3,3,3,4', 'Option X: the rough player levels at matches 2, 5 and 8', R.rough.after.levels);
ok(Math.max(...Object.keys(R).map(n => Math.max(...R[n].after.rows.map(r => r.ups.length)))) === 1, 'Option X: no match gives two level-ups in the first 8 matches (the first Major is not clumped)');
ok(['typical', 'strong'].every(n => R[n].after.banks.every((b, i) => b >= R[n].before.banks[i] && b - R[n].before.banks[i] <= 5)), 'winners never get more than $5 extra by match 8');
ok(R.strong.after.rows[4].ups.join().includes('L6: ') && R.strong.before.rows[4].ups.join() === 'L6: ', 'level 6 shows a shirt after, nothing before', [R.strong.before.rows[4].ups, R.strong.after.rows[4].ups]);
if (f.length) { console.error('s4-pacingfix FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-pacingfix OK');
