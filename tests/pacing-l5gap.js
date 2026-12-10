// Level 5 gap dry run (doc 151): pins the numbers the spec quotes so a later pacing change shows up. Node only.
const path = require('path'); const { out } = require(path.resolve(__dirname, '../tools/pacing-l5gap-150.js')); const f = [];
const g = (n, v) => out.find(x => x.n === n && x.v === v);
if (g('rough', 'base').worst !== 4 || g('rough', 'base').rewarded !== 8) f.push('rough base is 8 rewarded, longest quiet 4: ' + JSON.stringify(g('rough', 'base')));
if (g('rough', 'E').worst !== 2 || g('rough', 'E').extras.join() !== '11,16,20') f.push('rough with the drought consolation: longest quiet 2, cosmetics at 11, 16, 20: ' + JSON.stringify(g('rough', 'E')));
for (const n of ['typical', 'strong']) if (g(n, 'E').extras.length || g(n, 'E').worst > 2) f.push(n + ' never reaches 3 quiet matches, so it is untouched by the drought consolation (the entry refund does not count as a moment, Producer 10 Dec)');
if (g('strong', 'B').extras.length < 6) f.push('variant B (halfway on every level) stacks on strong players, as the doc says');
if (f.length) { console.log('pacing-l5gap FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('pacing-l5gap PASS');
