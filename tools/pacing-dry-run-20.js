// 20-match dry run (Producer 9 Dec): does Option X (Levels 1, 2, 3 cost 120, 160, 190) just move the drought later? Three rule sets, same result strings, real code.
//   before = the rules before any pacing fix;  prev = fixes 1 to 4 with Level 1 at 120 and Levels 2, 3 at 202, 230 (b4405a05);  X = the shipped rules (lvNeed read from career3.js)
const A = require('./pacing-audit.js');
const prevNeed = L => L === 1 ? 120 : A.lvNeedOld(L);
const N = 20, rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
const PROF = [['rough', rep('L', N)], ['typical', rep('WLWWLWLWLL', N)], ['strong', rep('W', N)]];
const sets = { before: (n, q) => A.play(n, q, 'before', {}), prev: (n, q) => A.play(n, q, 'after', { need: prevNeed }), X: (n, q) => A.play(n, q, 'after', {}) };
const quiet = o => o.rows.filter(r => !r.reward).map(r => r.m);
const longest = o => o.worstDeadRun;
const out = PROF.map(([name, seq]) => ({ name, seq, r: Object.fromEntries(Object.keys(sets).map(k => [k, sets[k](name, seq)])) }));
if (require.main === module) {
  console.log('| Player | Rules | Quiet matches (no level-up, no cash above entry) | Longest quiet run | Rewarded matches of 20 | Level at match 5, 10, 15, 20 | Bank at 20 |\n|---|---|---|---|---|---|---|');
  out.forEach(o => Object.keys(o.r).forEach(k => { const x = o.r[k]; console.log('| ' + o.name + ' | ' + k + ' | ' + (quiet(x).join(', ') || 'none') + ' | ' + longest(x) + ' | ' + x.rows.filter(r => r.reward).length + ' | ' + [5, 10, 15, 20].map(m => x.rows[m - 1].lv).join(', ') + ' | $' + x.rows[N - 1].bank + ' |'); }));
  out.forEach(o => { console.log('\n#### ' + o.name + ' under Option X: match by match (level-ups only)'); console.log(o.r.X.rows.filter(r => r.ups.length).map(r => 'm' + r.m + ' ' + r.ups.join(' | ')).join('\n')); });
}
module.exports = { out, quiet };
