// Doc 148 (Producer 9 Dec): matches 1 to 20 on the shipped rules (Option X + pacing fixes + owned-colour skip), rough / typical / strong, in the default shack and in a new home (shed: no quick repair, so Level 4/9/14 give a flight colour with a why line).
const A = require('./pacing-audit.js');
const N = 20, rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
const PROF = [['rough', rep('L', N)], ['typical', rep('WLWWLWLWLL', N)], ['strong', rep('W', N)]];
const rows = []; PROF.forEach(([n, q]) => [['shack', false], ['shed', true]].forEach(([h, nr]) => rows.push({ n, h, o: A.play(n, q, 'after', { noRepair: nr }) })));
if (require.main === module) {
  console.log('| Player | Home | Quiet matches | Longest quiet run | Rewarded of 20 | Level at 5, 10, 15, 20 | Bank at 20 |\n|---|---|---|---|---|---|---|');
  rows.forEach(({ n, h, o }) => console.log('| ' + n + ' | ' + h + ' | ' + (o.rows.filter(r => !r.reward).map(r => r.m).join(', ') || 'none') + ' | ' + o.worstDeadRun + ' | ' + o.rows.filter(r => r.reward).length + ' | ' + [5, 10, 15, 20].map(m => o.rows[m - 1].lv).join(', ') + ' | $' + o.rows[N - 1].bank + ' |'));
  rows.filter(r => r.h === 'shed').forEach(({ n, o }) => console.log('\n#### ' + n + ' in a shed: level-ups\n' + o.rows.filter(r => r.ups.length).map(r => 'm' + r.m + ' ' + r.ups.join(' | ')).join('\n')));
}
module.exports = { rows };
