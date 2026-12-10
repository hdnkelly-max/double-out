// Doc 151 (Career, 10 Dec): the Level 5 gap. Adds a one-time "halfway" cosmetic to the shipped rules (Option X + pacing fixes) and measures it.
// Variants: base (shipped), A = halfway through Level 4 only, B = halfway through every level that costs 200+ XP (Levels 4+), C = halfway through Level 4 AND Level 5 (rough player's next hole), D = thirds of Level 4 (two cosmetics).
const A = require('./pacing-audit.js'); const N = 20, rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
const PROF = [['rough', rep('L', N)], ['typical', rep('WLWWLWLWLL', N)], ['strong', rep('W', N)]];
const VAR = { base: () => [], A: lv => lv === 4 ? [1 / 2] : [], B: lv => A.lvNeedNew(lv) >= 200 ? [1 / 2] : [], C: lv => lv === 4 || lv === 5 ? [1 / 2] : [], D: lv => lv === 4 ? [1 / 3, 2 / 3] : [] };
function run(name, seq, pick) { const o = A.play(name, seq, 'after', {}); let lv = 1; const done = new Set(), marks = [];
  o.rows.forEach(r => { const need = A.lvNeedNew(r.lv), before = r.lv === lv ? r.xpIn - r.gain : 0; let hit = false;   // a level reached this match starts its XP at the carry-over
    pick(r.lv).forEach(f => { const k = r.lv + ':' + f; if (!done.has(k) && r.xpIn >= need * f && before < need * f) { done.add(k); hit = true; } });
    lv = r.lv; marks.push({ m: r.m, level: !!r.ups.length || !!r.reward, hit }); });
  let run = 0, worst = 0, rewarded = 0; marks.forEach(x => { if (x.level || x.hit) { rewarded++; run = 0; } else { run++; worst = Math.max(worst, run); } });
  return { rewarded, worst, extras: marks.filter(x => x.hit).map(x => x.m), quiet: marks.filter(x => !(x.level || x.hit)).map(x => x.m) }; }
const out = []; PROF.forEach(([n, q]) => Object.keys(VAR).forEach(v => { const r = run(n, q, VAR[v]); out.push({ n, v, ...r }); }));
// E = drought consolation: the 3rd quiet match in a row pays one small cosmetic (a flight colour), at most 3 per career; any reward resets the count.
function runE(name, seq, cap) { const o = A.play(name, seq, 'after', {}); let q = 0, given = 0; const marks = [];
  o.rows.forEach(r => { const lvl = r.ups.some(u => !/^L\d+: $/.test(u)) || r.net > 5;   /* Producer 10 Dec: the first-5-events entry refund (+$5 over the entry) is money back, not a moment, so it does not reset the quiet count */ let hit = false; if (lvl) q = 0; else { q++; if (q >= 3 && given < cap) { hit = true; given++; q = 0; } } marks.push({ m: r.m, level: lvl, hit }); });
  let run = 0, worst = 0, rewarded = 0; marks.forEach(x => { if (x.level || x.hit) { rewarded++; run = 0; } else { run++; worst = Math.max(worst, run); } });
  return { rewarded, worst, extras: marks.filter(x => x.hit).map(x => x.m), quiet: marks.filter(x => !(x.level || x.hit)).map(x => x.m) }; }
PROF.forEach(([n, q]) => out.push(Object.assign({ n, v: 'E' }, runE(n, q, 3))));
if (require.main === module) { console.log('| Player | Variant | Rewarded of 20 | Longest quiet run | Halfway cosmetic at match | Quiet matches |\n|---|---|---|---|---|---|'); out.forEach(r => console.log('| ' + r.n + ' | ' + r.v + ' | ' + r.rewarded + ' | ' + r.worst + ' | ' + (r.extras.join(', ') || '-') + ' | ' + (r.quiet.join(', ') || 'none') + ' |')); }
module.exports = { out };
