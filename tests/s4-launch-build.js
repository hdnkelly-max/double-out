// S4 launch: the build fails closed (tools/launch/game4_launch.js gate(), used by build.js). Node only.
//   1 the launch on + game4.js without the launch edit -> the build refuses (no Season 4 rules on the Season 3 slot)
//   2 a half-patched game4.js -> the build refuses, launch on or off
//   3 the launch on + the edit -> builds; the launch off + no edit -> builds (today)
//   4 the staging override (?s4launch=1) is compiled in only for staging builds
//   5 the patch file for Hayden is exactly apply() (git apply --check against game4.js)
//   6 the maintenance build (TOPS_MAINT=1) needs the edit, is never also a staging build, and only it has MAINT on
//   7 every shipped script that decides 'Season 4 on' from ?s4 / tops_s4 defers to the launch decision (TOPS_LAUNCH) first, so a module added
//     later can't turn Season 4 back on in the archive or the maintenance build (src 4.54 brought ten that didn't)
// usage: node tests/s4-launch-build.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const G = require(path.join(dir, 'tools/launch/game4_launch.js'));
const g4 = fs.readFileSync(path.join(dir, 'game4.js'), 'utf8'), launch = fs.readFileSync(path.join(dir, 'tc/launch.js'), 'utf8');
const on = launch.replace('const LAUNCH_ON = false;', 'const LAUNCH_ON = true;'), patched = G.apply(g4);
const half = g4.replace(G.EDITS[0][0], G.EDITS[0][1]);
const throws = fn => { try { fn(); return false; } catch (e) { return true; } };
if (!throws(() => G.gate(on, g4, false))) f.push('1 launch on without the game4 edit must not build');
if (!throws(() => G.gate(launch, half, false)) || !throws(() => G.gate(on, half, false)) || !throws(() => G.apply(half))) f.push('2 a half-patched game4.js must not build');
if (throws(() => G.gate(on, patched, false)) || throws(() => G.gate(launch, g4, false)) || throws(() => G.gate(launch, patched, false))) f.push('3 the good combinations build');
const prod = G.gate(launch, g4, false), stg = G.gate(launch, g4, true);
if (!/const STAGING = false;/.test(prod) || !/const STAGING = true;/.test(stg)) f.push('4 staging only in staging builds');
// 7 exact-once: a doubled edit or a doubled switch never builds; the build itself refuses maintenance + staging and a missing safety layer
const dbl = patched + '\n' + G.EDITS[0][1]; if (G.status(dbl) !== 'partial' || !throws(() => G.gate(launch, dbl, false))) f.push('7 a doubled game4 edit must not build');
if (!throws(() => G.gate(launch + '\nconst MAINT = false;', patched, false, true))) f.push('7 a doubled switch must not build');
{ const cp = require('child_process'); const r = cp.spawnSync(process.execPath, ['-e', "process.chdir(" + JSON.stringify(dir) + ");process.env.TOPS_MAINT='1';process.env.TOPS_GAME4_LAUNCH='1';const fs=require('fs');const w=fs.writeFileSync;fs.writeFileSync=()=>{};require('./build.js')"], { encoding: 'utf8', timeout: 120000 });
  if (r.status === 0 || !/maintenance or staging/.test(r.stderr)) f.push('7 build.js refuses TOPS_MAINT=1 with TOPS_GAME4_LAUNCH=1: ' + (r.stderr || '').slice(-200)); }
// 6 the maintenance build: needs the game4 edit, never staging too, compiles MAINT in only for it
if (!throws(() => G.gate(launch, g4, false, true)) && G.status(g4) !== 'applied') f.push('6 a maintenance build without the game4 edit must not build');
if (!throws(() => G.gate(launch, patched, true, true))) f.push('6 maintenance + staging must not build');
const mt = G.gate(launch, patched, false, true); if (!/const MAINT = true;/.test(mt) || !/const STAGING = false;/.test(mt) || /const MAINT = true;/.test(G.gate(launch, patched, false)) || /const MAINT = true;/.test(stg)) f.push('6 MAINT only in the maintenance build');
if (G.status(g4) === 'applied') { /* already applied in game4.js: the patch is history */ }
else { const r = require('child_process').spawnSync('git', ['apply', '--check', path.join(dir, 'wip/s4/game4_launch.patch')], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) f.push('5 the patch applies to game4.js: ' + r.stderr); }
{ const files = ['tc', 'rb', 'tools/town'].flatMap(d => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).filter(x => /\.js$/.test(x)).map(x => d + '/' + x) : []).concat(fs.readdirSync(dir).filter(x => /^v\d+\.js$/.test(x)), fs.existsSync(path.join(dir, 'tc/s4boot.html')) ? ['tc/s4boot.html'] : []);
  // a read of the ?s4 address flag or the saved tops_s4 key, either quote style, any spacing, direct or through a variable
  const READ = /get\(\s*['"]s4['"]\s*\)|getItem\(\s*['"]tops_s4['"]\s*\)/;
  const EXEMPT = { 'v09.js': /s4pv|setItem\('tops_s4',to\)/, 'tc/s4boot.html': /^ else\{var l=null/ };   // v09: the preview switch (hidden when the launch is on); s4boot: its fallback, inside the launch-guarded branch
  const bad = []; files.forEach(fl => { if (fl === 'tc/launch.js') return; fs.readFileSync(path.join(dir, fl), 'utf8').split('\n').forEach((ln, i) => { if (READ.test(ln) && !/TOPS_LAUNCH/.test(ln) && !/^\s*(\/\/|\*)/.test(ln) && !(EXEMPT[fl] && EXEMPT[fl].test(ln)) && !/setItem\(\s*['"]tops_s4['"]/.test(ln.replace(READ, ''))) bad.push(fl + ':' + (i + 1)); }); });
  if (bad.length) f.push('7 these decide Season 4 from ?s4 / tops_s4 without the launch decision first: ' + bad.join(', ')); }
// 8 the built page: tc/launch.js exactly once, in the head, before s4boot and before the game (ChatGPT launch-fix review P2.1)
{ const html = fs.existsSync(path.join(dir, 'index.html')) ? fs.readFileSync(path.join(dir, 'index.html'), 'utf8') : ''; if (html) { const n = (html.match(/const LAUNCH_ON = (true|false);/g) || []).length, at = html.indexOf('const LAUNCH_ON'), boot = html.indexOf('TOPS_S4BOOT=1'), game = html.indexOf('function persist(');
  if (n !== 1 || (boot > 0 && at > boot) || (game > 0 && at > game)) f.push('8 launch.js once, in the head, before s4boot and the game ' + JSON.stringify({ n, at, boot, game,})); } }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the build refuses the launch without the game4 edit and any half-patched game4.js, builds the good combinations, compiles the staging override only into staging builds, and the patch for Hayden applies');
process.exit(f.length ? 1 : 0);
