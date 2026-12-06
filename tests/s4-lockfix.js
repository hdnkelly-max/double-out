// Customise lock reads the Circuit level (career().circuit.level), not career().level (which does not exist). Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const src = fs.readFileSync(path.join(dir, 'tc/s4homeslots.js'), 'utf8');
const pick = re => { const m = src.match(re); if (!m) f.push('missing ' + re); return m ? m[0] : ''; };
const code = [pick(/const lvReq = [^\n]*/), pick(/const lvName = [^\n]*/), pick(/const tourLv = [^\n]*/), pick(/const lvLocked = [^\n]*/)].join('\n');
const mk = c => new Function('career', 'TOPS_CIRCUIT', code + '\nreturn { lvReq, lvName, lvLocked, tourLv };');
const C = require(path.join(dir, 'tc/circuit.js'));
const api = c => mk()(() => c, C);
const it = s => ({ minStage: s });
{ const A = api({ circuit: { level: 3 }, level: undefined }); // a DPNZ Tour player
  [1, 2, 3, 4].forEach(s => { if (A.lvLocked(it(s))) f.push('DPNZ Tour player: stage ' + s + ' must not be locked'); });
  [5, 6, 7].forEach(s => { if (!A.lvLocked(it(s))) f.push('DPNZ Tour player: stage ' + s + ' must still be locked'); });
  if (A.lvName(A.lvReq(it(2))) !== 'Club' || A.lvName(A.lvReq(it(3))) !== 'Regional Opens' || A.lvName(A.lvReq(it(4))) !== 'DPNZ Tour') f.push('names for stages 2,3,4');
  if (A.lvName(A.lvReq(it(5))) !== 'Trans-Tasman' || A.lvName(A.lvReq(it(6))) !== 'Tour Card' || A.lvName(A.lvReq(it(7))) !== 'The Palace') f.push('names for stages 5,6,7 match the 7 real levels'); }
{ const A = api({ circuit: { level: 0 } }); if (A.lvLocked(it(1))) f.push('pub player: stage 1 open'); if (!A.lvLocked(it(2))) f.push('pub player: stage 2 locked'); }
{ const A = api({ circuit: { level: 6 } }); [1, 2, 3, 4, 5, 6, 7].forEach(s => { if (A.lvLocked(it(s))) f.push('Palace player: nothing locked, stage ' + s); }); }
// a stray career.level never unlocks or locks anything; junk never throws and never locks someone out forever
{ const A = api({ level: 6, circuit: { level: 0 } }); if (!A.lvLocked(it(3))) f.push('career.level must be ignored'); }
for (const c of [null, undefined, {}, { circuit: null }, { circuit: { level: 'x' } }, { circuit: { level: NaN } }, { circuit: { level: -4 } }, { circuit: { level: 99 } }]) { let r; try { r = api(c).lvLocked(it(3)); } catch (e) { r = 'threw'; } if (typeof r !== 'boolean') f.push('junk threw ' + JSON.stringify(c)); }
if (/career\(\)\.level\b/.test(src.replace(/\/\*[\s\S]*?\*\//g, ''))) f.push('career().level must not be read');
if (f.length) { console.log('s4-lockfix FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-lockfix PASS');
