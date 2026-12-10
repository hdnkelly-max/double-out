// Day-2 return row dry run (Career, 10 Dec): what the "Next up" row says after each of the first 20 matches, for the rough, typical and strong player (the pacing-audit rules).
const A = require('./pacing-audit.js'), R = require('../tc/s4return.js'), C = require('../tc/circuit.js'), L = require('../tc/levelrewards.js');
const rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n), N = 20; const PROF = [['rough', rep('L', N)], ['typical', rep('WLWWLWLWLL', N)], ['strong', rep('W', N)]];
function table(name, seq) { const o = A.play(name, seq, 'after', {}); return o.rows.map(r => { const career = { tier: 0, wins: 1, circuit: { level: 0, week: Math.min(r.m + 1, 8), bank: 100, history: [{ id: 'pub_night' }] }, v3: { lv: r.lv, xp: r.xpIn } }; const v = R.view(career, { circuit: C, lvrew: L }); return { m: r.m, lv: r.lv, level: v.level && v.level.text, next: v.next && v.next.text, away: v.next ? v.next.lv - r.lv : null, show: v.show }; }); }
const out = PROF.map(([n, s]) => ({ n, rows: table(n, s) }));
if (require.main === module) out.forEach(p => { console.log('\n## ' + p.n); console.log('| After match | Level line | Next unlock | Levels away |\n|---|---|---|---|'); p.rows.filter(r => [1, 2, 3, 5, 8, 10, 13, 20].includes(r.m)).forEach(r => console.log('| ' + r.m + ' | ' + r.level + ' | ' + r.next + ' | ' + r.away + ' |')); });
module.exports = { out };
