// Which season do the shared tests look at? Preloaded by CI (node --require) before every test. While the Season 5 switch in build.js is off this does nothing. In a Season 5 build
// it reads each shared test with last season's names (doubleout_s4, tops_save4_put, born4, 'Season 4' on a tag ...) as this season's, so the tests don't have to be edited on launch day
// and other branches can go on editing them. The Season 5 tests (s5-*) make their own pages and are left alone, as are the Season 4 migration tests.
// A rule that finds nothing to change throws: a test that moved on is looked at, never half changed. Check them all: node tests/_season.js
const fs = require('fs'), path = require('path');
const SKIP = /^(s5-.*|_s5launch|_season|s4-launch-.*|_s4launch|s4-cards4-sql)\.js$/;
const NAMES = [['tops_saves_s4', 'tops_saves_s5'], ['tops_save4_put', 'tops_save5_put'], ['tops_init4', 'tops_init5'], ['doubleout_s4', 'doubleout_s5'], ['tops_s4_who', 'tops_s5_who'], ['tops_s4_behind', 'tops_s5_behind'], ['tops_s4_conf', 'tops_s5_conf'], ['tops_s4_pending', 'tops_s5_pending'],
  ['tops_s4_guestnote', 'tops_s5_guestnote'], ['tops_s3_mine', 'tops_s4_mine'], ['tops_players_s4', 'tops_players_s5'], ['tops_upsert4', 'tops_upsert5'], ['tops_career_bak_s4', 'tops_career_bak_s5'], ['born4', 'born5'], ['schema4', 'schema5'], ['reset4', 'reset5'], ['s3sum', 's4sum'], ['_s4launch.js', '_s5launch.js']];
const PLAQUE = "save.s4 = {}; persist(); TOPS_RB.open('circuit'); });";
const RULES = {
  's4-push-nonce.js': [['s3saves:', 's4saves:'], ["ok(!l7.un || l7.b.includes('rl_two'),", "ok(!l7.un || l7.b.includes('rl_two') || have7('rl_two'),"]],   // unsent can also be the game's own fill-in after the adoption
  's4-living-screens.js': [[PLAQUE, "save.s4 = {}; window.TOPS_S5OPEN = null; save[TOPS_LAUNCH.f.sum] = { name: 'Hayden', level: 2, titles: 1, bestLeg: 12, n180: 5, events: 2, worldsFurthest: null }; persist(); TOPS_RB.open('circuit'); });"], ['Hall of Fame · Season 3/i', 'Hall of Fame · Season 4/i']],
  's3-welcome.js': [["'?s3=1&authguard=0'", "'?s3=1&authguard=0&look=0'"], ["'?s3=0'", "'?s3=0&look=0'"], ['seasons 1 to 3/i', 'seasons 1 to 4/i'], ['Season [123]', 'Season [1234]'], ['!/season 4/i.test(out.off.t)', '!/season 5/i.test(out.off.t)']],   // the older welcome: ?look=0 still has it, the Season 5 opening replaces it otherwise (s5-opening.js)
  's4-set4.js': [["base + '?s4=1', { timeout: 180000 }); await ready(p);   /* the game's own Season welcome", "base + '?s4=1&look=0', { timeout: 180000 }); await ready(p);   /* the game's own Season welcome"], ["w.k !== 'Season 4'", "w.k !== 'Season 5'"]],
  's4-firstopen.js': [['/Season 4/.test(any.tag', '/Season 5/.test(any.tag'], ["out.B.tag !== 'Season 4'", "out.B.tag !== 'Season 5'"], ['if (s.welS4 && s.wel) break; }', 'if ((s.login && s.loginS4) || (s.title && s.titleS4)) break; }'], ['!seen.some(s => s.welS4 && s.wel)', '!seen.some(s => (s.login && s.loginS4) || (s.title && s.titleS4))']],
  's4-polish.js': [['!/Season 4/.test(out.title.ver', '!/Season 5/.test(out.title.ver']],
  's3-shelf-data.js': [['/tops_bestleg_s3/', '/tops_bestleg_s5/'], ['season 3 record', 'season 5 record']],
  's3-trophies.js': [['/tops_bestleg_s3/', '/tops_bestleg_s5/'], ["RegExp('season 3 record", "RegExp('season 5 record"]],
  's4-offline.js': [["'tc', 'rollover.js'", "'tc/s5', 'rollover.js'"], ["lsKeys\\('tops_s5_conflict:'", "lsKeys\\(P \\+ 'conflict:'"]],
  's3-circuit.js': [['season!==3', 'season!==5'], ['/tops_bestleg_s3/', '/tops_bestleg_s5/']], 's3-trophies-final.js': [['/tops_bestleg_s3/', '/tops_bestleg_s5/']],
  's3-v3newlook.js': [['/index.html?s3=1&v3=', '/index.html?look=0&s3=1&v3=']], 's3-slowrig-hero.js': [['/index.html?s3=1&v3=', '/index.html?look=0&s3=1&v3=']] };
function read(file, src) { const n = path.basename(file); if (SKIP.test(n)) return src; for (const [a, b] of NAMES) src = src.split(a).join(b);
  for (const [a, b] of RULES[n] || []) { if (!src.includes(a)) throw new Error('tests/_season.js: ' + n + ' no longer has: ' + a.slice(0, 90)); src = src.split(a).join(b); } return src; }
const S5 = () => { try { return require('../tools/launch/season5.js').is5(fs.readFileSync(path.join(__dirname, '../double-out.html'), 'utf8')); } catch (e) { return false; } };
module.exports = { read, RULES };
if (require.main === module) { const bad = []; for (const n of fs.readdirSync(__dirname).filter(x => /\.js$/.test(x))) { try { const s = read(n, fs.readFileSync(path.join(__dirname, n), 'utf8')); new (require('vm').Script)(require('module').wrap(s.replace(/^#!.*/, ''))); } catch (e) { bad.push(e.message.split('\n')[0] + ' (' + n + ')'); } }
  console.log(bad.length ? 'FAIL\n- ' + bad.join('\n- ') : 'PASS: every shared test reads as a Season 5 test'); process.exit(bad.length ? 1 : 0); }
else if (/[\\/]tests[\\/][^\\/]+\.js$/.test(process.argv[1] || '') && !SKIP.test(path.basename(process.argv[1])) && S5()) {
  const js = require.extensions['.js']; require.extensions['.js'] = function (m, f) { if (path.dirname(f) !== __dirname || SKIP.test(path.basename(f))) return js(m, f); m._compile(read(f, fs.readFileSync(f, 'utf8')), f); }; }
