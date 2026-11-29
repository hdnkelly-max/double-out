// The S4 group stage in the harnesses (tools/pacesim.js, tools/tabsim.js): the same group table as the page (tc/formats.js group,
// groupResult, groupTable; tc/s4groups.js), not the Circuit's "2 wins of 3" fallback (ChatGPT P2, groups r1).
// - The group: you and three others at the round's field average +2 / 0 / -2 by seed (as tc/s4groups.js), first to ceil(bestOf / 2).
// - Your game: your fixture this round, legs as the harness plays them. Their game: the round's other fixture, played by the harness's
//   own leg model from the two averages.
// - After your third game the table's verdict goes to the Circuit as lv.gThrough (tc/circuit.js reads it before the third result).
const path = require('path');
const F = require(path.join(__dirname, '..', 'tc', 'formats.js'));
const inGroup = (E, c) => !!(c.live && c.live.rounds[c.live.round] === 'G' && E.isS4 && E.isS4());
// before your game: the group (made on the first game) and this round's opponent average, or null outside a group
function opp(E, c, o) {
  if (!inGroup(E, c)) return null; const lv = c.live;
  if (!lv._hg) { const legs = Math.ceil((o.legs || 3) / 2); lv._hg = { avgs: [null, o.avg + 2, o.avg, o.avg - 2], legs, g: F.group({ players: ['you', 'A', 'B', 'C'], advance: 2, legs }) }; }
  const G = lv._hg, rd = G.g.rounds[G.g.round], fx = rd && rd.find(([a, b]) => a === 0 || b === 0); if (!fx) return null;
  G.oi = fx[0] === 0 ? fx[1] : fx[0]; return { avg: G.avgs[G.oi], legs: G.legs }; }
// after your game, before E.result: your score and the other fixture into the table; after the third, the verdict
function record(E, c, w, l, legOf) {
  if (!inGroup(E, c) || !c.live._hg) return; const G = c.live._hg, rd = G.g.rounds[G.g.round];
  F.groupResult(G.g, 0, G.oi, w, l);
  rd.forEach(([a, b]) => { if (a === 0 || b === 0) return; let x = 0, y = 0; while (x < G.legs && y < G.legs) { if (legOf(G.avgs[a], G.avgs[b])) x++; else y++; } F.groupResult(G.g, a, b, x, y); });
  if (G.g.round >= G.g.rounds.length) { const t = F.groupTable(G.g); c.live.gThrough = t.findIndex(r => r.i === 0) < 2; G.stat = { wins: G.g.results.filter(q => (q.a === 0 && q.la > q.lb) || (q.b === 0 && q.lb > q.la)).length, through: c.live.gThrough }; } }
module.exports = { opp, record, inGroup };
