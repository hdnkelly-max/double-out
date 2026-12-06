// Shelf pills: the pill and Buy text show the TRUE slots the next style adds, read off the ladder 3,4,7,8,9,11,11. Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const TV = require(path.join(dir, 'tc/s4tview.js'));
const want = [1, 3, 1, 1, 2, 0];
want.forEach((w, n) => { const g = TV.shelfSlots(n + 1) - TV.shelfSlots(n); if (g !== w) f.push('ladder gain at ups ' + n + ': want +' + w + ' got +' + g); });
const src = fs.readFileSync(path.join(dir, 'tc/s4homeslots.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
if (/'\+1 \\u00b7|'\+1 · '/.test(src)) f.push('hard-coded +1 pill is back');
if (!/style only/.test(src) || /'Look'/.test(src)) f.push('prestige step must say style only');
if (!/shelfGain\(\) > 0/.test(src) || !/shelfPill\(it\)/.test(src)) f.push('pill/button must come from shelfGain');
if (!/shelfCapAt\(shelfN\(\) \+ 1\) - shelfCapAt\(shelfN\(\)\)/.test(src)) f.push('gain must be next ladder step minus current');
if (f.length) { console.log('s4-shelfpill FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-shelfpill PASS');
