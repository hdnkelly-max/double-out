// Fresh-career dry run: the first 10 matches with ALL the pacing fixes together (fix 1 prize floor, fix 2 Level 1 at 120 XP, fix 3 shirt on 6/11/16, fix 4 flight when no quick repair, owned-shirt skip).
// Same method as tools/pacing-audit.js (a real career: book + result; real lvNeed from career3.js; real level table). Usage: node tools/pacing-dry-run.js
const A = require('./pacing-audit.js');
const RUNS = [['rough', 'LLLLLLLLLL', {}], ['typical', 'WLWWLWLWLL', {}], ['strong', 'WWWWWWWWWW', {}], ['typical, new home (shed)', 'WLWWLWLWLL', { noRepair: true, perf: 'typical' }]];
const out = RUNS.map(([name, seq, opt]) => { const key = opt.perf || name; const saved = A.PERF[name]; if (!saved) A.PERF[name] = A.PERF[key]; const a = A.play(name, seq, 'after', opt), b = A.play(name, seq, 'before', {}); return { name, seq, a, b }; });
if (require.main === module) out.forEach(o => { console.log('\n### ' + o.name + ' (' + o.seq + ')   dead run before > after: ' + o.b.worstDeadRun + ' > ' + o.a.worstDeadRun);
  console.log('| Match | Result | XP | Level (XP in level) | Bank | What the player gets |\n|---|---|---|---|---|---|');
  o.a.rows.forEach(r => console.log('| ' + r.m + ' | ' + r.round + ' ' + (r.r === 'W' ? 'win' : 'loss') + ' | +' + r.gain + ' | ' + r.lv + ' (' + r.xpIn + '/' + r.need + ') | $' + r.bank + ' | ' + [r.ups.length ? r.ups.join('; ') : '', r.fin ? 'night over: ' + r.fin + ' +$' + r.prize + ' (net ' + (r.net >= 0 ? '+' : '-') + '$' + Math.abs(r.net) + ')' : '', r.extra > 0 ? 'PROMOTION +$' + r.extra : ''].filter(Boolean).join(' · ') + ' |')); });
module.exports = { out };
