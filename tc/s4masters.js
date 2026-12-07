/* TOPS Masters: recurring four-player friends league (Career, 8 Dec; doc 139 section 2).
   Pure state machine. No saves, no throwing, no network. Results arrive as plain objects; the table is always derived from fixtures, never stored.
   masters = { id, season, state:'signup'|'league'|'playoffs'|'final'|'done', players:[pid x4], names:{pid:name}, cfg:{format,legs}, fixtures:[...], playoffs:[...], final:{...}|null, champion:pid|null }
   fixture = { id, round, a, b, state:'open'|'played', room, winner, legs:[a,b], playedAt } */
(function (root) {
  'use strict';
  const POINTS_WIN = 2;
  const create = (id, season, players, opts) => {
    opts = opts || {}; const ps = Array.from(new Set((players || []).filter(Boolean)));
    return { id: String(id), season: season | 0, state: ps.length === 4 ? 'league' : 'signup', players: ps.slice(0, 4), names: Object.assign({}, opts.names), cfg: { format: opts.format || '501 bo3', legs: opts.legs || 2 }, fixtures: ps.length === 4 ? fixtures(ps) : [], playoffs: [], final: null, champion: null }; };
  // round robin, every pair twice (second half reverses A and B): 12 fixtures in 6 rounds
  function fixtures(ps) {
    const [a, b, c, d] = ps, rounds = [[[a, b], [c, d]], [[a, c], [b, d]], [[a, d], [b, c]]], out = []; let n = 0;
    [0, 1].forEach(half => rounds.forEach((rd, i) => rd.forEach(m => { out.push({ id: 'f' + (++n), round: half * 3 + i + 1, a: half ? m[1] : m[0], b: half ? m[0] : m[1], state: 'open', room: null, winner: null, legs: [0, 0], playedAt: null }); }))); return out; }
  const played = m => m.fixtures.filter(f => f.state === 'played' && f.winner);
  // the table: points, played, wins, legs for and against, tiebreak by legs diff, legs for, then head-to-head, then pid (stable)
  function table(m) {
    const t = {}; m.players.forEach(p => { t[p] = { pid: p, name: (m.names || {})[p] || p, p: 0, w: 0, l: 0, pts: 0, lf: 0, la: 0, ld: 0 }; });
    played(m).forEach(f => { const A = t[f.a], B = t[f.b]; if (!A || !B) return; A.p++; B.p++; A.lf += f.legs[0]; A.la += f.legs[1]; B.lf += f.legs[1]; B.la += f.legs[0]; const W = f.winner === f.a ? A : B, L = W === A ? B : A; W.w++; W.pts += POINTS_WIN; L.l++; });
    const h2h = (x, y) => played(m).reduce((s, f) => (f.a === x && f.b === y) || (f.a === y && f.b === x) ? s + (f.winner === x ? 1 : f.winner === y ? -1 : 0) : s, 0);
    const rows = Object.keys(t).map(k => { t[k].ld = t[k].lf - t[k].la; return t[k]; });
    rows.sort((x, y) => y.pts - x.pts || y.ld - x.ld || y.lf - x.lf || h2h(y.pid, x.pid) || (x.pid < y.pid ? -1 : 1)); rows.forEach((r, i) => { r.pos = i + 1; }); return rows; }
  // record a result for a fixture; returns the new masters (input never mutated). A fixture is played once: a repeat of the same result is a no-op, a different result for a played fixture is refused.
  function report(m, fid, winner, legs, room, at) {
    const f = m.fixtures.find(x => x.id === fid); if (!f) return { ok: false, why: 'No such fixture' };
    if (winner !== f.a && winner !== f.b) return { ok: false, why: 'Winner is not in this fixture' };
    const L = Array.isArray(legs) && legs.length === 2 ? [Math.max(0, legs[0] | 0), Math.max(0, legs[1] | 0)] : null; if (!L) return { ok: false, why: 'Legs needed' };
    if ((winner === f.a && L[0] <= L[1]) || (winner === f.b && L[1] <= L[0])) return { ok: false, why: 'Winner must have more legs' };
    if (f.state === 'played') return f.winner === winner && f.legs[0] === L[0] && f.legs[1] === L[1] ? { ok: true, already: true, masters: m } : { ok: false, why: 'Already played' };
    const n = JSON.parse(JSON.stringify(m)); const g = n.fixtures.find(x => x.id === fid); g.state = 'played'; g.winner = winner; g.legs = L; g.room = room || null; g.playedAt = at || null;
    return { ok: true, masters: advance(n) }; }
  // state moves forward only: league -> playoffs (third-place and final set from the table) -> final -> done
  function advance(m) {
    if (m.state === 'league' && m.fixtures.every(f => f.state === 'played')) { const t = table(m); m.state = 'final'; m.final = { a: t[0].pid, b: t[1].pid, room: null, winner: null }; m.playoffs = [{ id: 'p3', a: t[2].pid, b: t[3].pid, winner: null }]; }
    return m; }
  function reportFinal(m, winner, room) {
    if (m.state !== 'final' || !m.final) return { ok: false, why: 'Not at the final' }; if (winner !== m.final.a && winner !== m.final.b) return { ok: false, why: 'Winner is not in the final' };
    const n = JSON.parse(JSON.stringify(m)); n.final.winner = winner; n.final.room = room || null; n.champion = winner; n.state = 'done'; return { ok: true, masters: n }; }
  function reportThird(m, winner) { const p = m.playoffs && m.playoffs[0]; if (!p || (winner !== p.a && winner !== p.b)) return { ok: false, why: 'Bad third-place result' }; const n = JSON.parse(JSON.stringify(m)); n.playoffs[0].winner = winner; return { ok: true, masters: n }; }
  const nextFor = (m, pid) => { if (m.state === 'league') return m.fixtures.find(f => f.state === 'open' && (f.a === pid || f.b === pid)) || null; if (m.state === 'final' && m.final && (m.final.a === pid || m.final.b === pid)) return { id: 'final', a: m.final.a, b: m.final.b, state: 'open' }; return null; };
  // ChatGPT review (8 Dec): a player who does not turn up forfeits. The other player gets the win 2-0 (best of 3), flagged forfeit, same rules as a played fixture (immutable once set).
  function forfeit(m, fid, absent, at) {
    const f = m.fixtures.find(x => x.id === fid); if (!f) return { ok: false, why: 'No such fixture' }; if (absent !== f.a && absent !== f.b) return { ok: false, why: 'Absent player is not in this fixture' };
    const win = absent === f.a ? f.b : f.a, legs = win === f.a ? [2, 0] : [0, 2], r = report(m, fid, win, legs, null, at); if (!r.ok || r.already) return r;
    r.masters.fixtures.find(x => x.id === fid).forfeit = true; return r; }
  // season end: a Masters that is not finished is closed with NO champion and NO trophy. Nothing carries over; the archive may record that it was not finished.
  function close(m) { if (!m) return null; const n = JSON.parse(JSON.stringify(m)); if (n.state !== 'done') { n.state = 'abandoned'; n.champion = null; } return n; }
  // the trophy for this season only: earned, never sold. Shown in the winner's home while the season runs, archived at season end.
  const trophy = m => m && m.state === 'done' && m.champion ? { id: 'masters_' + m.season, pid: m.champion, season: m.season, earnedOnly: true } : null;
  const API = { create, fixtures, table, report, reportFinal, reportThird, forfeit, close, nextFor, trophy, POINTS_WIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_MASTERS = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
