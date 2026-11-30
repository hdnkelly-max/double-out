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
     Tasman  'NZ #n'         your DPNZ finish that put you in the team (c.dpnzLast); the Australians 'AUS #n' by rating
     Tour    'Pro Tour #n'   the Pro Tour Order of Merit, prize money: you against 127 card holders
     Palace  'Seed n'        your Pro Tour place if you came through the Tour (top 32), else 'Qualifier'
   No event at the level yet = no rank (null). A tie on points goes to the field (you're placed below everyone level with you).
   An opponent's rank is where their fixed rating sits in the same field (the field is rated, so the better player ranks higher).
   Season average: your 3-dart average over this Circuit season's x01 matches (the match log, career().circuit.mlog, legs-weighted);
   null before your first match of the season. The opponent's is their tier rating, as the event poster shows it (TOPS_OPP_SHIFT).

   TOPS_INTRO.card(k, opp)  pure: k = career().circuit, opp = { avg, name } -> { level, skin, you: {rank, label, avg, code}, opp: {...} }
   TOPS_INTRO.now()          the page: the live Circuit match (career().circuit + TOPS_CIRCUIT.nextOpp), or null when there isn't one */
(function (root) {
  'use strict';
  const SKIN = ['pub', 'club', 'opens', 'dpnz', 'tasman', 'tour', 'palace'];
  const FIELD = { pub: 7, club: 11, opens: 23, card: 127, palace: 31 };
  const MAIN = { pub: 'pub_night', club: 'club_night', opens: 'northland', card: 'pc_wigan' };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const CIof = () => root.TOPS_CIRCUIT || (typeof TOPS_CIRCUIT !== 'undefined' ? TOPS_CIRCUIT : null);
  // the field at a level: fixed ratings spread across the level's band (best first); never reads the player
  function field(C, lv) { const L = C.LEVELS[lv], n = FIELD[L.id] || 15, top = L.avg + 8, bot = L.avg - 8; return Array.from({ length: n }, (_, i) => Math.round(top - (top - bot) * i / Math.max(1, n - 1))); }
  // a rival's finish in one event: walks the draw against the Circuit's own round ratings (as tc/circuit.js does for the DPNZ rivals)
  function finish(C, e, a, key) { const rounds = C.roundsFor(e.size); for (let r = 0; r < rounds.length; r++) { const o = C.oppAvg(e.level, r, rounds.length, e.field); const p = 1 / (1 + Math.pow(10, (o - a) / 12)); if (hash(key + '|' + r) > p) return rounds[r]; } return 'W'; }
  const bestN = (xs, n) => xs.slice().sort((a, b) => b - a).slice(0, n || xs.length).reduce((s, x) => s + x, 0);
  // the points (or Pro Tour money) race at a level: rows best first, you included
  function table(C, k, lv) {
    const L = C.LEVELS[lv], e = C.eventOf(MAIN[L.id]); if (!e) return null;
    const money = L.id === 'card', played = (k.history || []).filter(h => h.level === lv && !((C.eventOf(h.id) || {}).noRank)).length;
    const yr = Math.floor(((k.week || 1) - 1) / 52), mine = money ? ((k.oom || {}).card || 0) : (((k.pts || {})[L.id]) || 0);
    const rows = field(C, lv).map((a, i) => { const res = []; for (let j = 0; j < played; j++) { const f = finish(C, e, a, L.id + '|y' + yr + '|r' + i + '|e' + j); res.push(money ? C.prizeFor(e, f) : C.pointsFor(e, f)); }
      return { a, pts: money ? res.reduce((s, x) => s + x, 0) : bestN(res, (C.BEST_N || {})[L.id]) }; });
    if (!played && !mine) return null;   // no event at this level yet: no rank to show (never 'League #1' on day one)
    rows.push({ you: true, pts: mine }); return rows.sort((x, y) => y.pts - x.pts || (x.you ? 1 : y.you ? -1 : 0));   // a tie goes to the field: you never claim a shared place
  }
  const ratingRank = (C, lv, avg) => { const f = field(C, lv); const n = f.filter(a => a > avg).length; return Math.min(f.length, n + 1); };
  // your season average: this season's x01 matches in the match log, weighted by legs played; null before the first
  function seasonAvg(k) {
    const yr = Math.floor(((k.week || 1) - 1) / 52), L = (k.mlog || []).filter(l => l.ma != null && Number.isFinite(+l.ma) && Math.floor(((l.wk || 1) - 1) / 52) === yr && !/ & /.test(l.opp || '') && (!l.fmt || l.fmt === 'x01' || l.fmt === 'sets' || l.fmt === 'legs'));
    if (!L.length) return null; let s = 0, w = 0; L.forEach(l => { const g = Array.isArray(l.lg) ? Math.max(1, (+l.lg[0] || 0) + (+l.lg[1] || 0)) : 1; s += +l.ma * g; w += g; }); return Math.round(s / w * 10) / 10;
  }
  const shown = (avg, lv) => { try { return root.TOPS_OPP_SHIFT ? root.TOPS_OPP_SHIFT(avg, lv, true) : avg; } catch (e) { return avg; } };
  function card(k, opp) {
    const C = CIof(); if (!C || !k || !Number.isInteger(k.level) || !C.LEVELS[k.level]) return null; const lv = k.level, id = C.LEVELS[lv].id;
    const oa = opp && Number.isFinite(+opp.avg) ? +opp.avg : null, you = { rank: null, label: null, avg: seasonAvg(k), code: null }, them = { rank: null, label: null, avg: oa == null ? null : shown(oa, lv), code: null };
    const put = (o, pre, r) => { o.rank = r || null; o.label = r ? pre + r : null; };
    if (id === 'pub' || id === 'club' || id === 'opens') { const pre = id === 'pub' ? 'League #' : id === 'club' ? 'Club No. ' : 'NZ Opens #'; const t = table(C, k, lv); put(you, pre, t ? t.findIndex(r => r.you) + 1 : null); if (oa != null) put(them, pre, ratingRank(C, lv, oa)); }
    else if (id === 'dpnz') { put(you, 'DPNZ #', C.dpnzRank(k)); if (oa != null) put(them, 'DPNZ #', ratingRank(C, lv, oa)); }
    else if (id === 'tt') { put(you, 'NZ #', Number.isInteger(k.dpnzLast) ? k.dpnzLast : null); you.code = 'NZ'; them.code = 'AUS'; if (oa != null) put(them, 'AUS #', ratingRank(C, lv, oa)); }
    else if (id === 'card') { const t = table(C, k, lv); put(you, 'Pro Tour #', t ? t.findIndex(r => r.you) + 1 : null); if (oa != null) put(them, 'Pro Tour #', ratingRank(C, lv, oa)); }
    else if (id === 'palace') { const t = k.card ? table(C, k, 5) : null, r = t ? t.findIndex(x => x.you) + 1 : 0; if (r && r <= 32) put(you, 'Seed ', r); else { you.label = 'Qualifier'; } if (oa != null) put(them, 'Seed ', ratingRank(C, lv, oa)); }
    return { level: lv, skin: SKIN[lv], you, opp: them };
  }
  const API = { card, seasonAvg, table, field, SKIN };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (!root.TOPS_S4FLAG) return;
  root.TOPS_INTRO = Object.assign({}, API, { now() { try { const k = career() && career().circuit, C = CIof(); if (!k || !k.live || !C) return null; const o = C.nextOpp(k); return o ? card(k, { avg: o.avg }) : null; } catch (e) { return null; } } });
})(typeof window !== 'undefined' ? window : this);
