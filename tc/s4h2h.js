/* TOPS head-to-head records and friends activity feed (Career, 8 Dec; doc 139).
   Pure and read-only: it only reads the rows the game already stores in tops_mp_results (created_at, players[], winner) and returns records and feed events.
   Never touches saves, never touches throwing. Old rows without hf/t180/coA/coH work: those stats just count as unknown (0).
   rows: [{ created_at, room?, players: [{ pid, name, legs, avg, hf?, t180?, coA?, coH?, team? }], winner }] in any order.
   opts : { since: ISO date (the season start; default none = lifetime only), me: pid, formN: 5 } */
(function (root) {
  'use strict';
  const num = (v, d) => { v = +v; return Number.isFinite(v) ? v : (d || 0); };
  const ts = r => { const t = Date.parse(r && r.created_at); return Number.isFinite(t) ? t : 0; };
  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const blank = () => ({ p: 0, wA: 0, wB: 0, legsA: 0, legsB: 0, avgSumA: 0, avgSumB: 0, avgNA: 0, avgNB: 0, bestAvgA: 0, bestAvgB: 0, bestHfA: 0, bestHfB: 0, t180A: 0, t180B: 0, coAttA: 0, coHitA: 0, coAttB: 0, coHitB: 0, last: 0 });
  const cnt = v => { v = +v; return Number.isFinite(v) && v > 0 ? v : 0; };   // counts: negative, NaN or junk becomes 0
  const pidOf = v => String(v).trim().toLowerCase();   // one spelling of a pid (ChatGPT review)
  function norm(r) {   // a clean COPY of a row: canonical pids, sane stats, hits never above attempts
    const players = r.players.map(x => { const coA = cnt(x.coA); return Object.assign({}, x, { pid: pidOf(x.pid), legs: cnt(x.legs), avg: cnt(x.avg), hf: cnt(x.hf) <= 170 ? cnt(x.hf) : 0, t180: cnt(x.t180), coA, coH: Math.min(cnt(x.coH), coA) }); });
    return Object.assign({}, r, { players, winner: r.winner ? pidOf(r.winner) : r.winner }); }
  function clean(rows) {   // 1v1 only (a pair record needs two sides), valid pids, sorted oldest first, exact duplicates (same room and time) dropped
    const seen = {}, out = [];
    (Array.isArray(rows) ? rows : []).forEach(r => { try {
      const ps = r && Array.isArray(r.players) ? r.players : []; if (ps.length !== 2) return; const a = ps[0], b = ps[1]; if (!a || !b || !a.pid || !b.pid || pidOf(a.pid) === pidOf(b.pid)) return;
      if (r.winner && pidOf(r.winner) !== pidOf(a.pid) && pidOf(r.winner) !== pidOf(b.pid)) return;
      const id = (r.room || '') + '@' + (r.created_at || ''); if (r.room && seen[id]) return; seen[id] = 1; out.push(norm(r)); } catch (e) {} });
    return out.sort((x, y) => ts(x) - ts(y) || ((x.room || '') < (y.room || '') ? -1 : (x.room || '') > (y.room || '') ? 1 : 0) || (x.players[0].pid < y.players[0].pid ? -1 : 1)); }
  function add(rec, r, aFirst) {   // aFirst: the pair's A is the lexically smaller pid
    const ps = r.players, p = {}; ps.forEach(x => { p[x.pid] = x; });
    const ids = Object.keys(p).sort(), A = p[ids[0]], B = p[ids[1]];
    rec.p++; if (r.winner === A.pid) rec.wA++; else if (r.winner === B.pid) rec.wB++;
    rec.legsA += num(A.legs); rec.legsB += num(B.legs);
    if (num(A.avg) > 0) { rec.avgSumA += num(A.avg); rec.avgNA++; rec.bestAvgA = Math.max(rec.bestAvgA, num(A.avg)); } if (num(B.avg) > 0) { rec.avgSumB += num(B.avg); rec.avgNB++; rec.bestAvgB = Math.max(rec.bestAvgB, num(B.avg)); }
    rec.bestHfA = Math.max(rec.bestHfA, num(A.hf)); rec.bestHfB = Math.max(rec.bestHfB, num(B.hf)); rec.t180A += num(A.t180); rec.t180B += num(B.t180);
    rec.coAttA += num(A.coA); rec.coHitA += num(A.coH); rec.coAttB += num(B.coA); rec.coHitB += num(B.coH); rec.last = Math.max(rec.last, ts(r)); }
  function finish(rec) { rec.avgA = rec.avgNA ? +(rec.avgSumA / rec.avgNA).toFixed(1) : 0; rec.avgB = rec.avgNB ? +(rec.avgSumB / rec.avgNB).toFixed(1) : 0;
    rec.coPctA = rec.coAttA ? Math.round(100 * rec.coHitA / rec.coAttA) : null; rec.coPctB = rec.coAttB ? Math.round(100 * rec.coHitB / rec.coAttB) : null; return rec; }
  // the whole picture: pairs (lifetime and season, with recent form) and per-player totals
  function build(rows, opts) {
    opts = opts || {}; const since = opts.since ? Date.parse(opts.since) : 0, formN = Math.max(1, Math.min(10, opts.formN | 0 || 5)), rs = clean(rows), pairs = {}, players = {}, names = {};
    rs.forEach(r => { const ids = r.players.map(x => x.pid).sort(), k = key(ids[0], ids[1]); const P = pairs[k] || (pairs[k] = { a: ids[0], b: ids[1], life: blank(), season: blank(), form: [], streak: { pid: null, n: 0 } });
      r.players.forEach(x => { names[x.pid] = x.name || names[x.pid] || 'Mate'; });
      add(P.life, r); if (since && ts(r) >= since) add(P.season, r);
      const w = r.winner || null; P.form.push(w); if (P.form.length > 40) P.form.shift();
      if (w) { if (P.streak.pid === w) P.streak.n++; else P.streak = { pid: w, n: 1 }; } else P.streak = { pid: null, n: 0 };
      r.players.forEach(x => { const t = players[x.pid] || (players[x.pid] = { pid: x.pid, name: x.name, p: 0, w: 0, bestAvg: 0, bestHf: 0, t180: 0, last: 0 }); t.name = x.name || t.name; t.p++; if (r.winner === x.pid) t.w++; t.bestAvg = Math.max(t.bestAvg, num(x.avg)); t.bestHf = Math.max(t.bestHf, num(x.hf)); t.t180 += num(x.t180); t.last = Math.max(t.last, ts(r)); }); });
    Object.keys(pairs).forEach(k => { const P = pairs[k]; finish(P.life); finish(P.season); P.names = { [P.a]: names[P.a], [P.b]: names[P.b] }; P.recent = P.form.slice(-formN); });
    return { pairs, players, count: rs.length, names }; }
  // me against one mate, from my side: { p, w, l, legsFor, legsAgainst, avgMe, avgThem, bestHfMe, ... , form:['W','L',...] (newest last), streak:{ who:'me'|'them'|null, n } }
  function record(rows, me, other, opts) {
    me = pidOf(me); other = pidOf(other);
    const B = build(rows, opts), P = B.pairs[key(me, other)]; if (!P) return null; const mine = P.a === me, side = rec => mine ? { p: rec.p, w: rec.wA, l: rec.wB, legsFor: rec.legsA, legsAgainst: rec.legsB, avgMe: rec.avgA, avgThem: rec.avgB, bestAvgMe: rec.bestAvgA, bestAvgThem: rec.bestAvgB, bestHfMe: rec.bestHfA, bestHfThem: rec.bestHfB, t180Me: rec.t180A, t180Them: rec.t180B, coPctMe: rec.coPctA, coPctThem: rec.coPctB, last: rec.last } : { p: rec.p, w: rec.wB, l: rec.wA, legsFor: rec.legsB, legsAgainst: rec.legsA, avgMe: rec.avgB, avgThem: rec.avgA, bestAvgMe: rec.bestAvgB, bestAvgThem: rec.bestAvgA, bestHfMe: rec.bestHfB, bestHfThem: rec.bestHfA, t180Me: rec.t180B, t180Them: rec.t180A, coPctMe: rec.coPctB, coPctThem: rec.coPctA, last: rec.last };
    return { lifetime: side(P.life), season: side(P.season), form: P.recent.map(w => w === me ? 'W' : w ? 'L' : 'D'), streak: { who: P.streak.pid ? (P.streak.pid === me ? 'me' : 'them') : null, n: P.streak.n }, otherName: P.names[other], meName: P.names[me] }; }
  /* ACTIVITY FEED: one event per match plus milestones, newest first. Plain data: Experience writes the words and the look.
     kind: 'result' | 'streak' (3+ in a row over the same mate) | 'first' (first ever meeting) | 'hundredth' style milestones: 'meetN' (5th, 10th, 25th, 50th, 100th meeting) | 'bestAvg' (a new personal best average over 60) | 'ton80' (a 180 or more in the match)
     event: { id, at (ms), kind, pids:[winner?, other], text (plain English, for tests and as a fallback), data } */
  const MEET = { 5: 1, 10: 1, 25: 1, 50: 1, 100: 1 };
  function feed(rows, opts) {
    opts = opts || {}; const rs = clean(rows), ev = [], meet = {}, form = {}, best = {}, limit = Math.max(1, Math.min(200, opts.limit | 0 || 50));
    rs.forEach(r => { const A = r.players[0], B = r.players[1], k = key(A.pid, B.pid), w = r.winner ? (r.winner === A.pid ? A : B) : null, l = w ? (w === A ? B : A) : null, at = ts(r), id = (r.room || 'm') + '@' + (r.created_at || at);
      meet[k] = (meet[k] || 0) + 1; const n = meet[k], F = form[k] || (form[k] = { pid: null, n: 0 });
      if (w) { ev.push({ id: id + ':result', at, kind: 'result', pids: [w.pid, l.pid], text: w.name + ' beat ' + l.name + ' ' + num(w.legs) + '-' + num(l.legs), data: { room: r.room || null, legsW: num(w.legs), legsL: num(l.legs), avgW: num(w.avg), avgL: num(l.avg), hfW: num(w.hf), hfL: num(l.hf) } }); if (F.pid === w.pid) F.n++; else { F.pid = w.pid; F.n = 1; } }
      else { ev.push({ id: id + ':result', at, kind: 'result', pids: [A.pid, B.pid], text: A.name + ' and ' + B.name + ' drew', data: { room: r.room || null } }); F.pid = null; F.n = 0; }
      if (n === 1) ev.push({ id: id + ':first', at, kind: 'first', pids: [A.pid, B.pid], text: A.name + ' v ' + B.name + ': first meeting', data: {} });
      if (MEET[n]) ev.push({ id: id + ':meet', at, kind: 'meetN', pids: [A.pid, B.pid], text: A.name + ' v ' + B.name + ': meeting number ' + n, data: { n } });
      if (F.n >= 3 && w) ev.push({ id: id + ':streak', at, kind: 'streak', pids: [w.pid, l.pid], text: w.name + ' has beaten ' + l.name + ' ' + F.n + ' in a row', data: { n: F.n } });
      r.players.forEach(x => { const a = num(x.avg); if (a >= 60 && a > (best[x.pid] || 0)) { if (best[x.pid]) ev.push({ id: id + ':best:' + x.pid, at, kind: 'bestAvg', pids: [x.pid], text: x.name + ' set a new best average: ' + a.toFixed(1), data: { avg: a, was: best[x.pid] } }); best[x.pid] = a; } if (num(x.t180) >= 1) ev.push({ id: id + ':180:' + x.pid, at, kind: 'ton80', pids: [x.pid], text: x.name + ' hit ' + num(x.t180) + ' x 180', data: { n: num(x.t180) } }); }); });
    return ev.sort((x, y) => y.at - x.at || (x.id < y.id ? -1 : 1)).slice(0, limit); }
  const API = { build, record, feed, clean, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_H2H = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
