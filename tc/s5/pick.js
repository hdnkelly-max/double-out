/* WHICH SEASON THIS PAGE PLAYS. Runs first, in the page head. The build carries Season 4's launch and save files and Season 5's; this picks one pair, once, before anything reads it.
     No mark on this phone            -> Season 4, exactly as today. That covers a release that is live before the Season 5 tables exist, or before the season is opened: no error, nothing different.
     The server says Season 5 is open -> the mark is stored and the page loads again as Season 5: straight away while the loader is up, otherwise when no match, creator, chat or lobby is on.
     The server says Season 4 again (the undo) -> the mark goes and the page loads again as Season 4, on the career it had.
     No answer, a missing function, offline, closed between the two (S5_MAINTENANCE) -> no change.
   The question is one word from tops_season_now() (sql/s5/B). Asked on opening, on coming back to the game, and once a minute while Season 4 is on. TOPS_SEASONPICK: { five, ask, state } */
(function () {
  'use strict';
  var FORCE = null; /*TOPS_FORCE: the tests' build sets true*/
  var URLB = '__LBURL__', KEY = '__LBKEY__', K = 'tops_season_open', RK = 'tops_season_moves', five = false, wait = false, last = null, tmr = 0;
  try { five = localStorage.getItem(K) === '5'; } catch (e) {}
  if (FORCE !== null) five = FORCE;
  window.TOPS_GO5 = five;
  if (five) { try { document.documentElement.style.setProperty('--ssn', '"Season 5 \\2002The Great Hall"'); } catch (e) {} }
  else { try { var W = 'tops_s4_wall', aside = localStorage.getItem(W + ':s4'); if (aside != null) { if (localStorage.getItem(W) == null) { localStorage.setItem(W, aside); localStorage.removeItem(W + ':s4'); localStorage.removeItem('tops_s5_dev'); } } } catch (e) {} }   // back on Season 4: its trophy photos too
  var log = function (k, d) { try { window.TOPS_LOG && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  // the loader is still up = nobody is doing anything yet
  var early = function () { return !window.TOPS_BOOTEND; };
  var vis = function (id) { var e = document.getElementById(id); return !!(e && !e.hidden && e.getClientRects().length); };
  function free() { try { if (window.TOPS_RESETTING || sessionStorage.getItem('tops_reset_go')) return false; } catch (e) {} if (early()) return true;
    try { if (typeof S !== 'undefined' && S && !S.done) return false; } catch (e) {} try { if (window.NET && NET.room) return false; } catch (e) {}
    try { if (window.TOPS_S4SAVE && TOPS_S4SAVE.state && TOPS_S4SAVE.state().inflight) return false; } catch (e) {}
    return !['creator', 'msg', 'lesson', 'friends', 'shop', 'skills', 'result', 'perk'].some(vis) && !document.querySelector('[aria-modal="true"],.tc-sheet,.tcpk,#s3Sheet'); }
  function move(to) {
    if (!free()) { if (!wait) { wait = true; tmr = setInterval(function () { if (free()) { clearInterval(tmr); wait = false; if (last === to) move(to); } }, 1500); } return; }
    try {   // the mark must really be there, and at most three moves in ten minutes in one tab: a phone that can't store it stays where it is instead of loading for ever
      var now = Date.now(), m = JSON.parse(sessionStorage.getItem(RK) || '[]').filter(function (t) { return now - t < 600000; }); if (m.length >= 3) return; m.push(now); sessionStorage.setItem(RK, JSON.stringify(m));
      if (to) localStorage.setItem(K, '5'); else localStorage.removeItem(K); if ((localStorage.getItem(K) === '5') !== to) return; } catch (e) { return; }
    log('season_move', { to: to ? 5 : 4 }); try { location.reload(); } catch (e) {} }
  function ask() { if (FORCE !== null || typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(URLB + '/rest/v1/rpc/tops_season_now', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (st) { var to = /^S5_(ACTIVE|PAUSED)$/.test(st || '') ? true : /^S4_/.test(st || '') ? false : null; if (to === null) return st || null; last = to; if (to !== five) move(to); return st; }).catch(function () { return null; }); }
  window.TOPS_SEASONPICK = { five: five, ask: ask, state: function () { return { five: five, last: last, waiting: wait, free: free() }; } };
  if (FORCE !== null) return; ask();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ask(); }); window.addEventListener('online', ask);
  if (!five) setInterval(function () { if (document.visibilityState !== 'hidden' && !wait) ask(); }, 60000);
})();
