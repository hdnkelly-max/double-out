// Money tab (doc 133 pass 4): smaller balance, spendable + entry reserve from the SAME spendable() Customise uses, last 3 transactions + View History. Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const js = fs.readFileSync(path.join(dir, 'rb/s4hub.js'), 'utf8'), css = fs.readFileSync(path.join(dir, 'rb/s4hub.css'), 'utf8');
const m = css.match(/\.s4h-huge\{[^}]*font:400 (\d+)px/); if (!m || +m[1] > 40 || +m[1] < 36) f.push('balance size ' + (m && m[1]));
if (!/HI\.spendable\(window\.career\(\)\)/.test(js)) f.push('Money must read TOPS_HOMEITEMS.spendable (same as Customise)');
if (!/Kept for entries/.test(js) || !/Spendable/.test(js)) f.push('spendable and reserve labels');
if (!/i > 2 \? ' class="more"'/.test(js) || !/View history \(/.test(js) || !/s4h-tl li\.more\{display:none\}/.test(css)) f.push('last 3 + View history');
if (/font:400 9\dpx/.test(css.match(/\.s4h-huge\{[^}]*\}/)[0])) f.push('old 92px balance');
if (f.length) { console.log('s4-money FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-money PASS');
