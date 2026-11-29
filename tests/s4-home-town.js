// S4 home ladder into Experience's town (wip/s4/town-experience/patch_home.py). Node only, short.
//   1 every anchor in Experience's patch_town.py (branch wip/s4/town-experience) matches exactly once (the patch stops on any drift)
//   2 the injected tables are Career's (tc/home.js): 7 homes with real prices, 4 upgrade ladders; the reserve per level comes from tc/circuit.js
//   3 the town's rules: canHome keeps the tour reserve and locks the mansion to a World Champion; an upgrade step says which home it needs;
//     a full ladder reads 'max'
// usage: node tests/s4-home-town.js [dir]
const path = require('path'); const fs = require('fs'); const os = require('os'); const { execFileSync, execSync } = require('child_process');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
let src = null; try { src = execSync('git show origin/wip/s4/town-experience:wip/s4/town-experience/patch_town.py', { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {}
if (!src) { console.log('SKIP: Experience\'s town branch (origin/wip/s4/town-experience) is not fetched here'); process.exit(0); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 's4town-')), a = path.join(tmp, 'in.txt'), b = path.join(tmp, 'out.txt'); fs.writeFileSync(a, src);
let log = ''; try { log = execFileSync('python3', [path.join(dir, 'wip/s4/town-experience/patch_home.py'), a, b, dir], { encoding: 'utf8' }); } catch (e) { f.push('1 anchors: ' + String(e.stdout || e.message).trim()); }
if (!f.length) { const out = fs.readFileSync(b, 'utf8'); const H = require(path.join(dir, 'tc/home.js'));
  const grab = re => { const m = out.match(re); if (!m) f.push('2 missing ' + re); return m ? m[0] : ''; };
  const code = [grab(/const HOME=\[.*?\];/), grab(/const UPG_L=\{.*?\};/), grab(/const RESV_L=\{.*?\};const RESV=\(\)=>[^;]*;/), grab(/const canHome=[^\n]*;/), grab(/let UPG=\[\];/), grab(/const upgRefresh=\(\)=>\{.*?\}\);\};/)].join('\n');
  const T = new Function('ST', 'G', code + '\nreturn { HOME, UPG_L, RESV, canHome, upgRefresh, UPG: () => UPG };');
  const G = { bank: 70, home: 0, up: {} }, ST = { tier: 'Pub', champion: false }, t = T(ST, G);
  if (JSON.stringify(t.HOME.map(x => [x.k, x.p])) !== JSON.stringify(H.HOMES.map(x => [x.id, x.price]))) f.push('2 homes and prices = tc/home.js ' + JSON.stringify(t.HOME));
  if (JSON.stringify(Object.keys(t.UPG_L)) !== JSON.stringify(H.CATS)) f.push('2 upgrade ladders ' + Object.keys(t.UPG_L));
  if (t.RESV() !== 10) f.push('3 Pub reserve $10 (' + t.RESV() + ')');
  if (!t.canHome(t.HOME[1])) f.push('3 $70 buys the $60 flat and keeps $10'); G.bank = 69; if (t.canHome(t.HOME[1])) f.push('3 $69 must not (reserve)');
  G.bank = 1e7; G.home = 5; if (t.canHome(t.HOME[6])) f.push('3 mansion locked without a title'); ST.champion = true; if (!t.canHome(t.HOME[6])) f.push('3 mansion for a champion');
  G.home = 0; G.up = {}; t.upgRefresh(); const u = t.UPG(); if (!u.find(x => x[0] === 'board' && /Needs the Rented flat/.test(x[5]))) f.push('3 board step needs the flat ' + JSON.stringify(u));
  G.home = 6; G.up = { board: 3, lighting: 3, cabinet: 4, car: 5 }; t.upgRefresh(); if (!t.UPG().every(x => x[5] === 'max')) f.push('3 full ladders read max ' + JSON.stringify(t.UPG()));
  log = log.trim(); }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: patch_home.py fits Experience\'s town exactly (' + log + '); the town uses Career\'s prices, the tour reserve, the champion lock and the upgrade ladders');
process.exit(f.length ? 1 : 0);
