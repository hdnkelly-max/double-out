// Release 8b coexistence (faces staged default OFF), node only (no browser): the built page carries each rel8 module exactly once, page0 lists each token once in order, and each kill
// switch restores the old behaviour at source level. usage: node tests/s4-rel8.js [dir]   (builds the page itself when index.html is missing)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
if (!fs.existsSync(path.join(dir, 'index.html'))) cp.execSync('node build.js', { cwd: dir, stdio: 'ignore' });
const page = rd('index.html'), count = (h, s) => h.split(s).length - 1;
// 1 each module exactly once in the built page
const sigs = { 'tc/s4cast.js': 'root.TOPS_CASTPIN = API;', 'tc/s4tips.js': 'root.TOPS_TIPS = api;', 'tc/s4cheeky.js': 'window.TOPS_S4CHEEKY = {', 'tc/s4queue.js': 'root.TOPS_QUEUE = { on: true,', 'tc/s4ring.js': 'root.TOPS_RING = api;', 'tc/s4decider.js': 'TOPS_DECIDER', 'tc/s4bust.js': 'window.TOPS_BUST = {', 'tc/s4loopfix.js': 'window.TOPS_LOOPFIX = {' };
for (const [file, sig] of Object.entries(sigs)) { const src = rd(file); if (!src.includes(sig)) { f.push(`1 signature not in ${file}`); continue; } const n = count(page, sig); if (file !== 'tc/s4decider.js' && n !== 1) f.push(`1 ${file}: ${n} copies of its API line in the page (want 1)`); if (file === 'tc/s4decider.js' && n < 1) f.push('1 decider missing'); }
// 2 page0 token line: no duplicate, s4hud then s4cast then s4tp last
const b = rd('build.js'), line = b.split('\n').find(l => l.startsWith('const page0=')); const toks = line.slice('const page0='.length).replace(/;\s*$/, '').split('+');
const dup = toks.filter((t, i) => toks.indexOf(t) !== i); if (dup.length) f.push('2 duplicate page0 tokens: ' + dup.join(','));
const tail = toks.slice(-3).join(','); if (tail !== 's4hud,s4cast,s4tp') f.push('2 page0 ends ' + tail + ' (want s4hud,s4cast,s4tp)');
for (const t of toks) if (/^s4/.test(t) && !new RegExp('const ' + t + '=').test(b)) f.push('2 page0 token without a definition: ' + t);
// 3 kill switches at source level
const cast = rd('tc/s4cast.js'), tips = rd('tc/s4tips.js'), chk = rd('tc/s4cheeky.js'), g4 = rd('game4.js');
if (!/get\('faces'\)/.test(cast) || !/q === '1' \|\| q === '0'/.test(cast)) f.push('3 ?faces=1/0 not wired in s4cast');
if (!/const DEFAULT_ON = false;/.test(cast)) f.push('3 faces must ship default OFF (rel8b): DEFAULT_ON is not false');
if (!/TOPS_CASTPIN&&window\.TOPS_CASTPIN\.on\(\)/.test(g4)) f.push('3 game4 trOppKey/rig guards do not consult TOPS_CASTPIN.on()');
if (!/get\('tips'\)/.test(tips) || !/q === '1' \|\| q === '0'/.test(tips)) f.push('3 ?tips=0/1 not wired in s4tips');
if (!/!window\.TOPS_TIPS\|\|TOPS_TIPS\.on\(\)/.test(g4)) f.push('3 game4 lesson gate does not fall back when TOPS_TIPS is absent');
if (!/heli=1/.test(chk) || !/HELI_ON = \(\(\) =>[^]*?return false;/.test(chk)) f.push('3 helicopter is not default off behind ?heli=1');
if (!/if \(!HELI_ON \|\| !on\(\)/.test(chk)) f.push('3 helicopter() is not gated by HELI_ON');
// the old s4cheeky default: the moments module is still ON by default (only the helicopter went off)
if (!/TOPS_S4CHEEKY = \{ heliOn: HELI_ON, on,/.test(chk)) f.push('3 cheeky API lost on()/heliOn');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS s4-rel8: each module once, page0 order ok (…s4hud,s4cast,s4tp), faces default OFF (?faces=1 on), tips and cheeky kill switches, heli default off (?heli=1)');
process.exit(f.length ? 1 : 0);
