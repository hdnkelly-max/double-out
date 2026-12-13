// S4 rival card (tc/s4rivalcard.js): flag off by default; render escapes; introFact only for the rival; hooks guarded; builds. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const load = (file, g) => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
const RC = load('tc/s4rivalcard.js'), RG = load('tc/s4rivalgrow.js');
const iv = { id: 'Hone <b>Rata</b>', w: 2, l: 1, lead: 'you lead', tag: 'Mr 112', levelName: 'DPNZ', up: 2, memo: 'Your 112 against him still stands.' };
if (RC.flag()) f.push('flag is on by default');
if (RC.html() !== '') f.push('html with the flag off must be empty');
const h = RC.render(iv); if (/<b>Rata/.test(h) || !/&lt;b&gt;/.test(h)) f.push('name not escaped: ' + h.slice(0, 120));
if (!/2<i>to<\/i>1/.test(h) || !/You lead/.test(h) || !/Mr 112/.test(h) || !/followed you up/.test(h)) f.push('card missing score, lead, tag or climb');
if (RC.render(null) !== '' || RC.render({}) !== '') f.push('no rival, no card');
if (/—/.test(h)) f.push('em dash in the card');
// flag on + a rival: introFact
globalThis.TOPS_RIVALCARD_ON = true; globalThis.TOPS_S4RIVALG = { intro: () => ({ id: 'Hone Rata', w: 2, l: 1, lead: 'you lead' }) };
if (RC.introFact('Hone Rata') !== 'Your rival · 2 to 1, you lead') f.push('introFact ' + RC.introFact('Hone Rata'));
if (RC.introFact('Someone Else') !== null) f.push('introFact for a stranger');
if (!/class="s4rc"/.test(RC.html())) f.push('html with flag on and a rival');
globalThis.TOPS_S4RIVALG = { off: true }; if (RC.html() !== '' || RC.introFact('Hone Rata') !== null) f.push('module off = nothing');
globalThis.TOPS_S4RIVALG = { intro: () => { throw new Error('x'); } }; if (RC.html() !== '') f.push('a throwing source must give an empty card');
// hooks are guarded and the build carries the module
const hs = fs.readFileSync(path.join(dir, 'tc/s4house.js'), 'utf8'), si = fs.readFileSync(path.join(dir, 'tc/s4intro.js'), 'utf8'), b = require('./_page0').collapse(fs.readFileSync(path.join(dir, 'build.js'), 'utf8'));
if (!/window\.TOPS_RIVALCARD \? TOPS_RIVALCARD\.html\(\) : ''/.test(hs)) f.push('house hook not guarded');
if (!/window\.TOPS_RIVALCARD && TOPS_RIVALCARD\.introFact/.test(si)) f.push('intro hook not guarded');
if (!/s4rivalcard\.js/.test(b) || !/\+s4rg\+s4rc\+/.test(b)) f.push('build.js does not inline the card after the rival module');
if (f.length) { console.log('s4-rivalcard FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); }
console.log('s4-rivalcard PASS: flag off by default, escaped, rival-only intro line, guarded hooks, built');
