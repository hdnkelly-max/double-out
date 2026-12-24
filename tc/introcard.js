/* TOPS Season 4 · THE INTRO STRAP NUMBERS (Career). Big Stage's walk-on lower third (Director: dir-s4-art s4/stage/bug/lower-third.html,
   built by Experience) shows each player's name, nickname, ONE RANK LINE and ONE STAT, the season average. This file supplies the rank
   line and the average for both players, from the save and the Circuit's own rules. Behind ?s4=1; Node-testable (pure functions).

   Rules (Career, same as the Living Circuit): every number comes from the save or the Circuit's fixed rules. Nothing reads or changes
   the throw, the draw or an opponent. Opponents' numbers are their fixed tier ratings (never the player's). A number nobody has is null:
   the strap shows a dash, never a guess.

   Rank line by level (Director's labels):
     Pub     'League #n'     the Pub points race: you against 7 regulars with fixed ratings who play the same number of league nights
     Club    'Club No. n'    the same, 11 club players
     Opens   'NZ Opens #n'   the same, 23 Opens regulars
     DPNZ    'DPNZ #n'       the DPNZ Order of Merit (tc/circuit.js dpnzTable, as the Circuit screen shows it)
     Tasman  'NZ #n'         your DPNZ finish that put you in the team (c.dpnzLast, shown when under 10: 10 can be a capped route place);
                             the Australians 'AUS #n' by rating in an 8-man squad
     Tour    'Pro Tour #n'   the Pro Tour Order of Merit, prize money (Q-School out): you against 127 card holders; never over 32 once
                             you have the $30,000 the Circuit calls 'top 32' (null instead). Q-School itself: no rank.
     Palace  'Seeded' / 'Qualifier' for you (no seed number is stored when you qualify); opponents 'Seed n' by rating
   No event at the level yet = no rank (null). A tie on points goes to the field (you're placed below everyone level with you).
   Standings replay each ranked event you played there (that event's size, field, points or prize money), seeded by that event's
   week, so time passing never changes a past result. The OPPONENT is the field member nearest their fixed rating, and their rank is
   that member's place in the same standings (so you and they can never share a number). Before your first ranked event: no ranks.
   The strap's context is the event being played, not your level (a Q-School invite can come while you're at the DPNZ).
   Season average: your 3-dart average over this Circuit season's x01 matches (the match log, career().circuit.mlog, legs-weighted);
   null before your first match of the season. The opponent's is their tier RATING (avgKind 'rating': label it 'AVG' or 'RATING', not
   'SEASON AVG'), as the event poster shows it (TOPS_OPP_SHIFT).

   TOPS_INTRO.card(k, opp)  pure: k = career().circuit, opp = { avg, name } -> { level, skin, you: {rank, label, avg, code}, opp: {...} }
   TOPS_INTRO.now()          the page: the live Circuit match (career().circuit + TOPS_CIRCUIT.nextOpp), or null when there isn't one */
(function (root) {
  'use strict';
  const TOPS_C5 = () => { try { return root.TOPS_CIRCUIT.CARD_CUT; } catch (e) { return 0; } };
  const SKIN = ['pub', 'club', 'opens', 'dpnz', 'tasman', 'tour', 'palace'];
  const FIELD = { pub: 7, club: 11, opens: 23, card: 127, palace: 31, tt: 7 };   // the others in your standings (tt: the Australian squad)
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const CIof = () => root.TOPS_CIRCUIT || (typeof TOPS_CIRCUIT !== 'undefined' ? TOPS_CIRCUIT : null);
  const num = v => typeof v === 'number' && Number.isFinite(v) ? v : null;   // null, '', undefined, NaN are missing, never 0
  // the field at a level: fixed ratings spread across the level's band (best first); never reads the player
  function field(C, lv) { const L = C.LEVELS[lv], n = FIELD[L.id] || 15, top = L.avg + 8, bot = L.avg - 8; return Array.from({ length: n }, (_, i) => Math.round(top - (top - bot) * i / Math.max(1, n - 1))); }
  // a rival's finish in one event: walks that event's draw against the Circuit's own round ratings (as tc/circuit.js does for the DPNZ rivals)
  function finish(C, e, a, key) { const rounds = C.roundsFor(e.kind === 'groupko' ? e.size / 2 : e.size); for (let r = 0; r < rounds.length; r++) { const o = C.oppAvg(e.level, r, rounds.length, e.field); const p = 1 / (1 + Math.pow(10, (o - a) / 12)); if (hash(key + '|' + r) > p) return rounds[r]; } return 'W'; }
  const bestN = (xs, n) => xs.slice().sort((a, b) => b - a).slice(0, n || xs.length).reduce((s, x) => s + x, 0);
  // the standings at a level: the field plays every ranked event you played there, the same event (its size, field, points or prize
  // money), seeded by that event's own week, so time passing never rewrites a past result. Rows best first, you included; null before
  // your first ranked event there. Pro Tour: prize money (Q-School left out).
  function table(C, k, lv) {
    const L = C.LEVELS[lv], money = L.id === 'card';
    const evs = (k.history || []).filter(h => h.level === lv).map(h => ({ h, e: C.eventOf(h.id) })).filter(x => x.e && !x.e.noRank && !(money && x.e.card) && x.h.id !== 'qschool');
    const mine = money ? num((k.oom || {}).card) || 0 : num(((k.pts || {})[L.id])) || 0; if (!evs.length) return null;
    const rows = field(C, lv).map((a, i) => { const res = evs.map(({ h, e }) => { const f = finish(C, e, a, L.id + '|' + h.id + '|w' + h.week + '|r' + i); return money ? C.prizeFor(e, f) : C.pointsFor(e, f); });
      return { a, i, pts: money ? res.reduce((s, x) => s + x, 0) : bestN(res, (C.BEST_N || {})[L.id]) }; });
    rows.push({ you: true, pts: mine }); return rows.sort((x, y) => y.pts - x.pts || (x.you ? 1 : y.you ? -1 : x.i - y.i));   // a tie goes to the field
  }
  // the opponent IS one of the field: the member whose fixed rating is nearest theirs (the stronger on a tie); their rank is that row's place
  const nearest = (rows, avg) => rows.filter(r => !r.you).reduce((b, r) => (b == null || Math.abs(r.a - avg) < Math.abs(b.a - avg) || (Math.abs(r.a - avg) === Math.abs(b.a - avg) && r.a > b.a)) ? r : b, null);
  const placeOf = (rows, row) => row ? rows.indexOf(row) + 1 : null;
  // your season average: this season's x01 singles in the match log, weighted by legs played; null before the first
  function seasonAvg(k) {
    const yr = Math.floor(((k.week || 1) - 1) / 52), L = (k.mlog || []).filter(l => num(l.ma) != null && Math.floor(((l.wk || 1) - 1) / 52) === yr && !/ & /.test(l.opp || '') && (!l.fmt || l.fmt === 'x01' || l.fmt === 'sets' || l.fmt === 'legs'));
    if (!L.length) return null; let s = 0, w = 0; L.forEach(l => { const g = Array.isArray(l.lg) ? Math.max(1, (+l.lg[0] || 0) + (+l.lg[1] || 0)) : 1; s += l.ma * g; w += g; }); return Math.round(s / w * 10) / 10;
  }
  const shown = (avg, lv) => { try { return root.TOPS_OPP_SHIFT ? root.TOPS_OPP_SHIFT(avg, lv, true) : avg; } catch (e) { return avg; } };
  // ctx: the event being played (k.live / k.booked) decides the strap, not k.level (a Q-School invite can come while you're at the DPNZ)
  function card(k, opp) {
    const C = CIof(); if (!C || !k || !Number.isInteger(k.level) || !C.LEVELS[k.level]) return null;
    const ev = k.live && C.eventOf(k.live.id) || k.booked && C.eventOf(k.booked.id || k.booked) || null, lv = ev && Number.isInteger(ev.level) ? ev.level : k.level, id = C.LEVELS[lv].id;
    const oa = num(opp && opp.avg), you = { rank: null, label: null, avg: seasonAvg(k), avgKind: 'season', code: null }, them = { rank: null, label: null, avg: oa == null ? null : shown(oa, lv), avgKind: 'rating', code: null };
    const put = (o, pre, r) => { if (Number.isInteger(r) && r > 0) { o.rank = r; o.label = pre + r; } };
    if (ev && ev.id === 'qschool') return { level: lv, skin: SKIN[lv], event: ev.id, you, opp: them };   // Q-School has no standings
    if (id === 'pub' || id === 'club' || id === 'opens' || id === 'card') {
      const pre = { pub: 'League #', club: 'Club No. ', opens: 'NZ Opens #', card: 'Pro Tour #' }[id], t = table(C, k, lv);
      if (t) { let r = placeOf(t, t.find(x => x.you)); if (id === 'card' && (num((k.oom || {}).card) || 0) >= (TOPS_C5() || 30000) && r > 32) r = null;   // the Circuit calls $30k 'top 32': never contradict it
        put(you, pre, r); if (oa != null) put(them, pre, placeOf(t, nearest(t, oa))); } }
    else if (id === 'dpnz') { if ((k.dpnzEv || 0) > 0 || num((k.pts || {}).dpnz)) { const t = C.dpnzTable(k), R = C.DPNZ_RIVALS || []; put(you, 'DPNZ #', t.findIndex(r => r.you) + 1);
      if (oa != null && R.length) { const rows = R.map(([n, a]) => ({ n, a })), near = nearest(rows, oa); put(them, 'DPNZ #', near ? t.findIndex(r => r.n === near.n) + 1 : null); } } }
    else if (id === 'tt') { you.code = 'NZ'; them.code = 'AUS'; const d = k.dpnzLast; if (Number.isInteger(d) && d < (C.TT_CUT || 10)) put(you, 'NZ #', d);   // 10 can be a capped route place: not shown
      if (oa != null) { const f = field(C, lv); put(them, 'AUS #', Math.min(f.length, f.filter(a => a > oa).length + 1)); } }
    else if (id === 'palace') { you.label = k.card ? 'Seeded' : 'Qualifier';   // the seed number isn't stored when you qualify, so none is shown
      if (oa != null) { const f = field(C, lv); put(them, 'Seed ', Math.min(32, f.filter(a => a > oa).length + 1)); } }
    return { level: lv, skin: SKIN[lv], event: ev ? ev.id : null, you, opp: them };
  }
  const API = { card, seasonAvg, table, field, nearest, SKIN };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (!root.TOPS_S4FLAG) return;
  root.TOPS_INTRO = Object.assign({}, API, { now() { try { const k = career() && career().circuit, C = CIof(); if (!k || !k.live || !C) return null; const o = C.nextOpp(k); return o ? card(k, { avg: o.avg }) : null; } catch (e) { return null; } } });
})(typeof window !== 'undefined' ? window : this);
