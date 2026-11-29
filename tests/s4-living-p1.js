// The living circuit's data fixes from Experience's real-data run (wip/s4/living-circuit/HANDOFF.md "Career: what the real data exposed").
//  P1 emerging rival: 2+ big meetings (a final, a semi, a last-leg decider) across levels, not one of the three, the strongest; becomes a
//     nemesis when that rule is met (one kind per opponent); pairs / killer never count
//  P1 a World Championship title is gold, with the "Furthest at the Worlds" record
//  P1 an edition never repeats an angle: one result story per opponent, one "best night" (the best), no repeated headline
//  P2 0-value records hidden; pairs headlines take the plural verb; rival last5 rows carry the week and round; stories carry the level
// usage: node tests/s4-living-p1.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const L = require(path.join(dir, 'tc/living.js')); const fail = []; const ok = (c, m, d) => { if (!c) fail.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 400) : '')); };
const k = { mlog: [] }; let i = 0;
const m = (wk, lvl, ev, rd, opp, won, lg, x) => L.logMatch(k, Object.assign({ mid: 'm' + (i++), wk, ev, evn: ev, lvl, rd, opp, won, lg, ma: 50, oa: 50, fmt: 'x01' }, x || {}));
// a climb: Pub weeks 1-2, Club weeks 3-4, Opens 5-6. Tama: a Pub semi (week 1) and a Club decider (week 4) -> emerging, across levels
m(1, 0, 'Pub Cup', 'QF', 'Shazza', 1, [2, 0]); m(1, 0, 'Pub Cup', 'SF', 'Tama Reti', 1, [2, 1]); m(1, 0, 'Pub Cup', 'F', 'Big Mal', 0, [1, 2]);
m(2, 0, 'Pub Cup', 'QF', 'Pete', 1, [2, 0]);
m(3, 1, 'Club Champs', 'L16', 'Ana', 1, [3, 0]);
let rv = L.updateRivals(null, k.mlog); ok(!rv.emerging, 'one big meeting each: nobody emerging yet', rv.emerging);
m(4, 1, 'Club Champs', 'QF', 'Tama Reti', 0, [2, 3]);
rv = L.updateRivals(rv, k.mlog);
ok(rv.emerging && rv.emerging.oppId === 'Tama Reti' && rv.emerging.big === 2 && rv.emerging.since.week === 1 && rv.emerging.since.event === 'Pub Cup', 'Tama emerges from 2 big meetings across two levels, since the first one', rv.emerging);
ok(rv.emerging && rv.emerging.last5[0].wk === 4 && rv.emerging.last5[0].rd === 'QF' && rv.emerging.last5[1].wk === 1 && rv.emerging.last5[1].rd === 'SF', 'last5 rows carry the week and round', rv.emerging && rv.emerging.last5);
ok(!rv.nemesis && !rv.banker && !rv.shadow, 'the three kinds keep their rules', rv);
ok(L.rivalOf(rv, 'Tama Reti') && L.rivalOf(rv, 'Tama Reti').kind === 'emerging', 'rivalOf finds an emerging rival');
const sl = L.sledgeFor(rv.emerging, k.mlog); ok(sl && sl.text && sl.who === 'Tama Reti', 'an emerging rival has walk-on lines', sl);
// pairs and killer never count
const kp = { mlog: [] }; [['SF', [2, 1]], ['F', [1, 2]], ['QF', [2, 1]]].forEach(([rd, lg], j) => L.logMatch(kp, { mid: 'p' + j, wk: j + 1, ev: 'Pairs', evn: 'Pairs', lvl: 0, rd, opp: 'A & B', won: 1, lg, fmt: 'pairs', mate: 'Tama' }));
ok(!L.updateRivals(null, kp.mlog).emerging, 'pairs nights never make a rival');
// Tama goes on to lead by 2 in 4 meetings: a nemesis, and no longer "emerging" (one kind per opponent)
m(5, 2, 'Opens', 'L16', 'Tama Reti', 0, [1, 3]); m(6, 2, 'Opens', 'L16', 'Tama Reti', 0, [0, 3]);
rv = L.updateRivals(rv, k.mlog); ok(rv.nemesis && rv.nemesis.oppId === 'Tama Reti' && !(rv.emerging && rv.emerging.oppId === 'Tama Reti'), 'emerging -> nemesis, one kind per opponent', rv);
// the draw: the living circuit only reads the log (pure: same input, same output; the input untouched)
const snap = JSON.stringify(k.mlog); L.updateRivals(null, k.mlog); L.buildEdition(k, 1, { name: 'Hayden' }); ok(JSON.stringify(k.mlog) === snap, 'reading never changes the log');

// P1 dedupe: week 13 had the same loss twice and two "best night yet"
const kd = { mlog: [] }; let j = 0; const d = (wk, rd, opp, won, ma, x) => L.logMatch(kd, Object.assign({ mid: 'd' + (j++), wk, ev: 'northland', evn: 'Northland Open', lvl: 2, rd, opp, won, lg: won ? [3, 1] : [1, 3], ma, oa: 50, fmt: 'x01' }, x || {}));
d(10, 'L64', 'Joe', 1, 50); d(10, 'L32', 'Ann', 1, 51); d(11, 'L64', 'Sam', 1, 52);
d(13, 'G', 'Kev Smith', 0, 59.2, { oa: 60 }); d(13, 'G', 'Kev Smith', 0, 59.6, { oa: 61 }); d(13, 'G', 'Rua', 1, 55);
const ed = L.buildEdition(kd, 13, { name: 'Hayden' }); const all = [ed.lead].concat(ed.stories);
const heads = all.map(s => s.headline); ok(new Set(heads.map(h => h.toLowerCase())).size === heads.length, 'no repeated headline', heads);
ok(all.filter(s => s.sub === 'record' && /59\.[26]/.test(s.headline + s.standfirst)).length === 1 && all.some(s => /59\.6/.test(s.headline + s.standfirst)), 'one best night, the best (59.6)', heads);
ok(all.filter(s => s.players && s.players[1] === 'Kev Smith').length === 1, 'one story per opponent', all.map(s => [s.sub, s.players]));
ok(all.every(s => s.src && s.src.lvl === 2), 'stories carry the level (for the venue photo)', all.map(s => s.src));
// P2 pairs verb
const kq = { mlog: [] }; L.logMatch(kq, { mid: 'q', wk: 2, ev: 'pairs', evn: 'The Kauri Pairs', lvl: 0, rd: 'F', opp: 'Big Mal & Pete', won: 1, lg: [3, 1], ma: 50, oa: 45, fmt: 'pairs', mate: 'Tama' });
let pairsH = []; for (let w = 0; w < 6; w++) { kq.mlog[0].wk = w + 2; const e = L.buildEdition(kq, w + 2, { name: 'Hayden' }); pairsH.push(e.lead.headline); }
ok(pairsH.every(h => !/Hayden and Tama (lifts|wins|takes|books|sees|gets) /.test(h)), 'pairs headlines take the plural verb', pairsH);
// P1 world champion gold + P2 0-value records hidden
const hof = L.hallOfFame([{ who: 'David', season: 2, tier: 6, title: 'World Championship', best_leg: 12, matches: 40, t180: 0 }, { who: 'David', season: 3, tier: 6, title: 'World Championship', best_leg: 11, matches: 69, t180: 0 },
  { who: 'Leemus', season: 1, tier: 3, title: '', best_leg: 21, matches: 40, t180: 0 }], { name: 'Hayden', current: 4, seasons: [] });
const dv = hof.mates.find(x => x.name === 'David');
ok(dv && dv.earned === 'gold', 'a World Championship title is gold', dv);
ok(hof.records.some(r => r.key === 'worlds' && r.holder === 'David' && r.value === 'Winner' && r.season === 2), 'Furthest at the Worlds: David, Winner, first in Season 2', hof.records);
ok(!hof.records.some(r => r.key === 'n180'), 'a record of 0 180s is hidden', hof.records);
console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: emerging rival (2 big meetings, across levels, since the first, last5 week + round, sledges, never pairs, moves up to nemesis, read-only); editions without repeats (one per opponent, one best night = the best, no repeated headline, level on each story); pairs verbs; World Championship = gold + Worlds record; 0 records hidden');
process.exit(fail.length ? 1 : 0);
