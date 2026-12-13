// Backlog 53 (night settlement), the money check, node only (no browser). usage: node tests/s4-hubsettle-money.js [dir]
//  The settlement block shows no number of its own: entry = history .cost, prize = history .prize, retainer = history .ret, debt = the circuit's debt drop,
//  and the bank change = bank now minus a bank captured by THIS test before booking. Here the real engine (tc/circuit.js, with tc/s4pace.js wrapped first, as in the page)
//  plays many nights across levels, with debt, a recovery entry, a sponsor retainer, the Pub catch-up pay and promotions, and every night must satisfy:
//    before == the bank captured before booking (when nothing else touched it), change == bank now - before, sum of the lines == change,
//    other (the plug) == the promotion grant and nothing else, and no line is invented.
//  Also: flag off installs nothing and leaves the engine function untouched; the wrapper keeps the engine's own return value and the pace marker.
process.env.TOPS_S4 = '1';
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')); const f = [];
const ok = (c, m) => { if (!c && f.length < 30) f.push(m); };
const fresh = () => { for (const k of Object.keys(require.cache)) if (/tc[\\/](circuit|s4pace|s4hubsettle)\.js$/.test(k)) delete require.cache[k];
  const H = require(path.join(dir, 'tc/s4hubsettle.js')); const mem = {}; H.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  return { E: require(path.join(dir, 'tc/circuit.js')), P: require(path.join(dir, 'tc/s4pace.js')), H }; };
let nights = 0, withDebt = 0, withRet = 0, withUp = 0, withRec = 0, withPace = 0, withFunded = 0;

// ---------- flag off: nothing installed ----------
{ const { E, H } = fresh(); const before = E.result; H.install(E, false); ok(E.result === before && !E.result._hs, 'flag off: the engine result function is untouched');
  ok(H.DEFAULT_ON === true, 'DEFAULT_ON must ship true; ?hubsettle=0 is the kill switch'); }

// ---------- the ledger over real nights ----------
function night(E, H, c, id, how, opt) {
  const bank0 = c.bank, debt0 = c.debt | 0, e0 = E.eventOf(id), bk = opt && opt.rec ? E.recoveryEntry(c, id) : E.book(c, id); if (!bk.ok) return null;
  if (opt && opt.spend) c.bank -= opt.spend;   /* a shop buy between booking and the result: not itemised, must surface as 'other' and nothing else */
  const recovery = !!(c.live && c.live.recovery); let r, g = 0;
  for (; g < 40 && c.live; g++) r = E.result(c, typeof how === 'function' ? how(g) : how === 'W' ? true : false);
  if (!r || !r.done) return null;
  const R = H.raw.last; ok(R && R.id === id, id + ': raw captured for the finished event'); if (!R) return null;
  const rec = c.history[c.history.length - 1];
  const L = H.ledger({ rec: R.rec, bankPre: R.bankPre, debtPre: R.debtPre, debtPost: R.debtPost, recovery: R.recovery, bank0: R.bank0, grant: R.grant, bankNow: c.bank, sponsor: 0, sponsorPrior: R.prior, up: R.up });
  nights++; if (debt0) withDebt++; if (rec.ret) withRet++; if (r.up) withUp++; if (recovery) withRec++; if (rec.pace) withPace++; if (rec.funded) withFunded++;
  const tag = id + ' w' + rec.week + (recovery ? ' recovery' : '') + (debt0 ? ' debt' : '');
  // lines equal the values the game holds
  const ent = L.rows.find(x => x.k === 'entry'), pr = L.rows.find(x => x.k === 'prize'), rt = L.rows.find(x => x.k === 'retainer'), db = L.rows.find(x => x.k === 'debt'), ot = L.rows.find(x => x.k === 'other');
  ok((ent ? -ent.amt : 0) === (recovery ? 0 : rec.cost | 0), tag + ': entry line ' + JSON.stringify(ent) + ' vs history cost ' + rec.cost);
  ok((pr ? pr.amt : 0) === (rec.prize | 0) && (pr ? pr.amt : 0) === (r.prize | 0), tag + ': prize line ' + JSON.stringify(pr) + ' vs history ' + rec.prize + ' / result ' + r.prize);
  ok((rt ? rt.amt : 0) === (rec.ret | 0) && (rt ? rt.amt : 0) === (r.ret | 0), tag + ': retainer line vs history');
  ok((db ? -db.amt : 0) === Math.max(0, debt0 - (c.debt | 0)) + (recovery ? 0 : 0) || recovery, tag + ': debt line ' + JSON.stringify(db) + ' vs debt drop ' + (debt0 - c.debt));
  // the headline: the bank before booking, captured here, and the change
  const entryOut = recovery ? 0 : (rec.cost | 0);
  ok(bank0 === L.before, tag + ': bank before booking ' + L.before + ' must equal the bank captured before booking ' + bank0);
  ok(L.bank === c.bank && L.change === c.bank - bank0, tag + ': change ' + L.change + ' must equal bank now ' + c.bank + ' minus before ' + bank0);
  ok(L.sum === L.change, tag + ': the lines sum to ' + L.sum + ' but the change is ' + L.change);
  const grant = r.up ? (r.up.grant | 0) : 0, spend = opt && opt.spend ? opt.spend : 0, pm = L.rows.find(x => x.k === 'promo');
  ok((pm ? pm.amt : 0) === grant, tag + ': the promotion line ' + (pm && pm.amt) + ' must be the promotion grant ' + grant);
  ok((ot ? ot.amt : 0) === -spend, tag + ': the unexplained line ' + (ot && ot.amt) + ' must be exactly the named source (a test-made shop spend of ' + spend + ', else zero)');
  ok(R.bank0 === (opt && opt.rec ? null : bank0), tag + ': bank read at booking ' + R.bank0 + ' vs captured ' + bank0); ok(L.exact === !(opt && opt.rec), tag + ': exact flag');
  ok(L.rows.every(x => x.amt !== 0), tag + ': no zero line');
  ok(entryOut >= 0 && L.rows.length <= 6, tag + ': at most six lines');
  return { L, rec, r, c };
}
for (const mode of ['pace-on', 'pace-off']) {
  for (const how of ['W', 'L', (g) => g < 2]) {
    const { E, P, H } = fresh(); if (mode === 'pace-on') P.install(E, true); H.install(E, true); ok(!!E.result._hs && (mode === 'pace-off' || !!E.result._pace), mode + ': wrappers in place, pace marker kept');
    // the engine's return value is passed through untouched
    const c = E.newCareer({ bank: 60 });
    for (let i = 0; i < 14; i++) { c.week = i + 1; const cal = E.calendar(c).filter(x => !x.invite && x.canAfford); const e = cal.find(x => x.id === 'pub_night') || cal[0]; if (!e) break; night(E, H, c, e.id, how); }
  }
}
// rich careers: every level, sponsor retainer on, debt, promotions, funded trips
for (const seed of [1, 2, 3]) {
  const { E, P, H } = fresh(); P.install(E, true); H.install(E, true); E.setRet(true); E.setRetCap(1, 0);
  const c = E.newCareer({ bank: 200000 }); c.ret = { id: 'harrows' };
  for (let i = 0; i < 70; i++) { c.week = (c.week | 0) + 1; if (i === 5) c.debt = 400; if (i % 9 === 8 && seed === 2) { c.bank = 0; c.debt = 0; }
    const cal = E.calendar(c).filter(x => !x.invite && x.canAfford); if (!cal.length) { const o = E.recoveryOffer(c); if (o) { night(E, H, c, o.id, 'L', { rec: 1 }); continue; } c.bank += 500; continue; }
    const e = cal[(i * seed) % cal.length]; night(E, H, c, e.id, seed === 1 ? 'W' : seed === 2 ? 'L' : (g => g < 3), seed === 3 && i % 7 === 0 && c.bank > 100 ? { spend: 20 } : null); }
}
ok(nights >= 80, 'enough nights simulated: ' + nights);
ok(withRet > 0 && withUp > 0 && withDebt > 0, 'the run covered retainer ' + withRet + ', promotion ' + withUp + ', debt ' + withDebt + ' (each must be above 0)');

// ---------- the ledger function on hand-made cases (sponsor pay, earlier sponsor pay, recovery) ----------
{ const { H } = fresh();
  let L = H.ledger({ rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 55, debtPre: 0, debtPost: 0, bankNow: 100, sponsor: 10, sponsorPrior: 0 });
  ok(L.before === 60 && L.change === 40 && L.sum === 40 && L.rows.map(r => r.k + r.amt).join() === 'entry-5,prize35,sponsor10', 'hand: sponsor pay line ' + JSON.stringify(L));
  L = H.ledger({ rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 70, debtPre: 0, debtPost: 0, bankNow: 105, sponsor: 0, sponsorPrior: 15 });
  ok(L.before === 60 && L.change === 45 && L.sum === 45 && L.rows.map(r => r.k + r.amt).join() === 'entry-5,prize35,sponsor15', 'hand: sponsor pay from earlier matches of the night is part of the sponsor line, and the bank before booking is unchanged: ' + JSON.stringify(L));
  L = H.ledger({ rec: { cost: 30, prize: 0, fin: 'R16', level: 1 }, bankPre: 20, debtPre: 0, debtPost: 0, bankNow: 20, sponsor: 0, sponsorPrior: 0, recovery: true });
  ok(!L.rows.some(r => r.k === 'entry') && L.change === 0, 'hand: a recovery entry takes nothing out of the bank');
  L = H.ledger({ rec: { cost: 5, prize: 10, fin: 'R8', level: 0 }, bankPre: 85, debtPre: 0, debtPost: 0, bankNow: 95, sponsor: 0, sponsorPrior: 0 });
  ok(L.change === 5 && L.rows.length === 2, 'hand: net positive, two lines'); }
{ const { H } = fresh();
  let L = H.ledger({ rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 55, debtPre: 0, debtPost: 0, bank0: 60, bankNow: 90, sponsor: 0, sponsorPrior: 0 });
  ok(L.exact && L.before === 60 && !L.rows.some(r => r.k === 'other'), 'hand: exact before from the booking note');
  L = H.ledger({ rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 35, debtPre: 0, debtPost: 0, bank0: 60, bankNow: 70, sponsor: 0, sponsorPrior: 0 });
  ok(L.rows.find(r => r.k === 'other').amt === -20 && L.sum === L.change, 'hand: a $20 spend between rounds is an Other change, not hidden: ' + JSON.stringify(L.rows));
  L = H.ledger({ rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 55, debtPre: 0, debtPost: 0, bankNow: 90, sponsor: 0, sponsorPrior: 0 }); ok(!L.exact, 'hand: no booking note is an estimate'); }

// ---------- r2: the wrapper must never change the engine's behaviour ----------
function play(E, how) { const c = E.newCareer({ bank: 300 }); const out = []; for (let i = 0; i < 12; i++) { c.week = i + 1; const cal = E.calendar(c).filter(x => !x.invite && x.canAfford); if (!cal.length) break; const bk = E.book(c, cal[i % cal.length].id); out.push(JSON.stringify(bk)); for (let g = 0; g < 40 && c.live; g++) out.push(JSON.stringify(E.result(c, how(i, g)))); } return JSON.stringify({ out, c }); }
const hw = (i, g) => (i + g) % 3 !== 0;
const baseline = (() => { const { E } = fresh(); return play(E, hw); })();
{ const { E, H } = fresh(); H.install(E, true); ok(play(E, hw) === baseline, 'wrapped engine returns, history and bank identical to the unwrapped engine'); }
for (const mode of ['capture', 'after', 'book']) { const { E, H } = fresh(); H.install(E, true); H._fault = k => { if (k === mode) throw new Error('boom ' + k); }; ok(play(E, hw) === baseline, 'fault in ' + mode + ': the engine flow completes and returns identically'); }
{ const { E, H } = fresh(); H.install(E, true); const bad = { getItem() { throw new Error('get'); }, setItem() { throw new Error('set'); } }; H.localStorage = bad; ok(play(E, hw) === baseline, 'localStorage throwing on get and set: engine flow identical'); }
{ const { E, H } = fresh(); H.install(E, true); const half = { getItem: () => '{"v":2,"b":', setItem() { throw new Error('quota'); } }; H.localStorage = half; ok(play(E, hw) === baseline, 'corrupt stored JSON and a full disk: engine flow identical'); }
{ /* arguments, this, exceptions: seen exactly once by the original */
  const { E, H } = fresh(); let calls = 0, seen = null; const o = E.result; E.result = function () { calls++; seen = { t: this, a: [].slice.call(arguments) }; return o.apply(this, arguments); }; H.install(E, true);
  const c = E.newCareer({ bank: 300 }); c.week = 1; const e = E.calendar(c).find(x => x.canAfford && !x.invite); E.book(c, e.id); const ctx = { x: 1 }; E.result.call(ctx, c, true, 'extra');
  ok(calls === 1 && seen.t === ctx && seen.a.length === 3 && seen.a[2] === 'extra', 'original called once with the same this and all arguments');
  let e1 = null, e2 = null; try { E.result(null, true); } catch (x) { e1 = x && x.message; } const { E: E2 } = fresh(); try { E2.result(null, true); } catch (x) { e2 = x && x.message; } ok(e1 === e2, 'exception passes through unchanged: ' + e1 + ' vs ' + e2); }
// installing twice, and a second copy of the module, must not double wrap or record twice
{ const { E, H } = fresh(); H.install(E, true); const w = E.result, wb = E.book; ok(H.install(E, true) === false && E.result === w && E.book === wb, 'second install changes nothing');
  const H2 = require(path.join(dir, 'tc/s4hubsettle.js')); H2.install && H2.install(E, true); ok(E.result === w, 'a repeated load does not wrap again');
  const c = E.newCareer({ bank: 300 }); c.week = 1; const e = E.calendar(c).find(x => x.canAfford && !x.invite); E.book(c, e.id); let n0 = H.raw.n; for (let g = 0; g < 40 && c.live; g++) E.result(c, true); ok(H.raw.n === n0 + 1, 'one night is recorded once, not twice: ' + (H.raw.n - n0)); }
// owner namespace, bounded growth, clean-up
{ const { E, H } = fresh(); let who = 'guest/career'; H.owner = () => who; H.install(E, true);
  const c1 = E.newCareer({ bank: 300 }), c2 = E.newCareer({ bank: 900 }); c1.week = 3; c2.week = 3;
  const ev = c => E.calendar(c).find(x => x.canAfford && !x.invite);
  E.book(c1, ev(c1).id); const k1 = who + '|' + c1.live.id + '|3'; who = 'u:abc/career'; E.book(c2, ev(c2).id); const k2 = who + '|' + c2.live.id + '|3';
  ok(H.bookGet(k1) && H.bookGet(k1).bank0 === 300 && H.bookGet(k2) && H.bookGet(k2).bank0 === 900 && k1 !== k2, 'two owners with unfinished bookings keep separate notes');
  who = 'guest/career'; for (let g = 0; g < 40 && c1.live; g++) E.result(c1, true);
  ok(H.raw.last.bank0 === 300, 'guest result uses the guest note, not the account one: ' + H.raw.last.bank0); ok(!H.bookGet(k1) && !!H.bookGet(k2), 'finishing a booking drops only its own note');
  for (let i = 0; i < 20; i++) H.bookSet('guest/career|x' + i + '|' + i, { bank0: i }); const all = JSON.parse(H.localStorage.getItem('tops_hs_night')); ok(Object.keys(all.b).length <= H.MAXB, 'notes are capped at ' + H.MAXB + ': ' + Object.keys(all.b).length);
  const mem = JSON.parse(H.localStorage.getItem('tops_hs_night')); const kk = Object.keys(mem.b)[0]; mem.b[kk].t = Date.now() - H.MAXAGE - 1000; H.localStorage.setItem('tops_hs_night', JSON.stringify(mem)); H.bookSet('guest/career|y|1', { bank0: 1 }); ok(!JSON.parse(H.localStorage.getItem('tops_hs_night')).b[kk], 'an old note is pruned'); }

// ---------- r3: sponsor pay comes from the sponsor module's own record; the booking clears the last night ----------
{ const { H } = fresh(); const sv = global.save;
  const mk = (e, f) => ({ id: 'goldenfry', lv: 0, cap: 100, boost: 1, small: false, earned: e, ...(f || {}) });
  global.save = { sp: { id: 'goldenfry', c: mk(10), hist: [] } }; const a = H.takeSp();
  global.save.sp.c.earned = 30; const b = H.takeSp(); ok(H.spDelta(a, b) === 20, 'sponsor pay is the contract earned delta: ' + H.spDelta(a, b));
  ok(H.spDelta(a, a) === 0, 'no pay, no sponsor line (a bank movement alone is never sponsor pay)');
  global.save.sp.c = mk(0, { cap: 200 }); global.save.sp.hist = [{ id: 'goldenfry', earned: 45 }]; const c2 = H.takeSp(); ok(H.spDelta(a, c2) === 35, 'contract ended meanwhile: the history entry total counts, ' + H.spDelta(a, c2));
  ok(H.spDelta(null, b) === 30, 'signed after booking: what the new contract has earned'); ok(H.spDelta(a, null) === 0, 'sponsor gone: nothing counted');
  global.save = { sp: null }; ok(H.takeSp() === null && H.spDelta(null, null) === 0, 'no sponsor: nothing');
  /* an unrelated bank movement after the result call lands in Other, with the sponsor line unchanged */
  const base = { rec: { cost: 5, prize: 35, fin: 'W', level: 0 }, bankPre: 55, debtPre: 0, debtPost: 0, bank0: 60, sponsorPrior: 0 };
  let L = H.ledger(Object.assign({}, base, { bankNow: 90 + 13, sponsor: 0 })); ok(!L.rows.some(r => r.k === 'sponsor') && L.rows.find(r => r.k === 'other').amt === 13, 'a +13 bank movement with no sponsor pay is Other change: ' + JSON.stringify(L.rows));
  L = H.ledger(Object.assign({}, base, { bankNow: 90 + 20 + 13, sponsor: 20 })); ok(L.rows.find(r => r.k === 'sponsor').amt === 20 && L.rows.find(r => r.k === 'other').amt === 13 && L.sum === L.change, 'sponsor 20 stays 20 and the extra 13 is Other: ' + JSON.stringify(L.rows));
  global.save = sv; if (sv === undefined) delete global.save; }
{ const { E, H } = fresh(); H.install(E, true); const c = E.newCareer({ bank: 300 }); c.week = 1; const ev = E.calendar(c).find(x => x.canAfford && !x.invite);
  E.book(c, ev.id); for (let g = 0; g < 40 && c.live; g++) E.result(c, true); ok(!!H.raw.last, 'a finished night is held');
  const c2 = E.newCareer({ bank: 300 }); c2.week = 1; E.book(c2, ev.id); ok(H.raw.last === null, 'booking clears the last night, so a same-event same-week night can never show the old one'); }
console.log('nights', nights, 'debt', withDebt, 'retainer', withRet, 'promotion', withUp, 'recovery', withRec, 'pace', withPace, 'funded', withFunded);
if (f.length) { console.log('s4-hubsettle-money FAIL\n' + f.join('\n')); process.exit(1); } console.log('s4-hubsettle-money PASS'); process.exit(0);
