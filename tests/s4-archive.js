// Season archive views (doc 139 s3): read-only, sorted, no mutation, history only. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const A = require(path.join(dir, 'tc/s4archive.js')); const f = [];
const R = (season, pid, name, o) => Object.assign({ season, pid, name, tier_reached: 1, title: '', trophies: 0, trophy_ids: [], avg: 50, best_avg: 60, best_leg: 20, t180: 0, n9: 0, earnings: 1000, matches: 10, wins: 5, masters_champion: false }, o || {});
const rows = [R(1, 'a', 'Ana', { tier_reached: 5, trophies: 9, avg: 70, title: 'Champion', best_leg: 11, n9: 1, earnings: 90000 }), R(1, 'b', 'Ben', { tier_reached: 5, trophies: 12, avg: 65, title: 'Champion', best_leg: 13 }), R(1, 'c', 'Cal', { tier_reached: 3, trophies: 30, avg: 80 }),
  R(2, 'a', 'Ana', { tier_reached: 4, trophies: 5, masters_champion: true }), R(2, 'b', 'Ben', { tier_reached: 6, trophies: 7, title: 'Worlds' }), R(1, 'a', 'Dup', { tier_reached: 9 }), null, { season: 0, pid: 'z' }, { season: 3 }, R(2, 'c', 'Cal', { best_leg: 0, best_avg: 0, trophies: -4 })];
const snap = JSON.stringify(rows);
if (JSON.stringify(A.seasons(rows)) !== '[2,1]') f.push('seasons newest first ' + A.seasons(rows));
if (A.clean(rows).length !== 6) f.push('clean keeps 6 valid unique rows ' + A.clean(rows).length);
const lb = A.leaderboard(rows, 1);
if (lb.map(r => r.pid).join() !== 'b,a,c') f.push('tier then trophies: ' + lb.map(r => r.pid)); if (lb[0].rank !== 1 || lb[2].rank !== 3) f.push('ranks');
if (lb.find(r => r.pid === 'a').name !== 'Ana') f.push('duplicate (season,pid) keeps the first row');
if (A.leaderboard(rows, 9).length !== 0 || A.leaderboard(null, 1).length !== 0 || A.leaderboard([], 1).length !== 0) f.push('empty and unknown seasons');
if (A.leaderboard(rows, 1, { limit: 2 }).length !== 2) f.push('limit');
if (A.leaderboard(rows, 2).find(r => r.pid === 'c').trophies !== 0) f.push('negative trophies clamp to 0');
const h = A.hallOfFame(rows);
if (h.bestLeg[0].pid !== 'a' || h.bestLeg.some(r => r.bestLeg <= 0)) f.push('best leg is the lowest and never 0: ' + h.bestLeg.map(r => r.pid + r.bestLeg));
if (h.mostTrophies[0].pid !== 'c' || h.mostTrophies[0].trophies !== 30) f.push('most trophies in a season');
if (h.nineDarters.length !== 1 || h.nineDarters[0].pid !== 'a') f.push('nine darters');
if (h.mostEarnings[0].earnings !== 90000) f.push('earnings');
if (h.mastersChampions.length !== 1 || h.mastersChampions[0].season !== 2) f.push('masters champions');
if (h.seasonChampions.length !== 2 || h.seasonChampions[0].season !== 2 || h.seasonChampions[0].pid !== 'b') f.push('season champions newest first, best row per season: ' + JSON.stringify(h.seasonChampions.map(r => r.season + r.pid)));
if (h.regulars.length !== 3 || h.regulars.some(r => r.seasons !== 2)) f.push('regulars played 2+ seasons');
const hs = A.history(rows, 'a'); if (hs.length !== 2 || hs[0].season !== 2) f.push('own history newest first');
if (JSON.stringify(rows) !== snap) f.push('input mutated');
if (!Object.isFrozen(lb[0]) || !Object.isFrozen(h)) f.push('results are frozen');
// nothing in the module may write a save or read one
const src = require('fs').readFileSync(path.join(dir, 'tc/s4archive.js'), 'utf8'); if (/persist\(|localStorage|\bS\.|save\./.test(src.replace(/\/\*[\s\S]*?\*\//, ''))) f.push('archive module must not touch saves');
// read-only and never feeds a season (Producer 8 Dec): the SQL gives clients select only; no game file reads the archive into a career
{ const fs = require('fs'), sqlp = path.join(dir, 'sql/s4/F_season_archive.sql'); if (fs.existsSync(sqlp)) { const sql = fs.readFileSync(sqlp, 'utf8').replace(/--.*$/gm, '');
    if (!/revoke all on public\.tops_season_archive from anon, authenticated/.test(sql)) f.push('sql: revoke all from clients first');
    if (/grant\s+(insert|update|delete|all|truncate)/i.test(sql)) f.push('sql: clients may only select'); if (!/grant select on public\.tops_season_archive/.test(sql)) f.push('sql: public select');
    if (!/revoke all on function public\.tops_archive_season\(int\) from public, anon, authenticated/.test(sql)) f.push('sql: archive writer is not callable by clients'); if (!/on conflict \(season, pid\) do nothing/.test(sql)) f.push('sql: write once per season and player');
    if (!/season still open/.test(sql)) f.push('sql: refuses an open season'); }
  const hits = []; ['career3.js', 'game4.js', 'v051.js'].concat(fs.readdirSync(path.join(dir, 'tc')).filter(n => n.endsWith('.js') && n !== 's4archive.js').map(n => 'tc/' + n)).forEach(n => { const p = path.join(dir, n); if (fs.existsSync(p) && /TOPS_ARCHIVE|tops_season_archive/.test(fs.readFileSync(p, 'utf8'))) hits.push(n); });
  if (hits.length) f.push('only the archive views may touch the archive (history never feeds a season); found in: ' + hits.join(', ')); }
if (f.length) { console.log('FAIL s4-archive:\n- ' + f.join('\n- ')); process.exit(1); } console.log('PASS s4-archive');
