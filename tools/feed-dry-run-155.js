// Fixture and pins feed dry run (Career, 10 Dec; doc 155): a real Circuit career for the first 20 matches (rough, typical, strong), the feed read before every match.
// usage: node tools/feed-dry-run-155.js   (module: { run, PROFILES })
const F = require('../tc/s4feed.js'), C = require('../tc/circuit.js');
const NAMES = ['Big Mal', 'Shazza', 'Dave Hurring', 'Pete the Plumber', 'Kev Marsh', 'Lisa Tane'];
const oppName = c => NAMES[((c.week | 0) * 3 + ((c.live && c.live.round) | 0) * 5) % NAMES.length];
const rnd = seed => { let x = seed >>> 0; return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296; };
const PROFILES = { rough: .25, typical: .55, strong: .85 };
function run(name, pWin, N) { N = N || 20; const r = rnd(name.length * 7919 + 13), c = C.newCareer(); const rows = []; let m = 0, guard = 0, barrel = 'assassin';
  const troph = [], T = [{ id: 'club_night', n: 'Kauri Arms Pub League', img: 'tr_club_night' }, { id: 'club_champs', n: 'RSA Club Singles', img: 'tr_club_champs' }];
  const BARRELS = [{ id: 'assassin', n: 'Harrows Club Brass 22g', brand: 'Harrows' }];
  while (m < N && guard++ < 400) { const cal = C.calendar(c).filter(e => !e.invite);
    if (!cal.length) { c.week++; continue; }
    const before = F.fixtures({ circuit: c }, { circuit: C, oppName }); const e = cal.filter(x => x.canAfford).sort((a, b) => a.cost - b.cost)[0];
    if (!e) { c.bank += 20; continue; }   // broke: the recovery top-up stands in for the game's own recovery offer
    const b = C.book(c, e.id); if (!b.ok) { c.bank += 20; continue; }
    while (c.live && m < N + 8) { const f = F.fixtures({ circuit: c }, { circuit: C, oppName }); const won = r() < pWin; m++;
      rows.push({ m, ev: f.live.name, venue: f.live.venue.name, round: f.live.opponent.roundName, opp: f.live.opponent.name, avg: f.live.opponent.avg, prize: f.live.stakes.winnerPrize, xpWin: f.live.stakes.xp.ifWin, pts: f.live.stakes.winnerPoints, ladder: f.live.stakes.ladder && f.live.stakes.ladder.have + '/' + f.live.stakes.ladder.need, board: before.board.length, last: f.last ? f.last.finName : '-', f });
      const res = C.result(c, won); if (res && res.done) break; }
    if (c.history.length && (c.history[c.history.length - 1].fin === 'W')) troph.push({ id: 'club_night', wins: [{ at: 1000 + c.week, venue: 'Kauri Arms league night', k: 'ev:x:' + c.week }] });
  }
  const p = F.pins({ circuit: c }, { circuit: C, troph, trophies: T, barrels: BARRELS, barrelId: barrel });
  return { rows, pins: p, final: F.fixtures({ circuit: c }, { circuit: C, oppName }), c }; }
const out = Object.keys(PROFILES).map(n => Object.assign({ n }, run(n, PROFILES[n])));
if (require.main === module) out.forEach(o => { console.log('\n## ' + o.n); console.log('| Match | Event | Venue | Round | Opponent | Avg | Win prize | XP win | Pts | Ladder | Last |\n|---|---|---|---|---|---|---|---|---|---|---|');
  o.rows.filter(r => [1, 2, 3, 5, 8, 10, 13, 17, 20].includes(r.m)).forEach(r => console.log(`| ${r.m} | ${r.ev} | ${r.venue} | ${r.round} | ${r.opp} | ${r.avg} | $${r.prize} | ${r.xpWin} | +${r.pts} | ${r.ladder} | ${r.last} |`)); console.log('pins:', JSON.stringify(o.pins)); });
module.exports = { run, out, PROFILES, oppName };
