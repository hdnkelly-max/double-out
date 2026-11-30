/* TOPS Season 4 · THE TAB: back yourself (Career's rules; Engine draws the card in the town). Behind ?s4=1.
   Hayden 29 Nov 19:58: "Those bet amounts are tiny, no one will interact with that when they win more for just playing anyway."
   Producer: a bet should be a real decision now that money has a purpose (the house ladder), and it must not be farmable or break the
   economy. Pure functions (Node-testable, used by tools/tabsim.js) + a small page glue (TOPS_TAB).

   MARKETS (all on YOUR Circuit matches; settled by the Circuit's own result, never by anything the TAB decides):
     match      win tonight's match
     event      win the whole event from here (every round left; the bigger price)
     whitewash  win tonight's match without dropping a leg (a set, at the Worlds)
     180        hit at least one 180 in tonight's match
     co100      check out over 100 (101+) in tonight's match
   A slip is one selection (doubles and trebles are written but OFF until a joint simulation prices them: the picks aren't independent).
   PRICES come from your real form against the field: your last five Circuit averages (from the match log, three or more; or the last
   three when higher; never below your best five of the last fifteen less 3, so throwing matches can't lengthen your price) against the
   average the game will actually throw at you (the Circuit's opponent for that round through the game's own band shift). No form yet:
   the level's field average. Win a leg = logistic on the average gap, fitted to the pacing harness's 501 model at every level; a
   match = the race to N legs (or sets of legs); the event = every round left (a group: 2 wins before 2 losses).
   180s and 100+ checkouts: rates by average from Season 3's recorded darts (tops_darts: 180s 1.3 % of visits at 85, 5 % at 105,
   15 % at 125; 100+ is 5-15 % of checkouts), shrunk toward your own record once you have one. The TAB keeps a cut (12 % on match /
   event / whitewash, 18 % on the specials, +5 % on a multi), so on average betting costs money: it's a choice, not income.
   STAKES scale with the level and the bank: from the level's minimum (Pub $5, Club $10, Opens $25, DPNZ $50, Trans-Tasman $100,
   Tour Card $200, the Palace $500) up to half your bank, but never below the floor: what's left must still pay your next entry and
   travel at this level (the dearest regular event here), so you can't bet yourself broke. One slip per match; one event bet per event.
   Win more than the level's biggest title from the TAB at one level and it LIMITS you to its minimum bet until you move up.
   A slip's TOTAL RETURN (stake back + winnings) can't be more than winning the level's biggest event pays: the stake is capped for long
   prices (no bet is worth more than the title), and the slip says so. pays = total return, profit = pays - stake.
   The slip shows what a win means: "a win here gets you $X closer to the villa" (the next home on the ladder). */
(function (root) {
  'use strict';
  const MIN_STAKE = [5, 10, 25, 50, 100, 200, 500];
  const LEVEL_FIELD = [52, 65, 75, 85, 91, 95, 101];
  const EDGE = { match: 0.12, event: 0.12, whitewash: 0.12, '180': 0.18, co100: 0.18 }, MULTI_EDGE = 0.05;
  // price caps only stop silly numbers on screen; the money is bounded by the stake cap (a win never pays more than the level's title)
  const MAX_MULT = { match: 20, event: 1000, whitewash: 200, '180': 200, co100: 200 }, MAX_MULTI = 1000;
  const LABEL = { match: 'Win tonight', event: 'Win the event', whitewash: 'Win without dropping a leg', '180': 'Hit a 180', co100: 'Check out over 100' };
  const BASE = ['match', 'event', 'whitewash'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const nice = x => { if (x < 20) return Math.floor(x); const m = x < 100 ? 5 : x < 1000 ? 10 : x < 10000 ? 50 : 500; return Math.floor(x / m) * m; };

  /* ---------- the price ---------- */
  // a leg: logistic on the average gap, steeper at lower averages (fewer, lumpier visits): scale 0.235 x the pair's mean average, fitted
  // to the pacing harness's own 501 leg model (55 v 50 first to 2: 65 %; 85 v 80 first to 3: 61 %; 105 v 100 first to 6: 63 %)
  const pLeg = (me, them) => 1 / (1 + Math.exp(-(me - them) / Math.max(8, 0.235 * (me + them) / 2)));
  // race to n: you win n before they win n (who throws first evens out over a match)
  function race(p, n) { const q = 1 - p; let s = 0, c = 1; for (let k = 0; k < n; k++) { if (k > 0) c = c * (n - 1 + k) / k; s += c * Math.pow(q, k); } return Math.pow(p, n) * s; }
  // fmt: { legs: legs to win } or { sets: sets to win, legs: legs a set }
  function pMatch(me, them, fmt) { const pl = pLeg(me, them); if (fmt.sets) return race(race(pl, fmt.legs), fmt.sets); return race(pl, fmt.legs); }
  function pWhitewash(me, them, fmt) { const pl = pLeg(me, them); return fmt.sets ? Math.pow(race(pl, fmt.legs), fmt.sets) : Math.pow(pl, fmt.legs); }
  // your visits in a match (legs you'll play x visits a leg at your average)
  function visits(me, them, fmt) { const pl = pLeg(me, them), n = fmt.sets ? fmt.legs * fmt.sets : fmt.legs; const legs = Math.min(2 * n - 1, n + n * (1 - pl) / Math.max(0.2, pl)); return legs * (501 / Math.max(25, me) + 1.5); }
  const r180 = a => clamp(0.0515 * Math.exp(0.062 * (a - 105)), 0.0004, 0.3);             // per visit, Season 3 darts
  const coShare = a => clamp(0.04 + 0.0012 * (a - 60), 0.02, 0.2);                       // share of your checkouts that are 101+
  // own: { n, t180m, co100m } = your Circuit x01 matches and how many had a 180 / a 101+ checkout; the model's chance is worth 6 matches
  // of evidence, so your own record takes over as it grows (whole matches, so nothing is undercounted)
  const shrink = (p, hits, n) => n > 0 ? (p * 6 + hits) / (6 + n) : p;
  function p180(me, them, fmt, own) { const p = 1 - Math.pow(1 - r180(me), visits(me, them, fmt)); return own ? shrink(p, own.t180m, own.n) : p; }
  function pCo100(me, them, fmt, own) { const s = coShare(me), pl = pLeg(me, them), n = fmt.sets ? fmt.legs * fmt.sets : fmt.legs;
    const won = n * pMatch(me, them, fmt) + (n - 1) * pl * (1 - pMatch(me, them, fmt)); const p = 1 - Math.pow(1 - s, Math.max(0.5, won)); return own ? shrink(p, own.co100m, own.n) : p; }
  // your form: the average of your last five Circuit matches (three or more), or of your last three when that's higher: a player on the
  // rise is priced on where he is now, never on where he was (the lag a sharp punter would bet into)
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  // ... and never priced below what you've shown you can do: the best five of your last fifteen, less 3 (ChatGPT P2: a player who
  // throws a few matches on purpose to lengthen his own price gets no longer price for it)
  function formOf(avgs) { const a = (avgs || []).filter(x => x != null && isFinite(x)); if (a.length < 3) return null; const top = a.slice(-15).sort((x, y) => y - x).slice(0, 5);
    return Math.max(mean(a.slice(-5)), mean(a.slice(-3)), mean(top) - 3); }
  const price = (p, edge, cap) => clamp(Math.floor((1 - edge) / clamp(p, 0.0005, 0.999) * 20) / 20, 1.05, cap);   // rounded down: never in the player's favour

  /* ---------- a quote ----------
     ctx: { level, bank, form: your recent average or null, fmt: tonight's format, opp: tonight's opponent average (as thrown),
            rest: [{ avg, fmt }] the rounds after tonight (for the event; a group: { group: true, avg, fmt }), eventId, round, key,
            reserve: next entry + travel at this level, own: { n, t180m, co100m }, net: your net TAB winnings at this level, home: { name, price, owned } or null,
            open: { match: bool, event: bool } (already bet), group: { w, p } when tonight is a group game } */
  function quote(ctx) {
    const me = ctx.form != null ? ctx.form : LEVEL_FIELD[ctx.level] || 60, them = ctx.opp, f = ctx.fmt;
    const pm = pMatch(me, them, f); let pe = pm;
    if (ctx.group) { const w = ctx.group.w | 0, l = (ctx.group.p | 0) - w, x = pm; pe = w >= 1 && l >= 1 ? x : w >= 1 ? x * (2 - x) : l >= 1 ? x * x : x * x * (3 - 2 * x); }   // a group: 2 wins before 2 losses, from where you stand
    (ctx.rest || []).forEach(r => { pe *= r.group ? (x => x * x * (3 - 2 * x))(pMatch(me, r.avg, r.fmt)) : pMatch(me, r.avg, r.fmt); });   // a group: 2 wins from 3
    const P = { match: pm, event: pe, whitewash: pWhitewash(me, them, f), '180': p180(me, them, f, ctx.own), co100: pCo100(me, them, f, ctx.own) };
    // a market is only offered when the TAB can price it fairly: not when it's near-certain (the shortest price, 1.05, would pay more
    // than it's worth: a Palace player hitting a 180) and not when it's a long shot past the price cap (a capped price would be a con)
    const fair = id => { const pr = (1 - EDGE[id]) / clamp(P[id], 0.0005, 0.999); return pr >= 1.05 && pr <= MAX_MULT[id]; };
    const markets = Object.keys(P).filter(id => !(id === 'event' && !(ctx.rest || []).length) && fair(id)).map(id => ({ id, label: id === 'whitewash' && f.sets ? 'Win without dropping a set' : LABEL[id], p: +P[id].toFixed(4), mult: price(P[id], EDGE[id], MAX_MULT[id]), taken: !!(ctx.open && ctx.open[id === 'event' ? 'event' : 'match']) }));
    // LIMITED, like a real bookie: once your net winnings from the TAB at this level pass the level's biggest title (ctx.cap), the TAB
    // limits you to its minimum bet until you move up a level. Losing back below the line lifts it. Big stakes are there for a
    // decision, not a way to buy the house ladder early (tools/tabsim.js: a hot streak at half-bank stakes could otherwise do it).
    const limited = !!(ctx.cap && (ctx.net || 0) >= ctx.cap);
    const min = MIN_STAKE[ctx.level] || 5, max = Math.max(0, limited ? Math.min(min, nice(ctx.bank - (ctx.reserve || 0))) : nice(Math.min(ctx.bank * 0.5, ctx.bank - (ctx.reserve || 0))));
    const chips = max >= min ? [...new Set([min, nice(ctx.bank * 0.1), nice(ctx.bank * 0.25), max].filter(x => x >= min && x <= max))].sort((a, b) => a - b) : [];
    return { key: ctx.key, eventId: ctx.eventId, round: ctx.round, mi: ctx.mi, level: ctx.level, form: ctx.form, field: !ctx.form, me, opp: them, markets, stake: { min, max, chips, reserve: ctx.reserve || 0, can: max >= min, limited, net: ctx.net || 0 },
      cap: ctx.cap || null, home: ctx.home || null }; }
  // a slip: { picks: [market ids], stake } -> its price, or why not
  // DOUBLES AND TREBLES ARE OFF (ChatGPT P1-1): a win, a 180 and a big checkout aren't independent (a longer match means more visits
  // and more chances at all three), so multiplying the prices doesn't prove the TAB keeps its cut. Singles only until a joint
  // simulation prices them. MULTI = true turns the multi code back on.
  const MULTI = false;
  function slip(q, picks, stake) {
    picks = [...new Set(picks || [])]; if (!picks.length || picks.length > (MULTI ? 3 : 1)) return { ok: false, why: MULTI ? 'Pick one to three' : 'One bet a slip' };
    if (picks.filter(p => BASE.includes(p)).length > 1) return { ok: false, why: 'Match, event and whitewash overlap: pick one of them' };
    const ms = picks.map(id => q.markets.find(m => m.id === id)); if (ms.some(m => !m)) return { ok: false, why: 'Not on tonight' };
    if (ms.some(m => m.taken)) return { ok: false, why: picks.includes('event') ? 'You already have a bet on this event' : 'One slip a match: you’re already on tonight' };
    let mult = ms.reduce((a, m) => a * m.mult, 1); if (ms.length > 1) mult = Math.min(MAX_MULTI, Math.round(mult * (1 - MULTI_EDGE) * 20) / 20);
    // the most this slip can take: half the bank above the floor, and never so much that it would pay more than the level's biggest title
    const maxStake = Math.min(q.stake.max, q.cap ? nice(q.cap / mult) : q.stake.max);
    stake = Math.floor(+stake || 0); if (!q.stake.can || maxStake < q.stake.min) return { ok: false, maxStake, mult, why: q.stake.max <= 0 ? 'Keep your entry and travel: nothing spare to bet' : q.stake.max < q.stake.min ? `The smallest bet here is $${q.stake.min}` : 'That price would pay more than the title: pick a shorter one' };
    if (stake < q.stake.min || stake > maxStake) return { ok: false, maxStake, mult, why: `Stake $${q.stake.min} to $${maxStake.toLocaleString()}` + (maxStake < q.stake.max ? ' on this one (a win can’t pay more than the title)' : '') };
    const pays = Math.round(stake * mult), capped = false;
    const home = q.home && !q.home.owned && q.home.price > 0 ? { name: q.home.name, price: q.home.price, gap: Math.max(0, q.home.price - q.home.bank), closer: Math.min(Math.max(0, q.home.price - q.home.bank), pays - stake) } : null;
    return { ok: true, picks, stake, maxStake, mult, pays, profit: pays - stake, capped, p: +ms.reduce((a, m) => a * m.p, 1).toFixed(4), home,
      line: (ms.length > 1 ? (ms.length === 2 ? 'Double: ' : 'Treble: ') : '') + ms.map(m => m.label).join(' + ') }; }
  /* ---------- settling (the Circuit's own result) ----------
     a bet: { id, key, eventId, round, wk, picks, stake, pays }. m: tonight's match log line (tc/living.js: won, lg, t180, hc), fin: the event's
     finish if it ended. Returns true (pays), false (lost) or null (not decided yet). An event pick is decided when you lose a round (lost) or
     win the final (won). */
  function decide(pick, m, fin) {
    if (pick === 'event') { if (fin === 'W') return true; if (m && !m.won) return false; if (fin) return false; return null; }
    if (!m) return null;
    if (pick === 'match') return !!m.won;
    if (pick === 'whitewash') return !!m.won && (m.sets ? m.sets[1] === 0 : m.lg[1] === 0);
    if (pick === '180') return (m.t180 | 0) >= 1;
    if (pick === 'co100') return (m.hc | 0) >= 101;
    return null; }
  function settle(bet, m, fin) { const r = bet.picks.map(p => decide(p, m, fin)); if (r.some(x => x === false)) return false; if (r.every(x => x === true)) return true; return null; }

  const API = { formOf, MIN_STAKE, LEVEL_FIELD, EDGE, MAX_MULT, LABEL, pLeg, race, pMatch, pWhitewash, p180, pCo100, r180, coShare, price, quote, slip, decide, settle };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_TAB_RULES = API;

  /* ---------- page glue (?s4=1): TOPS_TAB.quote() / place(picks, stake) / open() / last(); settles after every Circuit match ---------- */
  if (!root.TOPS_S4FLAG) { root.TOPS_TAB = { off: true }; return; }
  const C = () => root.TOPS_CIRCUIT, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const persistQ = () => { try { persist(); } catch (e) {} };
  const shifted = (raw, tier) => { try { return root.TOPS_OPP_SHIFT ? root.TOPS_OPP_SHIFT(raw, tier) : raw; } catch (e) { return raw; } };
  // a round's format as the game plays it: the event's S4 format (sets / first to N), else the level's best-of
  const isPairs = (e, wk) => !!(e && e.format && (e.format.pairs === true || (e.format.pairs === 'even' && wk % 2 === 0)));   // the Pub league night is pairs on even weeks
  const fmtOf = (e, bestOf) => e && e.format && e.format.sets ? { sets: e.format.sets, legs: e.format.legs } : e && e.format && e.format.legs ? { legs: e.format.legs } : { legs: Math.ceil((bestOf || 3) / 2) };
  function ctxNow() {
    const k = K(), CI = C(); if (!k || !k.live || !CI) return null; const lv = k.live, e = CI.eventOf(lv.id); if (!e || (e.format && (e.format.kind === 'killer' || e.format.kind === 'cricket')) || isPairs(e, k.week)) return null;   // x01 singles only
    const o = CI.nextOpp(k); if (!o) return null; const tier = o.tier != null ? o.tier : k.level, nR = lv.rounds.length;
    const rest = []; for (let r = lv.round + 1; r < nR; r++) { const raw = CI.oppAvg(e.level, r, nR, e.field || 0); rest.push({ avg: shifted(raw, tier), fmt: fmtOf(e, o.legs), group: lv.rounds[r] === 'G' }); }
    const log = (k.mlog || []).filter(l => l.fmt === 'x01' || l.fmt === 'sets' || l.fmt === 'legs'); const form = formOf(log.filter(l => l.ma != null).map(l => l.ma));
    const own = { n: log.length, t180m: log.filter(l => l.t180 >= 1).length, co100m: log.filter(l => l.hc >= 101).length };
    const L = CI.LEVELS[k.level], reserve = Math.max(0, ...L.events.filter(x => !x.s4 || CI.isS4()).map(x => { try { return CI.costFor ? CI.costFor(k, x) : CI.cost(x); } catch (z) { return 0; } }));
    const cap = Math.max(0, ...L.events.map(x => CI.prizeFor(x, 'W') || 0));
    const mi = (lv.results || []).length, key = lv.id + '|' + k.week + '|' + lv.round + '|' + mi, bets = k.bets || [];   // mi: this match's index in the event (a group plays 3 at one round)
    // the next home on the ladder (tc/home.js): how far off it is in money you can spend (above the tour reserve the home ladder keeps)
    let home = null; try { const H = root.TOPS_HOME && root.TOPS_HOME.view ? root.TOPS_HOME.view(career()) : null; const nx = H && (H.homes || []).find(h => h.state === 'next');
      if (nx) home = { name: nx.n, price: nx.price, owned: false, bank: H.spendable }; } catch (z) {}
    const net = k.tabNet && k.tabNet.lv === k.level ? k.tabNet.v : 0;
    return { level: k.level, net, bank: career().bank, form, fmt: fmtOf(e, o.legs), opp: shifted(o.avg, tier), rest, group: lv.rounds[lv.round] === 'G' ? (lv.g || { w: 0, p: 0 }) : null, eventId: lv.id, round: lv.round, mi, key, reserve, cap, own, home,
      open: { match: bets.some(b => b.key === key && !b.picks.includes('event')), event: bets.some(b => b.eventId === lv.id && b.wk === k.week && b.picks.includes('event')) } }; }
  const matchOn = () => { try { return typeof S !== 'undefined' && !!S && !S.done; } catch (e) { return false; } };
  function quoteNow() { if (matchOn()) return null; const c = ctxNow(); return c ? quote(c) : null; }   /* T1: no price (and so no bet) while a match is on: it would be the pre-match price */
  function place(picks, stake) { if (window.TOPS_TAB_SHUT) return { ok: false, why: 'The TAB is shut for now' }; if (matchOn()) return { ok: false, why: 'Bets close when the match starts' }; const q = quoteNow(); if (!q) return { ok: false, why: 'Enter tonight first, then back yourself' }; const s = slip(q, picks, stake); if (!s.ok) return s;
    const k = K(); career().bank -= s.stake; const b = { id: q.key + '|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), key: q.key, eventId: q.eventId, round: q.round, mi: q.mi, wk: k.week, picks: s.picks, stake: s.stake, pays: s.pays, line: s.line, at: Date.now() };
    k.bets = (k.bets || []).concat(b); persistQ(); try { TOPS_LOG && TOPS_LOG.log('tab_bet', { st: s.stake, pays: s.pays, picks: s.picks.join('+'), lv: q.level }); } catch (e) {} return { ok: true, bet: b, slip: s }; }
  /* T2 (Q&D 09:19): a slip pays at most once, whatever the path (the after-match hook running twice, late() after the hook paid, a reload).
     k.tabPaid: settled slip ids -> stamp, in the career save (it syncs with it); pay() of a settled id only clears the slip. */
  function paidOnce(k, b) { k.tabPaid = k.tabPaid && typeof k.tabPaid === 'object' ? k.tabPaid : {}; if (k.tabPaid[b.id]) return false; k.tabPaid[b.id] = Date.now();
    const ids = Object.keys(k.tabPaid); if (ids.length > 200) ids.sort((a, c) => k.tabPaid[a] - k.tabPaid[c]).slice(0, ids.length - 200).forEach(id => delete k.tabPaid[id]); return true; }
  function pay(b, won, how) { const k = K(); if (!paidOnce(k, b)) { k.bets = (k.bets || []).filter(x => x.id !== b.id); return null; } const amt = won === true ? b.pays : won === 'void' ? b.stake : 0; if (amt) career().bank += amt;
    if (won !== 'void') { if (!k.tabNet || k.tabNet.lv !== k.level) k.tabNet = { lv: k.level, v: 0 }; k.tabNet.v += amt - b.stake; }   // net winnings at this level (for the limit)
    k.bets = (k.bets || []).filter(x => x.id !== b.id); const res = { line: b.line, stake: b.stake, pays: amt, won: won === true, void: won === 'void', wk: b.wk, how };
    k.betlog = (k.betlog || []).concat(res).slice(-30); k.betNew = res; try { TOPS_LOG && TOPS_LOG.log('tab_settle', { won: won === true ? 1 : won === 'void' ? -1 : 0, pay: amt, how }); } catch (e) {} return res; }
  // after a Circuit match: the match log line (tc/living.js) decides tonight's slips; the event's finish decides event picks
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    const k0 = K(), s0 = (typeof S !== 'undefined') ? S : null, key = k0 && k0.live ? k0.live.id + '|' + k0.week + '|' + k0.live.round + '|' + (k0.live.results || []).length : null, ev = k0 && k0.live ? k0.live.id : null, wk = k0 ? k0.week : null;
    const r = _cam.apply(this, arguments);
    try { const k = K(); if (k && key && (k.bets || []).length) { const m = (k.mlog || []).slice(-1)[0]; const mine = m && m.ev === ev && m.wk === wk ? m : null; const fin = s0 && s0.s3res && s0.s3res.done ? s0.s3res.fin : null;
        (k.bets || []).slice().forEach(b => { if (b.key !== key && !(b.eventId === ev && b.wk === wk && b.picks.includes('event'))) return; const won = settle(b, b.key === key ? mine : (mine && !mine.won ? mine : null), fin);
          if (won === true || won === false) pay(b, won, 'match'); else if (b.key === key && !mine) pay(b, 'void', 'no record'); });
        persistQ(); } } catch (e) { console.warn('tab settle', e); }
    return r; }; }
  // a slip whose match was decided without a record here (played with the flag off, a forfeit): the stake comes back once the week has moved on
  /* a slip whose match was played without the TAB here (the flag switched off for a match, a crash before the hook): it settles from
     the Circuit's own record, never as a refund, so switching the flag off is no way out of a bad bet (ChatGPT P1-2). Win tonight: the
     round's result. Whitewash, 180, 100+: there's no record of them, and a special is only paid on proof, so they're lost. The event:
     the event's finish, or a lost round. A refund happens only if the Circuit has no record at all (the event was never played). */
  /* T1 (Q&D 09:19): the in-play lock. A slip on tonight's match locks when the match begins (bet.inplay = its start stamp) and counts as
     walked on once a dart has been thrown (bet.thrown), both saved with the career (they sync with it, so a second device that adopts the
     cloud copy sees the lock). On any later load, an in-play slip whose round has no result and no match is running settles LOST
     ('abandoned: bets stand'); a replay of the round never settles it. T3: a match that never got a dart (a failed or cancelled load) is
     not walked on: the lock comes off and the slip is open again, stake intact. */
  /* a second device: the save carries which device locked the slip (bet.dev). Another device that loads the cloud copy while that match may
     still be on leaves the slip locked ('in play on another device') instead of settling it; after 3 hours it's abandoned there too. */
  const DEV = (() => { try { let d = localStorage.getItem('tops_tab_dev'); if (!d) { const a = new Uint32Array(2); crypto.getRandomValues(a); d = a[0].toString(36) + a[1].toString(36); localStorage.setItem('tops_tab_dev', d); } return d; } catch (e) { return 'x'; } })();
  const ELSEWHERE_MS = 3 * 3600e3;
  function lockFor(on) { const k = K(); if (!k || !k.live) return; const key = k.live.id + '|' + k.week + '|' + k.live.round + '|' + (k.live.results || []).length; let ch = false;
    (k.bets || []).forEach(b => { if (b.key !== key && !(b.eventId === k.live.id && b.wk === k.week && b.picks.includes('event'))) return;
      if (on === 'start' && !b.inplay) { b.inplay = Date.now(); b.thrown = false; b.dev = DEV; ch = true; } else if (on === 'dart' && b.inplay && !b.thrown) { b.thrown = true; ch = true; } });
    if (ch) persistQ(); return ch; }
  function abandoned() { const k = K(); if (!k || matchOn()) return; let ch = false;
    (k.bets || []).slice().forEach(b => { if (!b.inplay) return; const lv = k.live && k.live.id === b.eventId && k.week === b.wk ? k.live : null, res = lv ? (lv.results || [])[b.mi != null ? b.mi : b.round] : null;
      if (res || !lv && (k.history || []).some(x => x.id === b.eventId && x.week === b.wk)) return;   // the record decides it (late())
      if (b.dev && b.dev !== DEV && Date.now() - b.inplay < ELSEWHERE_MS) return;   // locked by another device, that match may still be on
      if (b.thrown) { if (b.picks.includes('event')) { delete b.inplay; delete b.thrown; ch = true; return; } pay(b, false, 'abandoned'); ch = true; } else { delete b.inplay; delete b.thrown; ch = true; } });
    if (ch) persistQ(); }
  // the lock follows the match, not a call: a light check (only while you hold a slip) locks it once a Circuit match is on, then marks the
  // first dart. Nothing runs on the throw: two property reads every 0.7 s, and a save only when the state changes (twice per match at most)
  setInterval(() => { try { const k = K(); if (!k || !(k.bets || []).length || !matchOn() || !S.s3 || S.practice || S.online) return;
      lockFor('start'); const n = (S.p || []).reduce((a, p) => a + (p.darts || 0), 0); if (n > 0) lockFor('dart'); } catch (e) {} }, 700);
  setTimeout(() => { try { abandoned(); } catch (e) {} }, 1500);   // a load (reload, a second device's copy): an abandoned in-play slip
  function late() { abandoned(); const k = K(); if (!k) return; (k.bets || []).slice().forEach(b => {
      const h = (k.history || []).slice().reverse().find(x => x.id === b.eventId && x.week === b.wk), live = k.live && k.live.id === b.eventId && k.week === b.wk ? k.live : null;
      const res = live ? (live.results || [])[b.mi != null ? b.mi : b.round] : null;
      if (b.picks[0] === 'event') { if (h) pay(b, h.fin === 'W', 'record'); else if (live && (live.results || []).some(r => r && !r.won && r.r !== 'G')) pay(b, false, 'record'); else if (!live && k.week > b.wk) pay(b, 'void', 'never played'); return; }
      if (res) { pay(b, b.picks[0] === 'match' ? !!res.won : false, 'record'); return; }
      if (h) { const lost = h.fin !== 'W' && FIN_ORDER.indexOf(h.fin) >= FIN_ORDER.indexOf(roundFin(b)); pay(b, b.picks[0] === 'match' ? !lost : false, 'record'); return; }
      if (!live && k.week > b.wk) pay(b, 'void', 'never played'); }); persistQ(); }
  // the finish a player reaches by losing in round r of an event (the Circuit's rounds: G, L16 ... F); used when only the event's finish is left
  const FIN_ORDER = ['W', 'F', 'SF', 'QF', 'L16', 'L32', 'L64', 'L128', 'G'];
  function roundFin(b) { try { const e = C().eventOf(b.eventId), rf = C().roundsFor, rs = e.kind === 'groupko' ? ['G'].concat(rf(e.size / 2)) : rf(e.size); return rs[b.round] || 'G'; } catch (z) { return 'G'; } }
  root.TOPS_TAB = { quote: () => { late(); return quoteNow(); }, place, slip: (picks, stake) => { const q = quoteNow(); return q ? slip(q, picks, stake) : { ok: false, why: 'Enter tonight first' }; },
    open: () => { try { abandoned(); } catch (e) {} return ((K() || {}).bets || []).slice(); }, last: () => { const k = K(); const n = k && k.betNew; if (k) k.betNew = null; return n || null; }, history: () => ((K() || {}).betlog || []).slice(), _late: late, _abandoned: abandoned, _lock: lockFor, rules: API };
})(typeof window !== 'undefined' ? window : this);
