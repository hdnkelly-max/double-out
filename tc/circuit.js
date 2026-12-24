/* TOPS Season 3 · The Circuit (career rework) · data + engine
   Brief: claude/director/08-circuit-economy.md. Owner: Director (prototype), Career (wiring).
   Pure functions over a plain state object, so it runs in the game, in the prototype page and in node tests.
   Rules (Hayden): fields are static by level and event, never read from the player's average. The throw is untouched.
   Ranking points come from your finish in each event only. Every dollar has a job: entry and travel are the main cost.
   Career 19 Nov (Hayden 07:33/07:45): Season 3 is a full reset (everyone starts at the Pub, banks reset), so the Legacy
   split from the prototype is removed. */
(function (root) {
  'use strict';

  // Finish ladder, best first. 'G' is a group-stage exit (Opens only).
  const FIN = ['W', 'F', 'SF', 'QF', 'L16', 'L32', 'L64', 'L128', 'G'];
  const FIN_NAME = { W: 'Winner', F: 'Runner-up', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Group stage' };
  // a knockout of N players: finishing round names from the first round to the final
  const roundsFor = n => { const r = []; let k = n; if (n > 2 && (n & (n - 1))) { r.push('L' + n); k = 1 << (31 - Math.clz32(n)); }   /* S5 BUG: the 48-man European Tour went 48, 24, 12, 6, 3 and never reached a final, so winning five matches locked the career for good. Now a preliminary round, then 32 down to the final */
    while (k >= 2) { r.push(k === 2 ? 'F' : k === 4 ? 'SF' : k === 8 ? 'QF' : 'L' + k); k /= 2; } return r; };

  // money and points ladders by finish, as share of the purse / of the event's points
  const PURSE_SPLIT = { W: .28, F: .14, SF: .07, QF: .035, L16: .016, L32: .008, L64: .004, L128: .002, G: 0 };
  const PTS_SPLIT = { W: 1, F: .6, SF: .36, QF: .2, L16: .1, L32: .05, L64: .02, L128: .01, G: .02 };
  // only your best N results at a level count, so playing more events is not the same as playing well (ChatGPT review)
  const BEST_N = { pub: 6, club: 6, opens: 5, dpnz: 6 }; // Pub best 6 (Producer 22:21): six quarter-final exits make 60, under the 75 need, so a never-winner stays at the Pub

  // ---------------------------------------------------------------------------------------------
  // The seven levels. avg = the static field average (today's TIERS). legs = best-of. need = threshold to move up.
  // Each event: id, n (name), where, kind ('ko' | 'groupko' | 'league'), size (draw), entry, travel, purse, pts, every (weeks)
  /* S5: turning up on a real tour pays about what it cost you to get there. Before, a first-round exit in Christchurch cost $415 and a player in a bad patch lived on recovery entries */
  const CLUBPAY = { QF: .05, L16: .024, L32: .012 }, OPENPAY = { G: .024, L16: .042, QF: .062, SF: .085 };
  const SHOWUP = { L64: .008, L32: .016, L16: .024 };
  const LEVELS = [
    { id: 'pub', n: 'Pub', s: 'Thursday nights at the Kauri Arms', avg: 52, legs: 3, need: 75, minEv: 1, /* pace package (Hayden 15:10): 150 -> 75 */
      up: 'Reach 75 Kauri points, or win the Kauri Cup',
      events: [
        { id: 'pub_night', n: 'Kauri Arms league night', where: 'The Kauri Arms', kind: 'ko', size: 8, entry: 5, travel: 0, purse: 120, pts: 50, every: 1, field: -2, format: { kind: 'x01', legs: 2, pairs: 'even' } }, /* S4: a pub league: pairs nights on even weeks (singles on odd weeks, so the first night stays singles) */
        /* S4 (?s4=1, Producer 29 Nov): Pub nights in other formats. Money, XP and a trophy; no ranking points and they don't count toward moving up (noRank) */
        { id: 'pub_killer', off: true, n: 'Killer night at the Kauri Arms', where: 'The Kauri Arms', kind: 'ko', size: 2, entry: 5, travel: 0, purse: 100, pts: 0, every: 4, at: 1, field: -2, s4: true, noRank: true, format: { kind: 'killer', lives: 3, players: 5 } },
        { id: 'pub_cricket', off: true, n: 'Cricket night at the Kauri Arms', where: 'The Kauri Arms', kind: 'ko', size: 8, entry: 5, travel: 0, purse: 150, pts: 0, every: 4, at: 3, field: -2, s4: true, noRank: true, format: { kind: 'cricket', legs: 2 } },
        { id: 'kauri_cup', n: 'The Kauri Cup', where: 'The Kauri Arms', kind: 'ko', size: 16, entry: 10, travel: 0, purse: 600, pts: 150, every: 4, at: 3, jump: true, field: 2 }
      ] },
    { id: 'club', n: 'Club', s: 'RSA club nights, interclub and the association Open', avg: 65, legs: 3, need: 150, minEv: 2,
      up: 'Reach 150 association points (your best 6 nights count) to be named in the rep squad',
      events: [
        { id: 'club_night', n: 'RSA club night', where: 'Henderson RSA', kind: 'ko', size: 8, entry: 20, travel: 10, purse: 700, split: CLUBPAY, pts: 80, every: 1, field: -3 },
        { id: 'interclub', n: 'Interclub · Auckland association', where: 'Rotating clubs', kind: 'ko', size: 16, entry: 15, travel: 20, purse: 1200, split: CLUBPAY, pts: 120, every: 2, field: 0 },
        { id: 'assoc_open', n: 'Waitākere Open', where: 'Henderson RSA', kind: 'ko', size: 32, entry: 30, travel: 10, purse: 3000, split: CLUBPAY, pts: 260, every: 4, jump: true, field: 3 }
      ] },
    { id: 'opens', n: 'Regional Opens', s: 'NZDC-ranked weekend Opens around the North Island', avg: 75, legs: 5, need: 100, minEv: 2, /* pace package: 260 -> 150; S5: 100, because the Pro Tour is a rung you play now */
      up: 'Reach 100 NZ Opens points (your best 5 Opens count) for a DPNZ Tour place, or win the Auckland Open',
      events: [
        { id: 'northland', n: 'Northland Open', where: 'Whangārei', kind: 'groupko', size: 32, entry: 30, travel: 90, purse: 2600, split: OPENPAY, pts: 260, every: 3, field: -3, at: 0, one: true },
        { id: 'waikato', n: 'Waikato Open', where: 'Hamilton', kind: 'groupko', size: 32, entry: 30, travel: 70, purse: 3200, split: OPENPAY, pts: 340, every: 3, field: 0, at: 1, one: true },
        { id: 'bop', n: 'Bay of Plenty Open', where: 'Tauranga', kind: 'groupko', size: 32, entry: 30, travel: 110, purse: 2600, split: OPENPAY, pts: 260, every: 3, field: -3, at: 2, one: true },
        { id: 'manawatu', n: 'Manawatū Open', where: 'Palmerston North', kind: 'groupko', size: 32, entry: 40, travel: 180, purse: 4000, split: OPENPAY, pts: 420, every: 3, field: 3, at: 0, one: true },
        { id: 'hb', n: 'Hawke’s Bay Open', where: 'Napier', kind: 'groupko', size: 32, entry: 30, travel: 160, purse: 3600, split: OPENPAY, pts: 360, every: 3, field: 1, at: 1, one: true },
        { id: 'akl_open', n: 'Auckland Open', where: 'Auckland', kind: 'groupko', size: 64, entry: 40, travel: 40, purse: 6000, split: OPENPAY, pts: 420, every: 6, jump: true, field: 4, at: 2, one: true }
      ] },
    { id: 'dpnz', n: 'DPNZ Tour', s: 'Six weekends, two events each. The top 10 on the Order of Merit go to the Trans-Tasman', avg: 85, legs: 5, need: 400, minEv: 2, oom: true,
      up: 'Reach 400 DPNZ points (best 6, at least 2 events this season) with a semi-final or better, or finish in the top 10 on the Order of Merit, for the Trans-Tasman. One win there is a Tour Card. Or try Q-School once a year',
      events: [
        { id: 'dpnz_wlg', n: 'DPNZ Tour · Wellington', where: 'Wellington', kind: 'ko', size: 32, entry: 60, travel: 380, purse: 16000, split: SHOWUP, pts: 400, every: 3, field: 1, at: 0, one: true },
        { id: 'dpnz_ham', n: 'DPNZ Tour · Hamilton', where: 'Hamilton', kind: 'ko', size: 32, entry: 60, travel: 150, purse: 12000, split: SHOWUP, pts: 400, every: 3, at: 1, one: true },
        { id: 'dpnz_akl', n: 'DPNZ Tour · Auckland', where: 'Auckland', kind: 'ko', size: 32, entry: 60, travel: 120, purse: 18000, split: SHOWUP, pts: 400, every: 3, field: 3, at: 2, one: true },
        { id: 'dpnz_rot', n: 'DPNZ Tour · Rotorua', where: 'Rotorua', kind: 'ko', size: 32, entry: 60, travel: 220, purse: 12000, split: SHOWUP, pts: 400, every: 3, at: 0, one: true, field: -1 },
        { id: 'dpnz_chc', n: 'DPNZ Tour · Christchurch', where: 'Christchurch', kind: 'ko', size: 32, entry: 60, travel: 420, purse: 14000, split: SHOWUP, pts: 400, every: 3, at: 1, one: true, field: -3 },
        { id: 'dpnz_dun', n: 'DPNZ Tour · Dunedin', where: 'Dunedin', kind: 'ko', size: 32, entry: 60, travel: 450, purse: 14000, split: SHOWUP, pts: 400, every: 3, at: 2, one: true, field: -4 }
      ] },
    { id: 'tt', n: 'Trans-Tasman', s: 'One Brisbane weekend: top 8 NZ v top 8 AUS', avg: 88, legs: 7, need: 0, minEv: 1,
      up: 'Win a match in Brisbane for a Tour Card. Win the whole thing and go straight to the Palace. Lose the first one and there is a paid shot at Q-School',
      events: [
        { id: 'tt_bne', n: 'Trans-Tasman Championship', where: 'Brisbane', kind: 'ko', size: 16, entry: 150, travel: 700, purse: 40000, split: { L16: .022 }, pts: 0, every: 1, field: -3 }
      ] },
    { id: 'card', n: 'Tour Card', s: 'The Pro Tour floor, from a cold flat in Wigan: 64 players, 32 boards, no crowd', avg: 95, legs: 7, need: 0, minEv: 3, oom: true,
      up: 'Play three events and win $5,000 on the Pro Tour: that is top 32 money, and the top 32 go to the Palace. Or win one outright',
      events: [
        { id: 'qschool', n: 'Q-School', where: 'Leicester', kind: 'ko', size: 128, entry: 1100, travel: 2600, purse: 0, pts: 0, every: 52, card: true, field: -6, s4at: 26 }, /* S4: mid-year (week 26 of each year), Producer 29 Nov */ /* S4 (c): a Q-School field sits below the Tour Card pros' (first round ~83, final ~95) */ // CAR-CARD: once a year, not once a career (no card + Q-School used was a dead end)
        { id: 'pc_wigan', n: 'Players Championship · Wigan', where: 'Wigan', kind: 'ko', size: 64, entry: 120, travel: 450, purse: 80000, split: SHOWUP, pts: 0, every: 2, needCard: true, jump: true, field: -4, at: 0, one: true },
        { id: 'pc_mk', n: 'Players Championship · Milton Keynes', where: 'Milton Keynes', kind: 'ko', size: 64, entry: 120, travel: 450, purse: 80000, split: SHOWUP, pts: 0, every: 2, needCard: true, jump: true, field: -4, at: 1, one: true },
        { id: 'pc_hild', n: 'Players Championship · Hildesheim', where: 'Hildesheim', kind: 'ko', size: 64, entry: 120, travel: 900, purse: 80000, split: SHOWUP, pts: 0, every: 4, needCard: true, jump: true, field: -5 }
      ] },
    { id: 'palace', n: 'The Palace', s: 'The World Championship. The seeds come in at the last 32: five matches, lose once and it’s over', avg: 101, legs: 9, need: 0, minEv: 1,
      up: 'Win it and you are World Champion, with a year to defend it. Reach the last 16 and you keep your place. Go out before that and it is back to the Pro Tour floor',
      events: [
        { id: 'worlds', n: 'World Championship', where: 'The Palace · London', kind: 'ko', size: 128, entry: 0, travel: 3000, purse: 900000, pts: 0, every: 52, field: -5, seeds: ['L32', 'L16'], format: { kind: 'x01', sets: 3, legs: 3 } },   /* S4: first to 3 sets, each first to 3 legs */
        /* S4 (?s4=1), Producer 29 Nov: the Palace is a season of its own and the Worlds is the finale (Q&D pacesim 4.35: a strong player reached the
           Palace ~week 17 and waited ~35 weeks). Week numbers are weeks of the year (the Worlds closes it at 52). Fields fixed by event and round. */
        { id: 'pl_night', n: 'Premier League night', where: 'On tour · UK and Europe', kind: 'ko', size: 8, entry: 0, travel: 400, purse: 60000, split: { QF: .006 }, pts: 0, every: 2, span: [6, 21], field: 1, s4: true, format: { kind: 'x01', legs: 6 } },
        /* S4: the Premier League play-offs (one night, week 22): the league table's top four after the last league night (tc/s4league.js
           sets c.pl.top4 for you). Semis and a final, first to 10. Not on the calendar for anyone outside the top four. */
        { id: 'pl_playoffs', n: 'Premier League play-offs', where: 'The O2 · London', kind: 'ko', size: 4, entry: 0, travel: 400, purse: 150000, pts: 0, every: 52, s4at: 22, field: 2, s4: true, needPl: true, format: { kind: 'x01', legs: 10 } },
        { id: 'wc_pairs', n: 'World Cup of Darts · NZ pairs', where: 'Frankfurt', kind: 'ko', size: 32, entry: 0, travel: 1200, purse: 120000, pts: 0, every: 52, s4at: 23, field: -6, s4: true, format: { kind: 'x01', legs: 4, pairs: true } },
        { id: 'pt_floor', n: 'Pro Tour floor event · Wigan', where: 'Wigan', kind: 'ko', size: 128, entry: 120, travel: 700, purse: 60000, pts: 0, every: 8, at: 2, field: -8, tier: 5, s4: true },   /* tier 5: played in the Pro Tour band (the Tour Card level's), the bridge into the Palace season */
        { id: 'pt_euro', n: 'European Tour · Hildesheim', where: 'Hildesheim', kind: 'ko', size: 48, seeds: ['L32', 'L32'], entry: 150, travel: 900, purse: 80000, pts: 0, every: 10, at: 4, field: -5, tier: 5, s4: true },
        { id: 'grand_slam', n: 'Grand Slam of Darts', where: 'Wolverhampton', kind: 'groupko', size: 32, entry: 0, travel: 1000, purse: 200000, pts: 0, every: 52, s4at: 45, field: 0, s4: true, format: { kind: 'x01', legs: 5 } },
        /* S5: two more nights that fill the gap between the World Cup and the Grand Slam. The Invitational is only for people who have won the Worlds (needChamp) */
        { id: 'matchplay', n: 'World Matchplay', where: 'Winter Gardens · Blackpool', kind: 'ko', size: 32, entry: 0, travel: 900, purse: 180000, pts: 0, every: 52, s4at: 30, field: 0, s4: true, format: { kind: 'x01', legs: 6 } },
        { id: 'champ_inv', n: 'Champions Invitational', where: 'Circus Tavern · Purfleet', kind: 'ko', size: 8, entry: 0, travel: 0, purse: 160000, pts: 0, every: 52, s4at: 36, field: 4, s4: true, needChamp: true, format: { kind: 'x01', legs: 7 } }
      ] }
  ];
  // events marked off (S4 Killer / Cricket nights, Hayden 30 Nov) leave every level's list, so no cost, budget, reserve or calendar reads them;
  // eventOf still finds them for an old save that booked one
  const INERT = {}; LEVELS.forEach((L, i) => { L.events = L.events.filter(e => { if (!e.off) return true; INERT[e.id] = Object.assign({ level: i }, e); return false; }); });
  // Pro Tour and Trans-Tasman pay prize money into the Order of Merit (two-year, real PDC style), not points
  const OOM_BY_MONEY = { card: true, tt: true };

  // ---------------------------------------------------------------------------------------------
  // field strength by round: early rounds sit below the level average, the final above it (static, by round only)
  function oppAvg(level, round, rounds, field) {
    const L = LEVELS[level], k = rounds <= 1 ? 1 : round / (rounds - 1); // 0..1
    return Math.round(L.avg + (field || 0) - 6 + 12 * k);
  }
  /* S5 THE CHAMPION. c.champ = { n titles, run consecutive defences incl. the first, wk week of the last win, ed its edition, first the week of the first } is written once, in finish(), when
     the Worlds is won. An older save that won before this field existed is read from its own history, so nobody loses a title. */
  const champs = c => c && c.champ && c.champ.n | 0 ? c.champ.n | 0 : ((c && c.history) || []).filter(h => h.id === 'worlds' && h.fin === 'W').length;
  function champOf(c) { const n = champs(c); if (!n) return null; if (c.champ && c.champ.n) return c.champ;
    const w = c.history.filter(h => h.id === 'worlds' && h.fin === 'W').map(h => h.ed != null ? h.ed : Math.floor(h.week / 52)).sort((a, b) => a - b); let run = 1; for (let i = w.length - 1; i > 0 && w[i] === w[i - 1] + 1; i--) run++;
    return { n, run, ed: w[w.length - 1], wk: w[w.length - 1] * 52, first: w[0] * 52 }; }
  // the title is yours until the next Worlds is played
  const reigning = c => { const h = champOf(c); if (!h) return false; const last = (c.history || []).filter(x => x.id === 'worlds').slice(-1)[0]; return !!last && last.fin === 'W'; };
  /* CHAMPION'S YEAR: everybody raises their game for the champion. +4 on the field centre of the Palace's events, one more for each defence, capped at +7. Set by the titles you hold,
     never by how you throw (Hayden: opponents come from the tier; this is the tier above the Palace). The game's band shift halves it, so it plays as about +2 to +3.5. */
  const champField = (c, e) => S4 && e && e.level === 6 && reigning(c) ? Math.min(7, 3 + (champOf(c).run | 0)) : 0;
  const eventOf = id => { for (let i = 0; i < LEVELS.length; i++) { const e = LEVELS[i].events.find(x => x.id === id); if (e) return Object.assign({ level: i }, e); } return INERT[id] ? Object.assign({}, INERT[id]) : null; };
  const cost = e => e.entry + e.travel;
  const shareTotal = size => { let t = 0; ['W', 'F', 'SF', 'QF', 'L16', 'L32', 'L64', 'L128'].forEach((f, i) => { const cnt = i === 0 ? 1 : Math.pow(2, i - 1); if (Math.pow(2, i) <= size) t += PURSE_SPLIT[f] * cnt; }); return t; };
  const prizeFor = (e, fin) => { const sz = e.kind === 'groupko' ? e.size / 2 : e.size; return Math.round(e.purse * (((e.split && e.split[fin] != null) ? e.split[fin] : PURSE_SPLIT[fin]) || 0) / Math.max(1, shareTotal(sz)) / 5) * 5; };
  const pointsFor = (e, fin) => Math.round(e.pts * (PTS_SPLIT[fin] || 0));

  // ---------------------------------------------------------------------------------------------
  // career state: { level, week, bank, pts:{levelId:n}, oom:{}, card:false, history:[], booked:null, live:null }
  function newCareer(o) {
    return Object.assign({ level: 0, week: 1, bank: 60, pts: {}, oom: {}, card: false, history: [], booked: null, live: null, seen: {} }, o || {});
  }
  /* S4 switch: ?s4=1 in the page (window.TOPS_S4FLAG, set by v09), TOPS_S4=1 in node (tools/pacesim.js), or setS4(). Off = Season 3 exactly:
     every event marked s4 is hidden and s4at offsets are ignored. */
  let S4 = true; try { if (typeof window !== 'undefined' && window.document) S4 = !!window.TOPS_S4FLAG; else if (typeof process !== 'undefined' && process.env && process.env.TOPS_S4 === '0') S4 = false; } catch (e) {}   /* S5: these ARE the rules now; off only in the Season 3 archive (?s4=0) */
  const setS4 = v => { S4 = !!v; return S4; };
  /* SPONSOR RETAINERS (doc 153, Hayden 10 Dec): a signed sponsor pays a weekly retainer for each career week you PLAY. ON since Season 5 (?spret=0 turns it off).
     Paid inside finish() as the week advances: no collect button, no wall-clock accrual. Rest weeks and skip-to pay nothing (RET_IDLE_PAYS). The payer is the
     sponsor signed when the event was booked (c.live.ret), so signing after booking never pays retroactively. Rate = the level of the event just played. */
  const RET_WEEK = [0, 10, 40, 100, 250, 500, 500]; // Pub, Club, Opens, DPNZ, Trans-Tasman, Tour Card, Palace (NZD per played week)
  const RET_IDLE_PAYS = false; const RET_NEEDS_WIN = true; /* paid only for an event where you won at least one match (ChatGPT, doc 153): losing round 1 on purpose pays no retainer */
  /* skill cap (Quality caveat, 10 Dec): the retainer may not out-earn the prize you won in that event by more than a small floor, so skill still pays most.
     amount = min(rate, max(floor, mult x prize)); floor = FLOOR_PCT of the rate. mult 0 = no cap. Env TOPS_RETCAP='mult,floorPct' only for the dry run. */
  let RET_CAP = { mult: 1, floorPct: 0 }; try { if (typeof process !== 'undefined' && process.env && process.env.TOPS_RETCAP != null) { const a = String(process.env.TOPS_RETCAP).split(','); RET_CAP = { mult: +a[0] || 0, floorPct: +a[1] || 0 }; } } catch (e) {}
  const retAmount = (level, prize) => { const rate = RET_WEEK[level] || 0; if (!rate || !(RET_CAP.mult > 0)) return rate; return Math.min(rate, Math.max(Math.round(rate * RET_CAP.floorPct), Math.round(RET_CAP.mult * (prize | 0)))); };
  const setRetCap = (mult, floorPct) => { RET_CAP = { mult: +mult || 0, floorPct: +floorPct || 0 }; };
  let RET = false; try { RET = !!(typeof process !== 'undefined' && process.env && process.env.TOPS_SPRET === '1'); if (typeof window !== 'undefined' && typeof location !== 'undefined') { const q = new URLSearchParams(location.search).get('spret'); if (q === '1' || q === '0') localStorage.setItem('tops_spret', q); RET = localStorage.getItem('tops_spret') !== '0'; } } catch (e) {}
  const setRet = v => { RET = !!v; return RET; };
  const retOn = () => RET && S4;
  function retainer(c) { const lv = c && c.level | 0, id = c && c.ret && c.ret.id || null; return { on: retOn(), id, level: lv, perWeek: retOn() && id ? RET_WEEK[lv] || 0 : 0, paidTotal: c && c.retTotal | 0, lastWeek: c && c.retWk | 0, lastAmount: c && c.retLast | 0 }; }
  // the Q-School finish that wins a Tour Card: a semi-final; S4 the last 16 of 128 (12.5%; the real Q-School is ~8-10% of entrants)
  const CARD_FINS = ['W', 'F', 'SF'], CARD_FINS_S4 = ['W', 'F', 'SF', 'QF', 'L16', 'L32'];   // S5: 32 cards from 128, two wins
  const cardWon = fin => (S4 ? CARD_FINS_S4 : CARD_FINS).includes(fin);
  const cardBar = () => S4 ? { round: 'L32', short: 'last 32', phrase: 'a last-32 finish' } : { round: 'SF', short: 'semi-final', phrase: 'a semi-final' };
  const atOf = e => S4 && e.s4at != null ? e.s4at : (e.at || 0);   // the week of the year a yearly event is on (the Worlds 0 = weeks 52, 104 ...)
  /* Hayden 30 Nov (Producer 10:12): no Killer and no Cricket in Season 4, 501 only (pairs and sets of 501 are fine). The two pub nights
     carry off: true and are never on the calendar; their format code stays in the game, inert. */
  const live4 = e => !e.off && (!e.s4 || S4);
  // is this event on this week? yearly events on their week once per edition; a span event (Premier League nights) every N weeks inside its
  // weeks of the year; everything else: every N weeks, open that week and the next
  const onWeek = (c, e, w) => { w = w == null ? c.week : w; if (!live4(e)) return false;
    if (e.every >= 52) return w % e.every === atOf(e) % e.every && !playedEdition(Object.assign({}, c, { week: w }), e);
    if (e.span && S4) { const y = w % 52; if (y < e.span[0] || y > e.span[1]) return false; const k = (y - e.span[0]) % e.every; return k === 0 || k === 1; }
    const wk = S4 && e.at ? w - e.at : w;   // S4: a weekly-cycle event can sit off week 0 of its cycle
    if (wk < 0) return false; if (S4 && e.one) return wk % e.every === 0;   // S5: a one-week event (the Opens, the DPNZ weekends, the Pro Tour): the tour moves town every week
    return wk % e.every === 0 || e.every === 1 || (e.every > 1 && wk % e.every === 1); };
  /* S5: an event that is open for two weeks is still one event. Before, finishing it in its first week put the same Cup, Interclub or Premier League night on sale again a week later. */
  const windowStart = (e, w) => { if (e.every >= 52 || e.every === 1) return w; if (e.span && S4) { const y = w % 52; return w - Math.max(0, (y - e.span[0]) % e.every); } const wk = S4 && e.at ? w - e.at : w; return w - (wk % e.every); };
  const playedWindow = (c, e, w) => { if (!S4 || !e || e.every === 1 || e.every >= 52) return false; w = w == null ? c.week : w; const a = windowStart(e, w), H = c.history || []; for (let i = H.length - 1; i >= 0 && H[i].week >= a; i--) if (H[i].id === e.id) return true; return false; };
  // what's on this week at your level (and the next level's events you've been invited to)
  function calendar(c) {
    const L = LEVELS[c.level];
    // events every 2-6 weeks are open for two weeks (the week and the one after); a yearly event (every 52: the Worlds, Q-School) runs on
    // ONE week a year; finishing any event moves the week on, so it can't be entered twice (Q&D P1: on weeks 52 and 53 a World Champion could book and win the Worlds again straight away)
    return L.events.filter(e => onWeek(c, e) && !playedWindow(c, e)
      && !(e.once && c.history.some(h => h.id === e.id)) && !(e.needCard && !c.card) && !(e.card && c.card) && !(e.needChamp && !champs(c)) && !(e.needPl && !(c.pl && c.pl.top4 && c.pl.season === Math.floor((c.week - 1) / 52))))
      .map(e => Object.assign({ level: c.level, cost: costFor(c, e), canAfford: c.bank >= costFor(c, e) }, e, fundedTrip(c, e) ? { funded: true } : {}))
      .concat(qsInvite(c));
  }
  /* S4 Slice 1 (c) (Producer 29 Nov): the Tour Card route was unreachable (no code path promoted to it, and the Q-School place a
     Trans-Tasman semi or a lost Worlds earns could never be taken). Q-School now shows on the DPNZ Tour and at the Trans-Tasman in its
     week, once a year, to anyone without a card. A place you've earned (qsOffer) is paid for you; otherwise it costs entry + travel.
     A semi-final or better wins the card and takes you to the Tour Card level (the Pro Tour from a UK base); anything less leaves you
     where you were, DPNZ points and season untouched. */
  /* S5 WHAT TO PLAY THIS WEEK (one rule for Play, the hub and the Circuit screen). Before, Play took the first name on the list and the hub took the cheapest, so a whole career was the same
     two towns: 21 of 21 Opens matches in Northland, 67 of 74 DPNZ matches in Wellington and Auckland. Order: a place already paid for, then a once-a-year night, then a jump event once you have
     half the points, then the one you have been to least lately; the cheaper of two equals. Never one you can't pay for, never one that leaves you unable to enter anything next time if a cheaper one is on. */
  const BIGNIGHT = ['worlds', 'champ_inv', 'pl_playoffs', 'grand_slam', 'matchplay', 'wc_pairs', 'pl_night'];
  function recommend(c, cal) {
    cal = (cal || calendar(c)).filter(e => e.canAfford !== false); const paid = cal.find(e => e.invite && e.funded); if (paid) return paid.id;
    cal = cal.filter(e => !e.invite); if (!cal.length) return null;
    const L = LEVELS[c.level], last = {}; (c.history || []).slice(-12).forEach((h, i) => { last[h.id] = i + 1; });
    const cheap = Math.min.apply(null, L.events.filter(e => live4(e) && !e.needChamp && !e.needPl && e.every < 52).map(cost)), pts = c.pts && c.pts[L.id] || 0, half = L.need > 0 && pts >= L.need / 2;
    const sc = e => { const k = e.cost != null ? e.cost : costFor(c, e), big = BIGNIGHT.indexOf(e.id); return (big >= 0 ? 1000 - big * 10 : 0) + (e.jump && half && e.level < 5 ? 300 : 0) - (last[e.id] || 0) * 10 - (e.noRank ? 200 : 0) - (c.bank - k < cheap ? 150 : 0) - k / 1e4; };
    return cal.slice().sort((a, b) => sc(b) - sc(a) || a.cost - b.cost)[0].id; }
  const QS_FROM = { 3: 1, 4: 1 };
  function qsInvite(c) {
    if (!QS_FROM[c.level] || c.card || c.live) return [];
    const e = eventOf('qschool'); if (!onWeek(c, e) && !(S4 && c.qsOpen && c.qsOffer)) return [];
    const k = costFor(c, e); return [Object.assign({ cost: k, canAfford: c.bank >= k, invite: true }, e, c.qsOffer ? { funded: true } : {})];
  }
  // the next Q-School week for a player who could take it (DPNZ Tour or Trans-Tasman, no card yet), for the level card; null otherwise
  function qsNext(c) {
    if (!QS_FROM[c.level] || c.card || (c.live && c.live.id === 'qschool')) return null; const e = eventOf('qschool');
    if (S4 && c.qsOpen && c.qsOffer) return { week: c.week, inWeeks: 0, cost: 0, paid: true }; const a = atOf(e) % e.every; let w = Math.ceil((c.week - a) / e.every) * e.every + a; if (w === c.week && playedEdition(c, e)) w += e.every; if (w < e.every && a === 0) w = e.every;
    return { week: w, inWeeks: w - c.week, cost: c.qsOffer ? 0 : cost(e), paid: !!c.qsOffer };
  }
  // book an event: pay entry + travel up front
  function book(c, id) {
    const e = eventOf(id); if (!e) throw new Error('no event ' + id);
    const pay = costFor(c, e), funded = fundedTrip(c, e);
    if (c.bank < pay) return { ok: false, why: 'Not enough in the tour budget' };
    c.bank -= pay; c.booked = id; if (funded) c.wfundUsed = c.wfund; if (e.id === 'qschool' && c.qsOffer && pay === 0) { c.qsUsed = (c.qsUsed || 0) + 1; c.qsOffer = false; delete c.qsOpen; } // the package pays this edition's trip once, straight to the travel, never into the bank
    let rounds = e.kind === 'groupko' ? ['G'].concat(roundsFor(e.size / 2)) : roundsFor(e.size); if (S4 && e.seeds) rounds = rounds.slice(rounds.indexOf(seedRound(c, e)));
    c.live = { id, round: 0, rounds, lost: false, results: [], paid: pay }; if (funded) c.live.funded = 1; if (retOn() && c.ret && c.ret.id) c.live.ret = String(c.ret.id); /* the sponsor you had when you booked is the one that pays */
    return { ok: true, live: c.live };
  }
  /* S5 THE SEEDS. You get to the Palace as a top-32 player, and the top 32 do not play the first two rounds of the Worlds. Seven coin flips against the best in the world is 1 title in 128 tries: nobody
     would ever have seen the end of this game. Win anything at the Palace since the last Worlds and you are a top-16 seed: you come in one round later. */
  const topSeed = c => { const H = c.history || []; for (let i = H.length - 1; i >= 0; i--) { if (H[i].id === 'worlds') return H[i].fin === 'W'; if (H[i].level === 6 && H[i].fin === 'W') return true; } return false; };
  const seedRound = (c, e) => e && e.seeds ? e.seeds[topSeed(c) ? 1 : 0] : null;
  // the next opponent for the live event: static by level and round
  function nextOpp(c) {
    const lv = c.live; if (!lv) return null; const e = eventOf(lv.id);
    return { round: lv.rounds[lv.round], avg: oppAvg(e.level, lv.round + (S4 && e.seeds ? 5 - lv.rounds.length : 0), S4 && e.seeds ? 5 : lv.rounds.length, (e.field || 0) + champField(c, e)), legs: LEVELS[e.level].legs, tier: S4 && e.tier != null ? e.tier : c.level };   // tier: the band and window the match plays at (your level; S4 Pro Tour floor events at the Pro Tour's)
  }
  // report a match result for the live event. A group stage needs 2 wins from 3.
  function result(c, won) {
    const lv = c.live; if (!lv) return null;
    const r = lv.rounds[lv.round];
    if (r === 'G') {
      lv.g = lv.g || { w: 0, p: 0 }; lv.g.p++; if (won) lv.g.w++; lv.results.push({ r, won });
      /* S4 (?s4=1): a real round robin. All three group games are played and the TABLE decides who goes through (the top 2 of 4, on
         points, then leg difference: tc/formats.js group). The page fills lv.gThrough from the table before the third result
         (tc/s4groups.js); without it (the pacing harness) 2 wins of 3 go through, as before. */
      if (S4) { if (lv.g.p < 3) return { next: true, group: lv.g }; const through = lv.gThrough != null ? !!lv.gThrough : lv.g.w >= 2; delete lv.gThrough;
        if (through) { lv.round++; return { next: true, group: lv.g, through: true }; } return finish(c, 'G'); }
      if (lv.g.w >= 2) { lv.round++; return { next: true }; }
      if (lv.g.p - lv.g.w >= 2) return finish(c, 'G');
      return { next: true, group: lv.g };
    }
    lv.results.push({ r, won });
    if (!won) return finish(c, r);
    if (r === 'F') return finish(c, 'W');
    lv.round++; return { next: true };
  }
  // Pub first-round exit floor (Producer 9 Dec, doc 142 fix 1): losing your FIRST match at a Pub knockout pays the entry back plus $5 instead of just the entry, for your first 5 events of
  // the season. A match that was played and lost (lv.results holds only played matches), a plain knockout (no group stage, no ranking-free night), Season 4 only. Never more than the
  // floor, never on a better finish, and prizeFor itself is unchanged, so every other number in the game stays put.
  const FLOOR_EVENTS = 5, FLOOR_BONUS = 5;
  function firstExitFloor(c, e, fin, base) {
    if (!S4 || !e || e.level !== 0 || e.noRank || e.kind !== 'ko' || e.format && e.format.kind !== 'x01') return base;
    const lv = c.live; if (!lv || !lv.rounds || fin !== lv.rounds[0] || !lv.results || lv.results.length !== 1 || lv.results[0].won !== false) return base;
    if ((c.history || []).length >= FLOOR_EVENTS) return base;
    return Math.max(base, (e.entry | 0) + FLOOR_BONUS); }
  // the event is over: pay prize money, award points, move the week on, check promotion
  function finish(c, fin) {
    const lv = c.live, e = eventOf(lv.id), L = LEVELS[e.level];
    const base = prizeFor(e, fin), prize = firstExitFloor(c, e, fin, base), pts = pointsFor(e, fin);
    c.bank += prize; repay(c, prize);
    c.res = c.res || {}; (c.res[L.id] = c.res[L.id] || []).push(pts);
    c.pts[L.id] = c.res[L.id].slice().sort((a, b) => b - a).slice(0, BEST_N[L.id] || 99).reduce((s, x) => s + x, 0);
    if (OOM_BY_MONEY[L.id]) c.oom[L.id] = (c.oom[L.id] || 0) + prize;
    if (e.card && cardWon(fin)) c.card = true;
    const rec = { week: c.week, id: e.id, n: e.n, level: e.level, fin, prize, pts, cost: lv.paid != null ? lv.paid : cost(e) }; if (lv.funded) rec.funded = 1; if (lv.recovery) rec.rec = 1; if (e.every >= 52) rec.ed = edition(e, c.week);
    if (retOn() && lv.ret && (c.week | 0) > (c.retWk | 0)) { const r = (!RET_NEEDS_WIN || (lv.results || []).some(x => x && x.won)) ? retAmount(e.level, prize) : 0; if (r > 0) { c.bank += r; c.retTotal = (c.retTotal | 0) + r; c.retLast = r; rec.ret = r; rec.retBy = lv.ret; } c.retWk = c.week | 0; } /* one credit per played week; replay-proof by retWk */
    c.history.push(rec); c.live = null; c.booked = null; c.week++;
    const up = checkUp(c, e, fin);
    return Object.assign({ done: true, fin, finName: FIN_NAME[fin], prize, pts }, rec.ret ? { ret: rec.ret, retBy: rec.retBy } : {}, up ? { up } : {});
  }
  // how you move up: a points threshold (with a minimum number of events), or a jump event won, or a route to the Palace
  function checkUp(c, e, fin) {
    if (e.noRank) return null;   // S4 Killer / Cricket nights: money, XP and a trophy only
    const L = LEVELS[c.level], played = c.history.filter(h => h.level === c.level && !(eventOf(h.id) || {}).noRank).length;
    // S4 (c): Q-School taken from the DPNZ Tour or the Trans-Tasman (at the Tour Card level it keeps its own rules below)
    if (e.id === 'qschool' && c.level !== 5) {
      if (c.card) return promote(c, 5, 'Tour Card won at Q-School (' + FIN_NAME[fin].toLowerCase() + '): the Pro Tour from a UK base. The top 32 on the Pro Tour Order of Merit go to the Palace');
      return { to: c.level, n: L.n, msg: 'No Tour Card this time (' + FIN_NAME[fin].toLowerCase() + '). Still on the ' + L.n + ': your points and season are as you left them. Q-School is on again next year', fromQs: fin }; }
    if (L.id === 'tt') {
      /* S5: every rung of the ladder is played. Win Brisbane and you jump straight to the Palace (as a jump event does at every level). Win one match there and you are a quarter-finalist: that is a
         Tour Card and the Pro Tour floor, which nobody but a Q-School entrant ever saw before. Lose the first one and you get a paid Q-School place, on now instead of up to a year away */
      if (S4) { if (fin === 'W') { c.card = true; return promote(c, 6, 'Trans-Tasman champion: you’re going to the Palace'); }
        if (fin !== 'L16') { c.card = true; c.oom.card = 0; c.cardEv = 0; return promote(c, 5, 'Trans-Tasman ' + (fin === 'F' ? 'runner-up' : fin === 'SF' ? 'semi-finalist' : 'quarter-finalist') + ': a Tour Card is yours. Win $' + CARD_CUT.toLocaleString('en-NZ') + ' on the Pro Tour and it’s the Palace'); }
        c.qsOffer = true; c.qsOpen = 1; newDpnzSeason(c); return promote(c, 3, 'Out in the first round in Brisbane. The association has paid your way to Q-School: last 32 there is a Tour Card. If not, it’s the DPNZ Tour again'); }
      if (fin === 'W' || fin === 'F' || fin === 'SF') { if (fin === 'SF') c.qsOffer = true; return promote(c, 6, (fin === 'W' ? 'Trans-Tasman champion' : fin === 'F' ? 'Trans-Tasman finalist' : 'Trans-Tasman semi-finalist') + ': you’re going to the Palace'); }
      newDpnzSeason(c); return promote(c, 3, 'Back to the DPNZ Tour for a new season' + (c.qsOffer ? '. A funded Q-School place is yours if you want it' : '')); }
    if (L.id === 'card') { if (e.needCard) c.cardEv = (c.cardEv || 0) + 1;
      if (S4 && c.card && e.needCard && fin === 'W') return promote(c, 6, e.n.replace(' · ', ', ') + ': won. A Pro Tour title puts you in the Palace');
      if (c.card && (c.oom.card || 0) >= (S4 ? CARD_CUT : 30000) && (!S4 || c.cardEv >= L.minEv)) return promote(c, 6, 'Top 32 on the Pro Tour: seeded at the Palace');
      // CAR-CARD: Q-School without a card sends you back to the DPNZ Tour (new season, 40% carried); the Q-School place (qsOffer) is kept
      // for next year, the same way back as the Trans-Tasman and a lost Worlds
      if (e.id === 'qschool' && !c.card) { c.qsOffer = true; newDpnzSeason(c); const r = promote(c, 3, 'No Tour Card this time (' + FIN_NAME[fin].toLowerCase() + '). Back to the DPNZ Tour for a new season: 40% of your points roll over. Your Q-School place stays for next year');
        r.fromQs = fin; return r; }
      return null; }
    if (L.id === 'dpnz') {
      // B1 (Q&D 01:25): a save from before the gate has no counters, so its own results this season (David: a win at Hamilton) would not
      // count. Backfill both once from this season's DPNZ history: the last dpnzEv DPNZ records before this event's (pushed just above).
      if (c.dpnzF == null && c.dpnzSF == null) { const n = c.dpnzEv || 0, ids = new Set(L.events.map(x => x.id));
        const mine = n ? (c.history || []).filter(h => ids.has(h.id)).slice(0, -1).slice(-n) : []; c.dpnzF = mine.filter(h => h.fin === 'W' || h.fin === 'F').length; c.dpnzSF = mine.filter(h => h.fin === 'SF').length; }
      c.dpnzEv = (c.dpnzEv || 0) + 1;
      // pace package (Hayden 15:10, doc 46): the DPNZ points route. 400 points (best 6) with at least 2 events this season; the carry
      // from a new season is capped at 300, so it always takes new results
      // results gate (Producer 22:21, C1 02:05): plus at least one semi-final or better this season (so it sits in the route's best 6);
      // six quarter-finals (480) can't do it
      if (fin === 'W' || fin === 'F') c.dpnzF = (c.dpnzF || 0) + 1; else if (fin === 'SF') c.dpnzSF = (c.dpnzSF || 0) + 1;
      /* S4 Slice 1 (b) (Producer 29 Nov): every way off the DPNZ Tour goes through the Trans-Tasman. Before, the points route and OOM #1 went
         straight to the Palace, so David reached the Worlds having lost DPNZ matches and never played the Trans-Tasman. The Palace is now
         only reached from the Trans-Tasman (a semi-final or better) or the Pro Tour (top 32) */
      if (c.dpnzEv >= DPNZ_ROUTE_EV && (c.pts.dpnz || 0) >= DPNZ_ROUTE && routeGate(c)) { c.dpnzLast = Math.min(dpnzRank(c), TT_CUT); return promote(c, 4, DPNZ_ROUTE + ' DPNZ points with ' + ((c.dpnzF || 0) ? 'a final' : 'a semi-final') + ': the Trans-Tasman. Win one match in Brisbane for a Tour Card'); }
      if (c.dpnzEv < DPNZ_SEASON) return null; const r = dpnzRank(c);
      if (r === 1) { c.dpnzLast = 1; return promote(c, 4, 'DPNZ number one: top seed at the Trans-Tasman. Win one match there for a Tour Card'); }
      if (r <= TT_CUT) { c.dpnzLast = r; return promote(c, 4, 'Finished #' + r + ' on the DPNZ Order of Merit: the Trans-Tasman'); }
      newDpnzSeason(c); return { to: 3, n: 'DPNZ Tour', msg: 'Finished #' + r + '. A new DPNZ season: 40% of your points roll over' }; }
    // CAR-WEAK 3 (1): a lost Worlds sends you back to the DPNZ Tour for a new season (40% of your DPNZ points carried, as after the
    // Trans-Tasman), instead of a year of rest weeks at the Palace. Back to the Palace through the Trans-Tasman (S4: the only NZ way in).
    if (L.id === 'palace' && e.id !== 'worlds') return null;   // S4: the Palace season's other events pay and rank, only the Worlds moves you
    if (L.id === 'palace') {
      if (fin === 'W') { const h = c.champ || champOf(Object.assign({}, c, { history: c.history.slice(0, -1) })) || { n: 0, run: 0, ed: null, first: c.week - 1 }, ed = edition(e, c.week - 1);
        c.champ = { n: (h.n | 0) + 1, run: h.ed != null && h.ed === ed - 1 ? (h.run | 0) + 1 : 1, ed, wk: c.week - 1, first: h.first }; if (S4) c.wfund = nextWorldsEd(c.week);   // the holder's trip is paid
        return { champion: true, titles: c.champ.n, run: c.champ.run, msg: c.champ.n === 1 ? 'World Champion. Champion’s Year starts now: a year to enjoy it, and everyone coming for you' : c.champ.run > 1 ? 'World Champion again: ' + c.champ.run + ' in a row' : 'World Champion for the ' + ORD(c.champ.n) + ' time' }; }
      if (S4) { const stay = STAY.includes(fin), was = champs(c) > 0;
        /* S5: a lost Worlds is not a two-level drop any more. The last 16 (or ever having won it) keeps your place; before that you keep your Tour Card and go back to the Pro Tour floor */
        if (stay || was) { c.wfund = nextWorldsEd(c.week); return { to: 6, n: L.n, stay: true, fromWorlds: fin, msg: 'Out of the Worlds in the ' + (fin === 'F' ? 'final' : FIN_NAME[fin].toLowerCase()) + '. ' + (stay ? 'That keeps you in the top 16: your Palace place is safe for next year' : 'A former champion keeps a Palace place. Next year, then') }; }
        c.card = true; c.oom.card = 0; c.cardEv = 0; const r = promote(c, 5, 'Out of the Worlds in the ' + FIN_NAME[fin].toLowerCase() + '. You keep your Tour Card: back to the Pro Tour floor, and $' + CARD_CUT.toLocaleString('en-NZ') + ' there brings you back'); r.fromWorlds = fin; return r; }
      newDpnzSeason(c); const r = promote(c, 3, 'Out of the Worlds in the ' + (fin === 'F' ? 'final' : FIN_NAME[fin].toLowerCase()) + '. Back to the DPNZ Tour for a new season: 40% of your points roll over. The top 10 go to the Trans-Tasman, and its semi-finals go to the Palace');
      r.fromWorlds = fin; return r; }
    if (played >= L.minEv && ((c.pts[L.id] || 0) >= L.need || (e.jump && fin === 'W'))) return promote(c, c.level + 1, 'Up to ' + LEVELS[c.level + 1].n);
    return null;
  }
  // CAR-OPP (Producer 22:21, ChatGPT agreed): Season 3 field centres per Circuit level, read by v11's band shift in Season 3 in place of
  // CEN. Fixed by level and round, never the player. Pub fitted to the weak profile (Hayden's timing) at ~25-30% entering, Club and Opens to
  // the mid profile at ~50-55%; DPNZ, Trans-Tasman, Tour Card, Palace unchanged (76/84/91/97). Fitted by tests/pace-lever-sim.js.
  const FIELD_CEN = [54.5, 65.5, 70, 76, 84, 91, 97]; // was CEN [58, 63, 69, ...]: weak enters the Pub at 25%, mid the Club at 52% and the Opens at 49% (500 careers)
  /* S4 Slice 2 (behind ?s4=1, sim tests/sim-player.js S4=1 CIRC=1, wip/s4/window-retune.md): the Palace field plays 3 harder (97 -> 100), so
     a 100 average at the Worlds is about a coin flip (David's Season 3 timing, kit off, Palace window x0.6: 99.5 average, 53% wins). Every other level as Season 3, except the Opens (round 2 below). */
  const FIELD_CEN_S4 = [54.5, 65.5, 74, 76, 84, 91, 100]; // round 2: the Opens 70 -> 74 (a mid player 52% entering, 74% leaving; at 70 they entered at 70%)
  const CARD_CUT = 5000;   // S5: Pro Tour prize money that makes the top 32 (with three events played). A final does it, or a semi and a couple of last 16s
  const STAY = ['F', 'SF', 'QF', 'L16'];   // S5: a Worlds finish that keeps a Palace place
  const ORD = n => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n] || n + 'th';
  const TT_CUT = 10; // top 10 on the DPNZ OOM go to the Trans-Tasman
  const DPNZ_ROUTE = 400, DPNZ_ROUTE_EV = 2; const routeGate = c => (c.dpnzF || 0) + (c.dpnzSF || 0) >= 1; // pace package: 400 DPNZ points (best 6) after at least 2 events this season = the Palace
  const DPNZ_SEASON = 8; // events per DPNZ season (6 weekends x 2 in real life, 8 picks in TOPS)
  // Championship-year identity (Hayden 15:10, doc 46): a yearly event (every 52: the Worlds, Q-School) has one edition per cycle,
  // edition = floor(week / 52). Each history record carries its edition, and an edition already played can't be entered again,
  // so weeks 52 and 53 (or any repeat) can never be two claimable titles.
  const edition = (e, week) => e.every >= 52 ? Math.floor((week - atOf(e) % e.every) / e.every) : null; // S4: a yearly event off week 0 (Q-School 26) counts its year from its own week
  const playedEdition = (c, e) => (c.history || []).some(h => h.id === e.id && (h.ed != null ? h.ed : edition(e, h.week)) === edition(e, c.week));
  // carry into a new DPNZ season: 40%, capped below the Palace route so a new season always needs new results (doc 46)
  const DPNZ_CARRY = .4, DPNZ_CARRY_CAP = 300;
  function newDpnzSeason(c) { c.dpnzEv = 0; c.dpnzF = 0; c.dpnzSF = 0; const carry = Math.min(DPNZ_CARRY_CAP, Math.round((c.pts.dpnz || 0) * DPNZ_CARRY)); c.res = c.res || {}; c.res.dpnz = carry ? [carry] : []; c.pts.dpnz = carry; c.dpnzYear = (c.dpnzYear || 0) + 1; }
  const GRANT = [0, 60, 450, 900, 850, 0, 3000], GRANT_CARD = 2500; /* S5: the Pro Tour is a real rung now, so it has a travel grant (S4 only) */ // paid when you arrive at a level: rep-squad fund, DPNZ travel subsidy, NZ team flights, Palace travel
  // (D, Producer 22:21) funded qualification package: qualifying for the Palace pays the next Worlds trip directly (travel and entry),
  // once per qualified edition, and never puts cash in the bank. The first-arrival travel grant is unchanged.
  const WORLDS_EVERY = 52, nextWorldsEd = w => w % WORLDS_EVERY === 0 ? w / WORLDS_EVERY : Math.floor(w / WORLDS_EVERY) + 1;
  const fundedTrip = (c, e) => e.id === 'worlds' && c.wfund != null && c.wfund === edition(e, c.week) && c.wfundUsed !== c.wfund;
  const costFor = (c, e) => fundedTrip(c, e) ? e.entry : e.id === 'qschool' && c.qsOffer && !c.card ? 0 : cost(e); // the package pays the travel; the entry (none at the Worlds) stays. S4 (c): an earned Q-School place costs nothing
  function promote(c, to, msg) { if (to === 6) c.wfund = nextWorldsEd(c.week); c.grants = c.grants || {}; const g = to > c.level && !c.grants[to] ? (to === 5 && S4 ? GRANT_CARD : GRANT[to]) : 0; if (g) c.grants[to] = 1; if (to > c.level && !(c.road || []).some(x => x.to === to)) (c.road = c.road || []).push({ to, wk: c.week, why: String(msg || '').split(/[:.]/)[0].slice(0, 60) }); c.peak = Math.max(c.peak | 0, to); c.level = to; c.bank += g; return { to, n: LEVELS[to].n, msg, grant: g }; }
  // hardship advance: two entries at your level, paid back from half of each prize until cleared (once at a time)
  function advance(c) { if (c.debt) return { ok: false, why: 'Pay back the last advance first' }; const L = LEVELS[c.level], ch = L.events.map(cost).sort((a, b) => a - b)[0]; const amt = ch * 2; c.bank += amt; c.debt = amt; return { ok: true, amt }; }
  function repay(c, prize) { if (!c.debt || !prize) return; const p = Math.min(c.debt, Math.round(prize / 2)); c.debt -= p; c.bank -= p; }

  // DPNZ Order of Merit: 12 named rivals play every event of the season with fixed ratings (seeded, never reads the player)
  const DPNZ_RIVALS = [['Ben Robb', 88], ['Haupai Puha', 86], ['Kayden Milne', 84], ['Jonny Tata', 82], ['Hone Rata', 80], ['Blair Simmons', 79], ['Pita Lelei', 78], ['Scott Mabey', 77], ['Rangi Meihana', 76], ['Josh Teddy', 75], ['Cody Harwood', 74], ['Kane Lister', 73]];
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  function rivalFinish(name, a, key) { // walk a 32 draw round by round against the static field
    const rounds = roundsFor(32); for (let r = 0; r < rounds.length; r++) { const opp = oppAvg(3, r, rounds.length); const p = 1 / (1 + Math.pow(10, (opp - a) / 12)); if (hash(name + key + r) > p) return rounds[r]; } return 'W'; }
  function dpnzTable(c) {
    const yr = c.dpnzYear || 0, ev = c.dpnzEv || 0, E = { pts: 400 };
    const rows = DPNZ_RIVALS.map(([n, a]) => { const res = []; for (let k = 0; k < ev; k++) res.push(pointsFor(E, rivalFinish(n, a, 'y' + yr + 'e' + k)));
      let carry = 0; if (yr) { const prev = []; for (let k = 0; k < DPNZ_SEASON; k++) prev.push(pointsFor(E, rivalFinish(n, a, 'y' + (yr - 1) + 'e' + k))); carry = Math.round(prev.sort((x, y) => y - x).slice(0, BEST_N.dpnz).reduce((s, x) => s + x, 0) * .4); }
      return { n, pts: carry + res.sort((x, y) => y - x).slice(0, BEST_N.dpnz).reduce((s, x) => s + x, 0) }; });
    rows.push({ n: 'You', you: true, pts: c.pts.dpnz || 0 });
    return rows.sort((a, b) => b.pts - a.pts);
  }
  const dpnzRank = c => dpnzTable(c).findIndex(r => r.you) + 1;

  // broke: the way back is money matches and hardship entry (today's systems), so the career never dead-ends
  /* S4 (Q&D pacesim: 1 in 300 careers broke at the DPNZ Tour): an earned, paid Q-School place made broke() false (it costs nothing), so no recovery
     entry was offered, Play never books Q-School, and the advance was already used: a dead end. The invite is a choice, not a way to play
     this week, so broke() and the recovery offer look at the level's own events only. */
  const broke = c => calendar(c).filter(e => !e.invite).every(e => !e.canAfford);

  // CAR-DEADWK (Producer 13:40, 20 Nov): the week only moves when an event finishes, so a week with nothing on at your level (the Opens run
  // every 3 weeks, the Worlds once a year) stopped the career. The calendar stays the source of truth: a rest week jumps straight to the next
  // week that has an event at your level (all the empty weeks at once), looking up to REST_SCAN weeks past this one. calendar() is also the
  // eligibility gate (needCard, once, card, level), and book() only adds the bank check, so any week it finds can be booked.
  const REST_SCAN = 156;
  function nextEventWeek(c) { for (let w = c.week; w <= c.week + REST_SCAN; w++) { if (calendar(Object.assign({}, c, { week: w })).length) return w; } return null; }
  const restNeeded = c => !c.live && !calendar(c).length;
  const QS_WAIT = 4; // weeks a player without a card may rest at the Tour Card level waiting for Q-School
  // CAR-CARD (Q&D re-check, Producer 23:26): what a rest week will do, worked out BEFORE the tap so the rest card can say it. null = no rest
  // (an event is on, or one is live). Stable field names (Experience's s3x rest screen reads them too):
  //   next   the week the next event at this level is on (null if none in REST_SCAN weeks)
  //   back   'dpnz' when the tap sends you back to the DPNZ Tour instead of moving the week on, else null
  //   why    'qschool' (no card, Q-School more than QS_WAIT weeks off) or 'none' (the safety net: nothing left at this level)
  //   qsWeek the Q-School week (why 'qschool'), carry the DPNZ points a new season starts with (40%, capped), fromLevel the level you leave
  function restPlan(c) {
    if (c.live || calendar(c).length) return null;
    const next = nextEventWeek(c), carry = Math.min(DPNZ_CARRY_CAP, Math.round(((c.pts && c.pts.dpnz) || 0) * DPNZ_CARRY));
    if (next == null && c.level > 3) return { next: null, back: 'dpnz', why: 'none', qsWeek: null, carry, fromLevel: c.level };
    if (next != null && c.level === 5 && !c.card && next - c.week > QS_WAIT) return { next, back: 'dpnz', why: 'qschool', qsWeek: next, carry, fromLevel: 5 };
    return { next, back: null, why: null, qsWeek: null, carry: null, fromLevel: c.level };
  }
  function restWeek(c) {
    if (c.live) return { ok: false, why: 'Finish the event you are in first' };
    if (calendar(c).length) return { ok: false, why: 'There is an event on this week' };
    const to = nextEventWeek(c), plan = restPlan(c);
    // CAR-CARD safety net: above the DPNZ Tour, a level with nothing left for this career (a rule we missed later) sends you back to the
    // DPNZ Tour, which runs every week, instead of a dead end. Pub to DPNZ always have events, so they keep the explicit error.
    if (plan.back === 'dpnz' && plan.why === 'none') { const fromLevel = c.level; newDpnzSeason(c); const up = promote(c, 3, 'Nothing left on at the ' + LEVELS[fromLevel].n + ' for you. Back to the DPNZ Tour for a new season: 40% of your points roll over');
      return { ok: true, from: c.week, to: c.week, skipped: 0, fallback: true, fromLevel, up }; }
    if (to == null) return { ok: false, error: true, why: 'No event found in the next ' + REST_SCAN + ' weeks' };
    // CAR-CARD: no card yet means the only Tour Card event is Q-School, once a year. Rather than up to 51 rest weeks, wait on the DPNZ Tour
    // (weekly events) with the Q-School place kept; the Q-School offer is taken from there in its week
    if (plan.back === 'dpnz' && plan.why === 'qschool') { c.qsOffer = true; newDpnzSeason(c); const up = promote(c, 3, 'Q-School is in week ' + to + '. Back to the DPNZ Tour until then: your Q-School place is kept, and 40% of your points roll over');
      return { ok: true, from: c.week, to: c.week, skipped: 0, fallback: true, fromLevel: 5, qsWeek: to, up }; }
    const from = c.week; c.week = to; return { ok: true, from, to, skipped: to - from };
  }
  /* S4 Palace season screen: "Skip to {next big night}" (Experience's wip/s4/palace-season; Engine wires the button). Rest weeks straight to
     a chosen event's week at your level, playing nothing in between. Guards (Experience/ChatGPT asked Career for them):
     - never past the Worlds: a skip can land ON the Worlds week, never beyond it, so the Worlds can't be skipped by a skip;
     - no money moves: nothing is booked, played or paid on the way (bank, history and points unchanged); a Premier League night skipped
       is played without you by tc/s4league.js (0 points), exactly like any missed night;
     - the Worlds stay affordable: no skip while the tour budget is below the Worlds trip (entry + travel; play the tour to earn it);
     - nothing live, and only to an event that is really on later this season at your level.
     skipPlan(c, id) = the button's state {ok, to, weeks, why} before the tap; skipTo(c, id) does it. */
  function skipPlan(c, id) {
    if (!S4) return { ok: false, why: 'Not in this archive' };
    if (c.live) return { ok: false, why: 'Finish the event you are in first' };
    if ((c.bets || []).length) return { ok: false, why: 'A TAB bet is still open' };   // bets are only on a live event, so this is a backstop
    const e = eventOf(id), L = LEVELS[c.level]; const atL = x => L.events.some(y => y.id === x); if (!e || !atL(id)) return { ok: false, why: 'Not an event at your level' };
    const on = w => calendar(Object.assign({}, c, { week: w })).some(x => x.id === id);
    let to = null; for (let w = c.week + 1; w <= c.week + 52; w++) if (on(w)) { to = w; break; }
    if (to == null) return { ok: false, why: e.n + ' is not on again this season' };
    const wd = eventOf('worlds'); if (wd && atL('worlds') && id !== 'worlds') { let ww = null; for (let w = c.week; w <= c.week + 52; w++) if (onWeek(c, wd, w)) { ww = w; break; }
      if (ww != null && to > ww) return { ok: false, to, why: 'The Worlds come first (week ' + ((ww - 1) % 52 + 1) + ')' }; }
    if (wd && atL('worlds')) { const need = costFor(c, wd); if (c.bank < need) return { ok: false, to, why: 'Play on: the Worlds trip is $' + need.toLocaleString() + ' and the tour budget is $' + Math.round(c.bank).toLocaleString() }; }
    // what the skip passes (ChatGPT: Career owns the calendar, so the plan says what you'd miss, not Engine): the big nights in the weeks
    // skipped (yearly events and Premier League nights, a two-week PL window counted once), the routine tour weeks, and the play-offs:
    // 'qualified' = you're in them and the skip forfeits your place; 'possible' = the league isn't decided yet and the skip passes week 22.
    // warn = show a confirm (a big night or a play-off place is passed); a routine-only skip needs none.
    const passes = []; let routine = 0;
    for (let w = c.week; w < to; w++) { const cw = calendar(Object.assign({}, c, { week: w })); let big = false;
      cw.forEach(x => { if (x.every >= 52 || x.span) { big = true; if (!passes.some(q => q.id === x.id && q.w >= w - 1)) passes.push({ id: x.id, n: x.n, week: (w - 1) % 52 + 1, w }); } });
      if (!big && cw.length) routine++; }
    const se = Math.floor((c.week - 1) / 52), pw = eventOf('pl_playoffs'); let playoffs = null;
    if (pw && atL('pl_playoffs')) { if (passes.some(q => q.id === 'pl_playoffs')) playoffs = 'qualified';
      else { const at = se * 52 + atOf(pw), decided = !!(c.pl && c.pl.season === se && c.pl.L && c.pl.L.playoff); if (c.week <= at && to > at && !decided) playoffs = 'possible'; } }
    const missed = { premierLeague: passes.filter(q => q.id === 'pl_night').length, majors: passes.filter(q => q.id !== 'pl_night').map(q => ({ id: q.id, n: q.n, week: q.week })), routine, playoffs };
    return { ok: true, to, weeks: to - c.week, why: null, passes: passes.map(q => ({ id: q.id, n: q.n, week: q.week })), missed, warn: !!(passes.length || playoffs) };
  }
  function skipTo(c, id) { const p = skipPlan(c, id); if (!p.ok) return p; const from = c.week; c.booked = null; c.week = p.to; return { ok: true, from, to: p.to, skipped: p.to - from }; }
  // Broke and nothing affordable on: a recovery entry books one eligible event this week with no cash up front, capped at the cheapest
  // event on (entry + travel). It goes on the same debt as the hardship advance (half of each prize pays it back), normal prize and points,
  // and it stays available after a loss, so being broke is never a new dead end. The cap is per entry (that one cheapest trip); the total
  // owed is not capped on purpose, since any total cap would bring the dead end back (Producer's call, flagged).
  function recoveryOffer(c) { if (c.live || !broke(c)) return null; const cal = calendar(c).filter(e => !e.invite); if (!cal.length) return null; const e = cal.slice().sort((a, b) => a.cost - b.cost)[0]; return { id: e.id, n: e.n, cost: e.cost }; }
  function recoveryEntry(c, id) {
    const o = recoveryOffer(c); if (!o) return { ok: false, why: c.live ? 'Finish the event you are in first' : 'You can afford an event this week' };
    const e = calendar(c).find(x => x.id === (id || o.id)); if (!e) return { ok: false, why: 'Not on this week' };
    if (e.cost > o.cost) return { ok: false, why: 'A recovery entry covers the cheapest event this week' };
    const bank = c.bank; let r; try { c.bank = e.cost; r = book(c, e.id); } finally { c.bank = bank; } if (!r || !r.ok) { c.live = null; c.booked = null; return r || { ok: false, why: 'Could not book' }; }
    c.debt = (c.debt || 0) + e.cost; c.recovered = (c.recovered || 0) + 1; c.live.recovery = 1;
    return { ok: true, id: e.id, cost: e.cost, debt: c.debt, live: c.live };
  }

  const API = { RET_WEEK, RET_IDLE_PAYS, RET_NEEDS_WIN, retAmount, setRetCap, setRet, retOn, retainer, FIN, FIN_NAME, LEVELS, BEST_N, DPNZ_RIVALS, TT_CUT, roundsFor, oppAvg, eventOf, cost, prizeFor, firstExitFloor, FLOOR_EVENTS, FLOOR_BONUS, pointsFor, newCareer, calendar, book, nextOpp, result, finish, dpnzTable, dpnzRank, broke, advance, REST_SCAN, DPNZ_CARRY, DPNZ_CARRY_CAP, DPNZ_ROUTE, DPNZ_ROUTE_EV, FIELD_CEN, FIELD_CEN_S4, setS4, isS4: () => S4, onWeek, playedWindow, recommend, BIGNIGHT, champs, champOf, reigning, champField, CARD_CUT, topSeed, seedRound, STAY, GRANT, GRANT_CARD, cardWon, cardBar, costFor, fundedTrip, edition, nextEventWeek, restNeeded, restPlan, restWeek, recoveryOffer, recoveryEntry, qsNext, skipPlan, skipTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_CIRCUIT = API;
})(this);
