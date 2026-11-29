// Hayden 30 Nov (Producer 10:12): no Killer and no Cricket in Season 4, 501 only (pairs and sets of 501 are fine). The code stays, inert.
//  every level, ?s4=1 rules, two years of weeks: every event on the calendar is x01 (legs / sets / pairs); the Pub's own nights are 501;
//  the two pub nights are in no level's event list (so no cost, budget or reserve reads them); eventOf still finds them for an old save
// usage: node tests/s4-no-killer-cricket.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const C = require(path.join(dir, 'tc/circuit.js')); const fail = [];
C.setS4(true); const seen = new Set();
for (let lv = 0; lv < C.LEVELS.length; lv++) for (let w = 1; w <= 104; w++) { const c = C.newCareer({ level: lv, week: w, bank: 1e6, card: lv >= 5 }); C.calendar(c).forEach(e => { const k = e.format ? e.format.kind : 'x01'; seen.add(e.id); if (k !== 'x01') fail.push(`${e.id} week ${w}: ${k}`); }); }
if (seen.has('pub_killer') || seen.has('pub_cricket')) fail.push('a Killer / Cricket night is on a calendar');
if (!seen.has('pub_night') || !seen.has('kauri_cup')) fail.push('the Pub keeps its 501 nights ' + [...seen].filter(x => /^pub|kauri/.test(x)));
C.LEVELS.forEach(L => L.events.forEach(e => { if (e.format && /killer|cricket/.test(e.format.kind)) fail.push('in ' + L.id + ': ' + e.id); }));
['pub_killer', 'pub_cricket'].forEach(id => { const e = C.eventOf(id); if (!e || e.level !== 0 || !e.off) fail.push('eventOf(' + id + ') for an old save ' + JSON.stringify(e)); });
console.log(fail.length ? 'FAIL\n- ' + fail.slice(0, 10).join('\n- ') : 'PASS: no Killer or Cricket on any Season 4 calendar (every level, 104 weeks, 501 only); the Pub keeps its 501 nights; the old events resolve for an old save');
process.exit(fail.length ? 1 : 0);
