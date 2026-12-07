/* TOPS season archive views (Career, 8 Dec; doc 139 section 3).
   Seasons are NOT persistent: every season restarts and wipes career, money, homes and items. The archive is read-only history of finished
   seasons (trophies, tier reached, average, titles, best leg, earnings). Nothing here is read by a new career, never touches a save.
   Pure: takes archive rows (public table tops_season_archive) and returns sorted lists. Rows are never mutated; results are frozen copies.
   row: { season, pid, name, tier_reached, title, trophies, trophy_ids[], avg, best_avg, best_leg, t180, n9, earnings, matches, wins, masters_champion } */
(function (root) {
  'use strict';
  const num = (v, d) => { v = +v; return Number.isFinite(v) ? v : (d || 0); };
  const pos = v => { v = +v; return Number.isFinite(v) && v > 0 ? v : 0; };
  function clean(rows) {   // valid rows only: a season number and a pid; duplicates of (season, pid) keep the first; no mutation
    const seen = {}, out = [];
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!r || !r.pid || !(num(r.season) >= 1)) return;
      const k = num(r.season) + '|' + r.pid; if (seen[k]) return; seen[k] = 1;
      out.push(Object.freeze({ season: num(r.season) | 0, pid: String(r.pid), name: String(r.name || 'Player').slice(0, 24), tier: num(r.tier_reached) | 0, title: r.title ? String(r.title) : '',
        trophies: Math.max(0, num(r.trophies) | 0), trophyIds: Object.freeze(Array.isArray(r.trophy_ids) ? r.trophy_ids.slice(0, 3).map(String) : []), avg: num(r.avg), bestAvg: num(r.best_avg),
        bestLeg: pos(r.best_leg) | 0, t180: Math.max(0, num(r.t180) | 0), n9: Math.max(0, num(r.n9) | 0), earnings: Math.max(0, num(r.earnings) | 0), matches: Math.max(0, num(r.matches) | 0),
        wins: Math.max(0, num(r.wins) | 0), champion: !!r.masters_champion }));
    });
    return out;
  }
  const seasons = rows => Array.from(new Set(clean(rows).map(r => r.season))).sort((a, b) => b - a);   // newest first
  // past-seasons leaderboard for one season: tier reached, then trophies, then average, then name (stable)
  function leaderboard(rows, season, opts) {
    const lim = Math.max(1, (opts && opts.limit) | 0 || 50);
    return clean(rows).filter(r => r.season === season).sort((a, b) => b.tier - a.tier || b.trophies - a.trophies || b.avg - a.avg || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.pid < b.pid ? -1 : 1))
      .slice(0, lim).map((r, i) => Object.freeze(Object.assign({ rank: i + 1 }, r)));
  }
  // all-time hall of fame built only from archive rows. Each list is a record to look at, never a bonus.
  function hallOfFame(rows, opts) {
    const n = Math.max(1, (opts && opts.limit) | 0 || 10), all = clean(rows);
    const top = (f, by, dir) => all.filter(f).sort((a, b) => dir * (by(a) - by(b)) || b.season - a.season || (a.name < b.name ? -1 : 1)).slice(0, n);
    const titleRows = all.filter(r => r.title);
    const bySeason = {}; titleRows.forEach(r => { (bySeason[r.season] = bySeason[r.season] || []).push(r); });
    const sum = {}; all.forEach(r => { const s = sum[r.pid] = sum[r.pid] || { pid: r.pid, name: r.name, seasons: 0, trophies: 0, champs: 0, last: 0 }; s.seasons++; s.trophies += r.trophies; s.champs += r.champion ? 1 : 0; if (r.season >= s.last) { s.last = r.season; s.name = r.name; } });
    return Object.freeze({
      seasons: seasons(all),
      mostTrophies: top(r => r.trophies > 0, r => r.trophies, -1),          // most trophies in one season
      bestLeg: top(r => r.bestLeg > 0, r => r.bestLeg, 1),                  // lowest darts wins
      bestAverage: top(r => r.bestAvg > 0, r => r.bestAvg, -1),
      nineDarters: top(r => r.n9 > 0, r => r.n9, -1),
      mostEarnings: top(r => r.earnings > 0, r => r.earnings, -1),
      mastersChampions: all.filter(r => r.champion).sort((a, b) => b.season - a.season || (a.name < b.name ? -1 : 1)).slice(0, n),
      seasonChampions: Object.keys(bySeason).map(Number).sort((a, b) => b - a).map(s => bySeason[s].sort((x, y) => y.tier - x.tier || y.trophies - x.trophies || y.avg - x.avg)[0]).slice(0, n),
      regulars: Object.keys(sum).map(k => sum[k]).filter(s => s.seasons > 1).sort((a, b) => b.seasons - a.seasons || b.trophies - a.trophies || (a.name < b.name ? -1 : 1)).slice(0, n)   // played several seasons (each started fresh)
    });
  }
  // a player's own past seasons, newest first (read-only history)
  const history = (rows, pid) => clean(rows).filter(r => r.pid === pid).sort((a, b) => b.season - a.season);
  const API = { clean, seasons, leaderboard, hallOfFame, history };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_ARCHIVE = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
