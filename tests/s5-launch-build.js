// Season 5 launch (first written for Season 4): the build fails closed (tools/launch/game4_launch.js gate(), used by build.js). Node only.
//   1 the launch on + game4.js without the launch edit -> the build refuses (no Season 4 rules on the Season 3 slot)
//   2 a half-patched game4.js -> the build refuses, launch on or off
//   3 the launch on + the edit -> builds; the launch off + no edit -> builds (today)
//   4 the staging override (?s4launch=1) is compiled in only for staging builds
//   5 the patch file for Hayden is exactly apply() (git apply --check against game4.js)
//   6 the maintenance build (TOPS_MAINT=1) needs the edit, is never also a staging build, and only it has MAINT on
//   7 every shipped script that decides 'Season 4 on' from ?s4 / tops_s4 defers to the launch decision (TOPS_LAUNCH) first, so a module added
//     later can't turn Season 4 back on in the archive or the maintenance build (src 4.54 brought ten that didn't)
// usage: node tests/s5-launch-build.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const G = require(path.join(dir, 'tools/launch/game4_launch.js'));
// game4.js has carried the launch edit since Season 4; the checks below need it as it was before, so the edit is taken out here
const g4 = G.EDITS.reduce((t, [a, b]) => t.split(b).join(a), fs.readFileSync(path.join(dir, 'game4.js'), 'utf8')), launch = fs.readFileSync(path.join(dir, 'tc/s5/launch.js'), 'utf8').replace('const LAUNCH_ON = true;', 'const LAUNCH_ON = false;');   // the switch is on in the code now: the checks set it themselves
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
if (G.status(fs.readFileSync(path.join(dir, 'game4.js'), 'utf8')) !== 'applied') f.push('5 game4.js must carry the launch edit');
{ const files = ['tc', 'rb', 'tools/town'].flatMap(d => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).filter(x => /\.js$/.test(x)).map(x => d + '/' + x) : []).concat(fs.readdirSync(dir).filter(x => /^v\d+\.js$/.test(x)), fs.existsSync(path.join(dir, 'tc/s4boot.html')) ? ['tc/s4boot.html'] : []);
  // a read of the ?s4 address flag or the saved tops_s4 key, either quote style, any spacing, direct or through a variable
  const READ = /get\(\s*['"]s4['"]\s*\)|getItem\(\s*['"]tops_s4['"]\s*\)/;
  const EXEMPT = { 'v09.js': /s4pv|setItem\('tops_s4',to\)/, 'tc/s4boot.html': /^ else\{var l=null/ };   // v09: the preview switch (hidden when the launch is on); s4boot: its fallback, inside the launch-guarded branch
  const bad = []; files.forEach(fl => { if (fl === 'tc/launch.js') return; fs.readFileSync(path.join(dir, fl), 'utf8').split('\n').forEach((ln, i) => { if (READ.test(ln) && !/TOPS_LAUNCH/.test(ln) && !/^\s*(\/\/|\*)/.test(ln) && !(EXEMPT[fl] && EXEMPT[fl].test(ln))) bad.push(fl + ':' + (i + 1)); }); });
  if (bad.length) f.push('7 these decide Season 4 from ?s4 / tops_s4 without the launch decision first: ' + bad.join(', ')); }
// 8 the built page: tc/launch.js exactly once, in the head, before s4boot and before the game (ChatGPT launch-fix review P2.1)
{ const html = fs.existsSync(path.join(dir, 'index.html')) ? fs.readFileSync(path.join(dir, 'index.html'), 'utf8') : ''; if (html) { const n = (html.match(/const LAUNCH_ON = (true|false);/g) || []).length, at = html.indexOf('const LAUNCH_ON'), boot = html.indexOf('TOPS_S4BOOT=1'), game = html.indexOf('function persist(');
  if (n !== (html.includes('if(window.TOPS_GO5){') ? 2 : 1) || (boot > 0 && at > boot) || (game > 0 && at > game)) f.push('8 launch.js once, in the head, before s4boot and the game ' + JSON.stringify({ n, at, boot, game,})); } }
// 9 one season number: every Season 5 name comes from tc/s5/launch.js, and nothing a player reads names a season by hand
{ const vm = require('vm'), read = p => fs.readFileSync(path.join(dir, p), 'utf8'); const load = (src, qs, ls) => { const store = o => { const m = new Map(Object.entries(o || {})); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }; const w = {}; vm.runInNewContext(src, { window: w, location: { search: qs || '' }, localStorage: store(ls), sessionStorage: store(), URLSearchParams, document: {}, setTimeout }); return w.TOPS_LAUNCH; };
  const five = load(on), n5 = JSON.parse(JSON.stringify(five.ns)), live = load(read('tc/launch.js')), n4 = JSON.parse(JSON.stringify(live.ns));
  if (five.title !== 'Season 5: The Great Hall' || n5.key !== 'doubleout_s5:guest' || n5.table !== 'tops_saves_s5' || n5.rpc !== 'tops_save5_put' || n5.mine !== 'tops_s4_mine' || n5.lb !== 'tops_players_s5' || five.f.schema !== 'schema5' || five.f.sum !== 's4sum') f.push('9 Season 5 names ' + JSON.stringify([five.title, n5, five.f]));
  if (load(on, '', { tops_s4_who: '11111111-1111-4111-8111-111111111111' }).who() !== '11111111-1111-4111-8111-111111111111') f.push('9 the player who used this phone last season is not taken for a guest');
  if (live.season !== 4 || n4.key !== 'doubleout_s4:guest' || n4.table !== 'tops_saves_s4' || n4.rpc !== 'tops_save4_put' || n4.lbRpc !== 'tops_upsert4' || n4.mp || n4.bestleg) f.push('9 the switch off is today\'s Season 4 ' + JSON.stringify([live.season, n4]));
  const sql = read('sql/s5/B_s5_namespace.sql'); if (!/function public\.tops_season_now\(\)/.test(sql)) f.push('9 migration B makes no tops_season_now'); ['table', 'rpc', 'init', 'mine', 'conflict', 'lb', 'lbRpc', 'bestleg', 'mp'].forEach(k => { if (!sql.includes('public.' + n5[k])) f.push('9 migration B makes no ' + n5[k]); });
  const own = new RegExp("(tops_saves_s|tops_save|tops_init|tops_upsert|doubleout_s)[45]"), names = []; ['tc', 'tc/look', 'tc/s5', 'rb'].forEach(d => fs.existsSync(path.join(dir, d)) && fs.readdirSync(path.join(dir, d)).filter(x => /\.js$/.test(x) && !/^tc\/((launch|rollover)|s5\/pick)\.js$/.test(d + '/' + x)).forEach(x => read(d + '/' + x).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').forEach((ln, i) => { const t = ln.replace(/(^|\s)\/\/.*$/, ''); if (own.test(t) || (/(['"`>][^'"`]*\bSeason [45]\b)/.test(t) && !/why: 'Season 4 only'/.test(t))) names.push(d + '/' + x + ':' + (i + 1)); })));
  if (names.length) f.push('9 a season named by hand: ' + names.join(', ')); }
// 10 THE SWITCH: one line in build.js. Off = the page carries tc/launch.js and tc/rollover.js as they are and nothing of Season 5. On = both pairs and the picker, which plays Season 4 until the server says otherwise.
{ const b = fs.readFileSync(path.join(dir, 'build.js'), 'utf8'), m = b.match(/^const SEASON5_ON=(false|true);$/gm) || []; if (m.length !== 1) f.push('10 build.js has the switch exactly once ' + m.length);
  const S = require(path.join(dir, 'tools/launch/season5.js')), html = fs.existsSync(path.join(dir, 'double-out.html')) ? fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8') : '', src = p => fs.readFileSync(path.join(dir, p), 'utf8');
  if (html) { const want = process.env.TOPS_SEASON5 || (/=true/.test(m[0]) ? 'auto' : '0'), is = S.is5(html) ? '1' : S.has5(html) ? 'auto' : '0'; if (want !== is) f.push('10 the page is not the kind the switch says (rebuild) ' + JSON.stringify({ is, want }));
    const off = S.page(html, false), five = S.page(html, true), auto = S.page(html, 'auto'), n = (h, p) => h.split(src(p)).length - 1; for (const x of ['launch.js', 'rollover.js']) { if (n(off, 'tc/' + x) !== 1 || n(off, 'tc/s5/' + x)) f.push('10 off: ' + x); if (n(auto, 'tc/' + x) !== 1 || n(auto, 'tc/s5/' + x) !== 1) f.push('10 on: both ' + x); }
    if (/SEASON_NO = 5|tops_saves_s5|tops_season_now/.test(off)) f.push('10 off: a Season 5 name is in the page'); if (S.page(five, 'auto') !== auto || S.page(auto, false) !== off || S.page(off, 'auto') !== auto) f.push('10 the swap goes every way');
    const at = auto.indexOf('window.TOPS_GO5 = five'), la = auto.indexOf('if(window.TOPS_GO5){'), gm = auto.indexOf('function persist('); if (!(at > 0 && at < la && la < gm)) f.push('10 the picker runs first, then the launch, then the game ' + JSON.stringify([at, la, gm])); }
  // the picker alone: no mark, a mark, the answers
  const vm = require('vm'), run = async (ls, answer) => { const L = new Map(Object.entries(ls)), SS = new Map(), st = m => ({ getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }); let loads = 0; const w = { addEventListener() {} }, sb = { window: w, localStorage: ls === null ? undefined : st(L), sessionStorage: st(SS), document: { addEventListener() {}, documentElement: { style: { setProperty() {} } }, getElementById: () => null, querySelector: () => null, visibilityState: 'visible' }, location: { pathname: '/', search: '', hash: '', reload() { loads++; } }, setInterval: () => 0, clearInterval() {}, setTimeout, clearTimeout, fetch: async (u) => !/tops_season_now/.test(u) ? { ok: true, text: async () => '' } : answer === 'net' ? Promise.reject(new Error('net')) : answer === 404 ? { ok: false } : { ok: true, json: async () => answer }, Promise, Date, JSON };
    vm.runInNewContext(src('tc/s5/pick.js'), sb); await new Promise(r => setTimeout(r, 20)); return [w.TOPS_GO5, loads, L.get('tops_season_open') || null].join(); };
  module.exports = (async () => { for (const [ls, a, want] of [[{}, 404, 'false,0,'], [{}, 'net', 'false,0,'], [{}, 'S4_ACTIVE', 'false,0,'], [{}, 'S5_MAINTENANCE', 'false,0,'], [{}, 'S5_ACTIVE', 'false,1,5'], [{}, 'S5_PAUSED', 'false,1,5'], [{ tops_season_open: '5' }, 'net', 'true,0,5'], [{ tops_season_open: '5' }, 404, 'true,0,5'], [{ tops_season_open: '5' }, 'S5_PAUSED', 'true,0,5'], [{ tops_season_open: '5' }, 'S4_ACTIVE', 'true,1,'], [{}, 'rubbish', 'false,0,']]) { const r = await run(ls, a); if (r !== want) f.push('10 the picker: ' + JSON.stringify([ls, a, r, want])); } })(); }
// 12 Season 5's launch and save files were made from Season 4's. A fix to one of those (still live until the launch) must be made in tc/s5 as well: do that, then put the new hash here
<<<<<<< HEAD
{ const FROM = { 'launch.js': '9d910d9e362fb83e', 'rollover.js': '14bbe706c95fc11a' }; for (const n in FROM) { const h = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(dir, 'tc', n))).digest('hex').slice(0, 16); if (h !== FROM[n]) f.push('12 tc/' + n + ' changed: make the same fix in tc/s5/' + n + ', then set its hash here to ' + h); } }
=======
{ const FROM = { 'launch.js': '9d910d9e362fb83e', 'rollover.js': '25d317b5e7f11c2d' }; for (const n in FROM) { const h = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(dir, 'tc', n))).digest('hex').slice(0, 16); if (h !== FROM[n]) f.push('12 tc/' + n + ' changed: make the same fix in tc/s5/' + n + ', then set its hash here to ' + h); } }
>>>>>>> 3371681797d1d227d3f95d5b4c0b07c6153e4e00
// 11 the shared tests can follow the switch (tests/_season.js): every rule still finds its line
{ const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '_season.js')], { encoding: 'utf8', env: Object.assign({}, process.env, { NODE_OPTIONS: '' }) }); if (r.status !== 0) f.push('11 ' + (r.stdout || r.stderr).trim().slice(0, 500)); }
module.exports.then(() => { console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the build refuses the launch without the game4 edit and any half-patched game4.js, builds the good combinations, Season 5 is one switch (off = the live launch and save files as they are), compiles the staging override only into staging builds, and the patch for Hayden applies');
process.exit(f.length ? 1 : 0); }, e => { console.log('FAIL', e); process.exit(1); });
