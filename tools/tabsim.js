#!/usr/bin/env node
// tools/tabsim.js : can the TAB (tc/tab.js) wreck the economy or skip the house ladder? (Career, S4; Producer 29 Nov 22:58)
// The pacing harness's career (tools/pacesim.js: the Circuit's own calendar, entries, prizes, promotions; the S4 opponent band; match
// outcomes from the harness's own 501 leg model, NOT the TAB's pricing model) with a betting strategy layered on. Bets are priced
// exactly as the game prices them (tc/tab.js quote / slip, the Circuit's reserve and cap), from the form the player has shown
// (the average of their last five matches), and settled on the harness's own result.
// Strategies: none | match (max stake on every match) | event (max stake on the event at its first round) | acca (match + 180 + 100+
// at max; OFF in the game while multis are off) | value (an expert who knows his TRUE chance and bets max only when the price beats it
// by 10%: the farming upper bound) | tank (throws 5 matches in 8 on purpose, 15 under his real average, to lengthen his price, then
// backs himself at max for the other 3).
// Report per profile x strategy: median bank on reaching DPNZ / the Palace, the week the villa ($700), bungalow ($2,500) and lifestyle
// block ($20k) become affordable (median), the TAB's take (staked - paid), broke dead ends.
// usage: TOPS_S4=1 node tools/tabsim.js [--careers 150] [--weeks 156]
'use strict';
const fs = require('fs'), path = require('path');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; };
const ROOT = path.resolve(__dirname, '..'), N = +opt('careers', 150), WEEKS = +opt('weeks', 156);
const load = src => { const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); return m.exports; };
const E = load(fs.readFileSync(path.join(ROOT, 'tc/circuit.js'), 'utf8')); if (E.setS4) E.setS4(process.env.TOPS_S4 !== '0');
const T = require(path.join(ROOT, 'tc/tab.js')), GS = require('./groupsim.js');
let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// the harness's own models (tools/pacesim.js + pacesim-s4-model.js)
const BAND = [[50, 58], [56, 64], [62, 70], [68, 76], [74, 82], [80, 90], [88, 100]], TAVG = [52, 65, 75, 85, 91, 95, 101], CEN = [54.5, 65.5, 74, 76, 84, 91, 100];
const shift = (v, k) => { const [lo, hi] = BAND[k], c0 = CEN[k], adj = c0 - (lo + hi) / 2, rel = Math.max(-10, Math.min(10, v - TAVG[k])) * .5; return Math.round(Math.max(Math.max(20, lo + adj), Math.min(hi + adj, c0 + rel))); };
const winLeg = (a, b, first) => { const pf = x => Math.min(.62, Math.max(.04, .03 + (x - 30) * .0052)); let r = [501, 501], t = first ? 0 : 1; const av = [a, b]; let nv = 0;
  for (let v = 0; v < 400; v++) { const x = av[t], rem = r[t];
    if (rem <= 170 && rnd() < pf(x) * (rem <= 100 ? 1.25 : .45)) { if (t === 0) nv++; return { me: t === 0, nv }; }
    const s = Math.max(0, Math.min(180, Math.round(x + .32 * x * gauss()))); if (t === 0) nv++; if (rem - s >= 2) r[t] = rem - s; t ^= 1; }
  return { me: rnd() < .5, nv }; };
function play(a, b, fmt) { const need = fmt.legs; let sets = [0, 0], t180 = 0, co = 0, lost = 0, first = rnd() < .5;
  // 180s and 100+ checkouts from Season 3's real darts (the same rates the TAB prices from: the harness's visit model doesn't do 180s or big
  // finishes realistically, so the specials are checked against the data, and the match result against the harness)
  const leg = () => { const r = winLeg(a, b, first); first = !first; for (let i = 0; i < r.nv; i++) if (rnd() < T.r180(a)) t180++; if (r.me && rnd() < T.coShare(a)) co = 1; return r.me; };
  if (fmt.sets) { while (sets[0] < fmt.sets && sets[1] < fmt.sets) { let w = 0, l = 0; while (w < need && l < need) { if (leg()) w++; else { l++; } } if (w === need) sets[0]++; else sets[1]++; } return { won: sets[0] === fmt.sets, t180, co, ww: sets[1] === 0 }; }
  let w = 0, l = 0; while (w < need && l < need) { if (leg()) w++; else l++; } return { won: w === need, t180, co, ww: l === 0, w, l }; }
const PROFILES = [{ name: 'casual', avg0: 50, cap: 85, tau: 100 }, { name: 'average', avg0: 60, cap: 95, tau: 90 }, { name: 'good', avg0: 70, cap: 102, tau: 80 }];
const HOMES = [['villa', 700], ['bungalow', 2500], ['lifestyle', 20000], ['beach', 100000]];
// The Premier League play-offs (week 22, $150k purse) are only for the top four of the league table (tc/s4league.js). Without the page
// the harness has no table, so: TOPS_PL=top4 = an upper bound (every Palace season counts you as top four); TOPS_PL=table = the table
// modelled: your eight night finishes as the harness plays them (a skipped night = a quarter-final, 0), the other seven sharing the
// night's other finishes at random (their averages sit together around the field), 5/3/2/0 points, top four on points (ties split by lot)
const PL = process.env.TOPS_PL || '', PL_PTS = { W: 5, F: 3, SF: 2, QF: 0 };
function plTop4(fins) { let mine = 0; const oth = [0, 0, 0, 0, 0, 0, 0];
  for (let n = 0; n < 8; n++) { const f = fins[n] || 'QF', pool = ['W', 'F', 'SF', 'SF', 'QF', 'QF', 'QF', 'QF']; pool.splice(pool.indexOf(f), 1); mine += PL_PTS[f];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } pool.forEach((x, i) => { oth[i] += PL_PTS[x]; }); }
  const above = oth.filter(x => x > mine).length, tied = oth.filter(x => x === mine).length; let pos = above; for (let t = 0; t < tied; t++) if (rnd() < .5) pos++; return pos < 4; }
const fmtOf = (e, bestOf) => e && e.format && e.format.sets ? { sets: e.format.sets, legs: e.format.legs } : e && e.format && e.format.legs ? { legs: e.format.legs } : { legs: Math.ceil((bestOf || 3) / 2) };
function career(p, strat) {
  const c = E.newCareer({}); let m = 0, net = 0, netLv = 0; const forms = []; const reach = {}, homeWk = {}; let staked = 0, paid = 0, dead = null, eventBet = null; const plFin = {}; let plTimes = 0;
  for (let guard = 0; guard < 20000 && c.week < WEEKS; guard++) {
    HOMES.forEach(([h, pr]) => { if (homeWk[h] == null && c.bank >= pr) homeWk[h] = c.week; });
    if (PL && c.level === 6) { const se = Math.floor((c.week - 1) / 52), wk = (c.week - 1) % 52 + 1;
      if (PL === 'top4') c.pl = { top4: true, season: se }; else if (wk >= 22 && !(c.pl && c.pl.season === se)) c.pl = { top4: plTop4(plFin[se] || {}), season: se }; }
    if (!c.live) { const cal = E.calendar(c); const e = cal.find(x => x.canAfford && !x.invite);
      if (!e) { if (cal.length) { const ro = E.recoveryOffer && E.recoveryOffer(c); if (ro) { const r = E.recoveryEntry(c, ro.id); if (r && r.ok) continue; } const a = E.advance(c); if (a && a.ok) continue; dead = 'broke'; break; }
        const w0 = c.week; E.restWeek(c); if (c.week === w0) c.week++; continue; }
      if (!E.book(c, e.id).ok) { dead = 'book'; break; } }
    let o = E.nextOpp(c); if (!o) { dead = 'no opp'; break; } const gO = GS.opp(E, c, o); if (gO) o = Object.assign({}, o, { avg: gO.avg });   /* an S4 group: your fixture; the page's table decides (tools/groupsim.js) */ const lv = c.level, ev = E.eventOf(c.live.id), tier = o.tier != null ? o.tier : lv;
    const trueMe = p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-m / p.tau)), tank = strat === 'tank' && m % 8 < 5, meNow = trueMe + 6 * gauss() - (tank ? 15 : 0), opp = shift(o.avg, tier) + 4 * gauss(), fmt = fmtOf(ev, o.legs);
    // the bet, priced exactly as the game does from the form shown so far
    let slip = null; if (strat !== 'none' && !(ev.format && (ev.format.kind === 'killer' || ev.format.kind === 'cricket' || ev.format.pairs === true || (ev.format.pairs === 'even' && c.week % 2 === 0)))) {
      const lvR = c.live, nR = lvR.rounds.length, rest = []; for (let r = lvR.round + 1; r < nR; r++) rest.push({ avg: shift(E.oppAvg(ev.level, r, nR, ev.field || 0), tier), fmt });
      const L = E.LEVELS[lv], reserve = Math.max(0, ...L.events.map(x => E.costFor ? E.costFor(c, x) : E.cost(x))), cap = Math.max(0, ...L.events.map(x => E.prizeFor(x, 'W') || 0));
      if (netLv !== lv) { netLv = lv; net = 0; } const q = T.quote({ level: lv, net, bank: c.bank, form: T.formOf(forms), fmt, opp: shift(o.avg, tier), rest, group: lvR.rounds[lvR.round] === 'G' ? (lvR.g || { w: 0, p: 0 }) : null, reserve, cap, own: null, open: { event: !!eventBet } });
      let picks = null;
      if (strat === 'match' || (strat === 'tank' && !tank)) picks = ['match']; else if (strat === 'acca') picks = ['match', '180', 'co100']; else if (strat === 'event' && lvR.round === 0 && !eventBet) picks = ['event'];
      else if (strat === 'value') { const pt = T.pMatch(trueMe, shift(o.avg, tier), fmt), mm = q.markets.find(x => x.id === 'match'); if (mm && pt * mm.mult > 1.1) picks = ['match']; }
      if (picks && q.stake.can) { const s0 = T.slip(q, picks, q.stake.min), s = T.slip(q, picks, s0.maxStake || 0); if (s.ok) { c.bank -= s.stake; staked += s.stake; slip = s; if (picks[0] === 'event') { eventBet = { ev: lvR.id, wk: c.week, pays: s.pays, stake: s.stake }; slip = null; } } } }
    const res = play(meNow, opp, fmt); m++; forms.push(meNow);
    if (slip) { const ok = slip.picks.every(pk => pk === 'match' ? res.won : pk === '180' ? res.t180 >= 1 : pk === 'co100' ? !!res.co : pk === 'whitewash' ? res.won && res.ww : false); if (ok) { c.bank += slip.pays; paid += slip.pays; } net += (ok ? slip.pays : 0) - slip.stake; }
    if (gO && res.w != null) GS.record(E, c, res.w, res.l, (a, b) => winLeg(shift(a, tier) + 4 * gauss(), shift(b, tier) + 4 * gauss(), rnd() < .5).me);
    const wB = c.week, rr = E.result(c, res.won);
    if (rr && rr.done && ev.id === 'pl_night') { const se = Math.floor((wB - 1) / 52), n = Math.floor(((wB - 1) % 52 + 1 - 6) / 2); (plFin[se] = plFin[se] || {})[n] = rr.fin; }
    if (rr && rr.done && ev.id === 'pl_playoffs') plTimes++;
    if (eventBet && (!res.won || (rr && rr.done))) { if (rr && rr.done && rr.fin === 'W') { c.bank += eventBet.pays; paid += eventBet.pays; net += eventBet.pays; } net -= eventBet.stake || 0; eventBet = null; }
    if (c.level !== lv && reach[c.level] == null) reach[c.level] = { week: c.week, bank: c.bank };
  }
  return { reach, homeWk, staked, paid, dead, bank: c.bank, level: c.level, plTimes };
}
const q = (a, f) => { if (!a.length) return '-'; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
console.log(`TOPS tabsim · ${N} careers x ${WEEKS} weeks · bets priced by tc/tab.js, results by the harness's own 501 model`);
for (const p of PROFILES) { console.log(`\n${p.name} (avg ${p.avg0} -> ${p.cap})`);
  for (const st of opt('strats', 'none,match,event,value,tank').split(',')) { sd = 4242 + p.avg0; const runs = []; for (let i = 0; i < N; i++) runs.push(career(p, st));
    const take = runs.reduce((a, r) => a + r.staked - r.paid, 0), stk = runs.reduce((a, r) => a + r.staked, 0);
    // the week a home becomes affordable: the median over EVERY career (one that never gets there counts as never), so a lucky few can't
    // pull the figure forward; p10 = how early the luckiest tenth gets it
    const hw = h => { const w = runs.map(r => r.homeWk[h] != null ? r.homeWk[h] : 9999); const m = q(w, .5), lo = q(w, .1); return `${m >= 9999 ? 'never' : m} p10 ${lo >= 9999 ? 'never' : lo} (${w.filter(x => x < 9999).length}/${N})`; };
    const bk = l => { const b = runs.filter(r => r.reach[l]).map(r => Math.round(r.reach[l].bank)); return b.length ? q(b, .5) : '-'; };
    const lvW = l => { const b = runs.filter(r => r.reach[l]).map(r => r.reach[l].week); return b.length ? q(b, .5) : '-'; };
    console.log(`  ${st.padEnd(6)} TAB take ${stk ? Math.round(take / stk * 100) + '% of $' + Math.round(stk / N) + '/career' : '-'} · villa wk ${hw('villa')} · bungalow wk ${hw('bungalow')} · lifestyle wk ${hw('lifestyle')} · beach wk ${hw('beach')} · DPNZ wk ${lvW(3)} bank $${bk(3)} · Palace wk ${lvW(6)} bank $${bk(6)} · broke ${runs.filter(r => r.dead).length}/${N}${PL ? ` · PL play-offs ${runs.reduce((a, r) => a + r.plTimes, 0)} in ${N} careers` : ""}`); } }
