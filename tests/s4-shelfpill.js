// Shelf pills: the pill and Buy text show the TRUE slots the next style adds, read off the ladder 3,5,7,9,11,13,15. Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const TV = require(path.join(dir, 'tc/s4tview.js'));
const want = [2, 2, 2, 2, 2, 2];   // doc 132: even steps 3,5,7,9,11,13,15: every stage adds 2
want.forEach((w, n) => { const g = TV.shelfSlots(n + 1) - TV.shelfSlots(n); if (g !== w) f.push('ladder gain at ups ' + n + ': want +' + w + ' got +' + g); });
const src = fs.readFileSync(path.join(dir, 'tc/s4homeslots.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
if (/'\+1 \\u00b7|'\+1 · '/.test(src)) f.push('hard-coded +1 pill is back');
if (!/'Look \\u00b7 '/.test(src) || /style only/i.test(src)) f.push('a lower look must say Look, not style only');
if (!/shelfKind\(it\)/.test(src) || !/shelfPill\(it\)/.test(src) || !/BUY UPGRADE/.test(src)) f.push('pill/button must come from shelfKind');
if (!/shelfCapAt\(shelfN\(\) \+ 1\) - shelfCapAt\(shelfN\(\)\)/.test(src)) f.push('gain must be next ladder step minus current');
if (/shelffull|shelfFull/.test(src)) f.push('the full-wall state is gone (15 is the top stage)');
if (f.length) { console.log('s4-shelfpill FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-shelfpill PASS');
