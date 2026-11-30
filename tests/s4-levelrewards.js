// Level rewards (tc/levelrewards.js; Hayden 19:42 'level ups more exciting'). Node only.
//  - every level 1-100 gives one visible reward (plus the stat point the game already gives); a 5-level cycle: cash, card pick, flight,
//    working bee voucher, MILESTONE (shirt + 2 picks + cash; titles at 10s; a level-only celebration at 25/50/75/100)
//  - career3.js's own flights, shirts, titles and cash amounts are kept (old unlocks line up); cash on 2 levels in 5, never more than before
//  - teaser: the next level's reward and the next milestone; vouchers cover quick wins only (never the big jobs), held up to 3
//  - the career3.js hook patch applies cleanly and falls back to the old track without the module
// usage: node tests/s4-levelrewards.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const R = require(path.join(dir, 'tc/levelrewards.js')), C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')); C.setS4(true); H.useCircuit(C);
const all = Array.from({ length: 100 }, (_, i) => R.at(i + 1, 0));
ok(all.every(r => r.parts.length && r.n && r.k), 'every level 1-100 gives something visible');
ok(all.filter(r => r.milestone).length === 20 && all.filter(r => r.milestone).every(r => r.parts.some(p => p.k === 'shirt') && r.parts.some(p => p.k === 'pick' && p.v === 2) && r.parts.some(p => p.k === 'cash')), 'milestones every 5: shirt + 2 picks + cash');
ok([10, 20, 30, 40, 50, 60, 70, 80, 90, 100].every(L => R.at(L).k === 'title'), 'titles every 10 (career3.js\'s own)');
ok([25, 50, 75, 100].every(L => R.at(L).parts.some(p => p.k === 'cel')) && all.filter(r => r.parts.some(p => p.k === 'cel')).length === 4, 'level-only celebrations at 25/50/75/100');
ok(R.at(100).big === 3 && R.at(10).big === 2 && R.at(5).big === 1 && R.at(7).big === 0, 'big: celebration > title > milestone > normal');
// career3.js's own tables (old unlocks line up): read them out of the file
const c3 = fs.readFileSync(path.join(dir, 'career3.js'), 'utf8'); const CASHR = JSON.parse(c3.match(/const CASHR=(\[[^\]]*\])/)[1]); ok(JSON.stringify(CASHR) === JSON.stringify(R.CASHR), 'cash amounts are career3.js\'s');
ok(all.filter(r => r.lv % 5 === 3).every(r => r.k === 'flight' && r.parts[0].options.length === 3 && new Set(r.parts[0].options.map(o => o.v)).size === 3), 'a flight drop on 5k+3: pick 1 of 3');
ok([17, 37, 57, 77, 97].every(L => R.at(L).parts[0].lucky && R.at(L).parts[0].v === 2) && all.filter(r => r.parts.some(p => p.lucky)).length === 5, 'every 4th card-pick level is a lucky pick (2 picks)');
ok([20, 40, 60, 80, 90, 100].every(L => R.at(L).parts.some(p => p.prestige)) && all.filter(r => r.parts.some(p => p.prestige)).length === 6, 'prestige cosmetics at 20/40/60/80/90/100, never elsewhere');
ok(all.every(r => r.parts.filter(p => p.k === 'cash').every(p => p.v === R.CASHR[0])), 'milestone cash never scales (prestige, not cash)');
// cash: 2 levels in 5 now; career3's old track paid cash on levels not 2, %3, %5 or a title
const oldCash = Array.from({ length: 100 }, (_, i) => i + 1).filter(L => !(L === 2 || L % 3 === 0 || L % 5 === 0)).length, newCash = all.reduce((s, r) => s + r.parts.filter(p => p.k === 'cash').length, 0);
ok(newCash <= oldCash, 'cash paid no more often than the old track', { oldCash, newCash });
// teaser
const t = R.teaser(7, 2); ok(t.next.lv === 8 && t.milestone.lv === 10 && t.inLevels === 3 && /Next level: /.test(t.line) && /Level 10: /.test(t.line), 'teaser: next level + next milestone', t);
ok(R.teaser(100).next === null, 'no teaser past 100');
// apply(): picks via the card API, vouchers into the house, milestone cash, celebrations unlocked; noCash respected
const aw = []; const TC = { award: (k, kind, why) => { aw.push([k, kind, why]); return true; }, st: () => ({ unl: TC._u }), _u: {} };
const c = { bank: 0, tier: 0, circuit: C.newCareer({ week: 3, bank: 0 }) };
R.apply(R.at(12), { TC, HOME: H, career: c }); ok(aw.length === 1 && aw[0][0] === 'lvl:12:0' && aw[0][1] === 'level', 'a card pick goes through award() with a unique key', aw);
R.apply(R.at(14), { TC, HOME: H, career: c }); ok(H.vouchers(c).held === 1, 'a voucher lands in the house', H.vouchers(c));
R.apply(R.at(19), { TC, HOME: H, career: c }); R.apply(R.at(24), { TC, HOME: H, career: c }); const b0 = c.bank; R.apply(R.at(29), { TC, HOME: H, career: c });
ok(H.vouchers(c).held === 3 && c.bank === b0 + R.CASHR[0], 'holding 3 vouchers: the 4th pays the cash bonus instead', { v: H.vouchers(c), bank: c.bank });
const b1 = c.bank; R.apply(R.at(25), { TC, HOME: H, career: c }); ok(c.bank === b1 + R.CASHR[0] && TC._u.cel_lv25 && aw.filter(a => /^lvl:25:/.test(a[0])).length === 2, 'milestone 25: its cash, 2 picks, the celebration', { bank: c.bank, u: TC._u });
const b2 = c.bank; R.apply(R.at(35), { TC, HOME: H, career: c, noCash: true }); ok(c.bank === b2, 'noCash (the catch-up path) pays no cash');
// flight drop: skips owned colours; all owned -> the cash bonus; choose() swaps the pick
{ const fr = R.at(18, 1), own = new Set([fr.parts[0].options[0].v]); const cc = { bank: 0, tier: 1 }; R.apply(fr, { TC, HOME: H, career: cc, owns: x => own.has(x) }); ok(fr.v === fr.parts[0].options[1].v, 'the drop skips a colour you own', fr.parts[0]);
  const v3 = { unl: [{ lv: 18, k: 'flight', v: fr.v }] }; ok(R.choose(fr, fr.parts[0].options[2].v, v3) && v3.unl[0].v === fr.parts[0].options[2].v, 'choose() swaps the unlocked colour');
  const fa = R.at(23, 1); R.apply(fa, { TC, HOME: H, career: cc, owns: () => true }); ok(fa.parts[0].k === 'cash' && cc.bank === R.CASHR[1], 'every colour owned: the cash bonus instead', { p: fa.parts[0], bank: cc.bank }); }
// a working bee can always be cashed in (a done-up house never strands one)
{ const e = { bank: 0, tier: 2, circuit: C.newCareer({ week: 3, bank: 0 }) }; H.grantVoucher(e); const r2 = R.cashVoucher(e, H); ok(r2.ok && e.bank === R.CASHR[2] && H.vouchers(e).held === 0, 'cash in a working bee for the bonus', r2); }
// vouchers: quick wins only; a big job refused; free when used
H.setRepairArt(Object.fromEntries(Object.entries(H.REPAIRS).map(([s, L]) => [s, { classic: [...new Set(L.flatMap(x => x[4]))] }])));
const d = { bank: 5000, circuit: C.newCareer({ week: 3, bank: 5000 }) }; H.grantVoucher(d); const L = H.repairs(d);
ok(L.filter(x => x.voucher).length >= 3 && L.filter(x => x.voucher).every(x => x.price <= H.VOUCHER_CAP.shack), 'the shack: 3+ jobs a working bee can do, all quick wins', L.filter(x => x.voucher).map(x => x.id));
let r = H.useVoucher(d, 'dm_line'); ok(!r.ok && /Too big/.test(r.why) && H.vouchers(d).held === 1, 'a big job: refused, voucher kept', r);
r = H.useVoucher(d, 'dm_rubbish'); ok(r.ok && r.charged === 0 && d.bank === 5000 && H.vouchers(d).held === 0 && H.repairs(d).find(x => x.id === 'dm_rubbish').done, 'a quick job: free, voucher used', r);
ok(Object.entries(H.REPAIRS).every(([s, J]) => J.filter(x => x[3] <= H.VOUCHER_CAP[s]).length >= 3), 'every stage has 3+ voucher-sized jobs');
ok(Object.entries(H.REPAIRS).every(([s, J]) => H.VOUCHER_CAP[s] * 3 < J.reduce((a, x) => a + x[3], 0) * 0.35), 'three vouchers never cover more than a third of a house\'s work');
// the career3.js hook (Hayden pushes career3.js): applies cleanly; without TOPS_LVREW the old track runs
const pt = path.join(dir, 'wip/s4/levelrewards-career3.patch'); ok(fs.existsSync(pt), 'the career3.js patch is in wip/s4');
if (fs.existsSync(pt)) { const P = fs.readFileSync(pt, 'utf8'); ok(/LR\?LR\.at\(v\.lv,tierOf\(\)\):rewardAt\(v\.lv\)/.test(P) && /LR\.apply\(r,\{noCash,owns:/.test(P), 'the patch falls back to rewardAt and passes noCash'); }
// extras for Experience's tiles (live without the career3 hook): picks, vouchers, celebrations, prestige; once per level, kept in the save
{ const paid = {}, unl = {}; const TC = { award: k => paid[k] ? false : (paid[k] = 1, true), st: () => ({ unl }) }; let held = 0; const HM = { grantVoucher: (c, m) => held >= m ? { ok: false } : (held++, { ok: true }) };
  const cr = { tier: 0, bank: 0 }, D = { career: cr, TC, HOME: HM };
  const a = R.extras(11, 15, D); ok(a.map(x => x.k).join() === 'pick,voucher,pick', '12-15: a card pick, a working bee, the milestone\'s 2 picks', a);
  ok(Object.keys(paid).length === 3 && cr.lvrew === 15 && cr.bank === 0, 'picks paid once each, no cash (S4), save marker at 15', { paid, cr });
  ok(R.extras(11, 15, D).length === 0 && Object.keys(paid).length === 3, 'a second call (reload, re-shown screen) pays nothing');
  const cr2 = { tier: 0, bank: 0 }; ok(R.extras(30, 31, { career: cr2, TC, HOME: HM }).length === 0 && cr2.lvrew === 31, 'an old save starts at its level: no back-pay flood');
  held = 3; ok(!R.extras(23, 24, { career: { tier: 0 }, TC, HOME: HM }).length, 'a 4th working bee shows nothing (no cash to swap in S4)');
  const b = R.extras(19, 20, { career: { tier: 0 }, TC, HOME: HM }); ok(b.some(x => x.k === 'cos') && unl.shirt_sig, 'level 20: the signature shirt unlocked and shown', b);
  { const c9 = { tier: 0 }; ok(!R.extras(11, 12, { career: c9, TC, HOME: HM, v3: { unl: [{ lv: 12, k: 'pick', parts: [{ k: 'pick', v: 1 }] }] } }).length && c9.lvrew === 12, 'with the career3 hook applied, nothing is paid twice'); }
  ok(R.chase(10).lv === 12 && R.chase(12).lv === 14 && R.chase(97).lv === 99, 'the chase: the next extra-giving level'); }
console.log(f.length ? 'FAIL s4-levelrewards\n - ' + f.join('\n - ') : 'PASS s4-levelrewards'); process.exit(f.length ? 1 : 0);
