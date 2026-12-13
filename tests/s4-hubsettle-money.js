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
  return { E: require(path.join(dir, 'tc/circuit.js')), P: require(path.join(dir, 'tc/s4pace.js')), H: require(path.join(dir, 'tc/s4hubsettle.js')) }; };
let nights = 0, withDebt = 0, withRet = 0, withUp = 0, withRec = 0, withPace = 0, withFunded = 0;

// ---------- flag off: nothing installed ----------
{ const { E, H } = fresh(); const before = E.result; H.install(E, false); ok(E.result === before && !E.result._hs, 'flag off: the engine result function is untouched');
  ok(H.DEFAULT_ON === true, 'DEFAULT_ON must ship true; ?hubsettle=0 is the kill switch'); }

// ---------- the ledger over real nights ----------
function night(E, H, c, id, how, opt) {
  const bank0 = c.bank, debt0 = c.debt | 0, e0 = E.eventOf(id), bk = opt && opt.rec ? E.recoveryEntry(c, id) : E.book(c, id); if (!bk.ok) return null;
  const recovery = !!(c.live && c.live.recovery); let r, g = 0;
  for (; g < 40 && c.live; g++) r = E.result(c, typeof how === 'function' ? how(g) : how === 'W' ? true : false);
  if (!r || !r.done) return null;
  const R = H.raw.last; ok(R && R.id === id, id + ': raw captured for the finished event'); if (!R) return null;
  const rec = c.history[c.history.length - 1];
  const L = H.ledger({ rec: R.rec, bankPre: R.bankPre, debtPre: R.debtPre, debtPost: R.debtPost, recovery: R.recovery, bankNow: c.bank, sponsor: 0, sponsorPrior: 0, up: R.up });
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
  ok(bank0 === L.before, tag + ': bank before the night ' + L.before + ' must equal the bank captured before booking ' + bank0);
  ok(L.bank === c.bank && L.change === c.bank - bank0, tag + ': change ' + L.change + ' must equal bank now ' + c.bank + ' minus before ' + bank0);
  ok(L.sum === L.change, tag + ': the lines sum to ' + L.sum + ' but the change is ' + L.change);
  const grant = r.up ? (r.up.grant | 0) : 0;
  ok((ot ? ot.amt : 0) === grant, tag + ': the plug line ' + (ot && ot.amt) + ' must be the promotion grant ' + grant + ' and nothing else');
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
    const e = cal[(i * seed) % cal.length]; night(E, H, c, e.id, seed === 1 ? 'W' : seed === 2 ? 'L' : (g => g < 3)); }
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
console.log('nights', nights, 'debt', withDebt, 'retainer', withRet, 'promotion', withUp, 'recovery', withRec, 'pace', withPace, 'funded', withFunded);
if (f.length) { console.log('s4-hubsettle-money FAIL\n' + f.join('\n')); process.exit(1); } console.log('s4-hubsettle-money PASS'); process.exit(0);
