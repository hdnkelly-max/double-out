/* WHICH SEASON THIS PAGE PLAYS. Runs first, in the page head. The build carries Season 4's launch and save files and Season 5's; this picks one pair, once, before anything reads it.
     No mark on this phone            -> Season 4, exactly as today. That covers a release that is live before the Season 5 tables exist, or before the season is opened: no error, nothing different.
     The server says Season 5 is open -> the mark is stored and the page loads again as Season 5: straight away while the loader is up, otherwise when no match, creator, chat or lobby is on.
     The server says Season 4 again (the undo) -> the mark goes and the page loads again as Season 4, on the career it had.
     No answer, a missing function, offline, closed between the two (S5_MAINTENANCE) -> no change.
   The question is one word from tops_season_now() (sql/s5/B). Asked on opening, on coming back to the game, and once a minute. TOPS_SEASONPICK: { five, ask, state } */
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
  var early = function () { return !window.TOPS_BOOTEND; };   // the loader is still up
  var vis = function (id) { var e = document.getElementById(id); return !!(e && !e.hidden && e.getClientRects().length); };
  /* may this page load again now? The save layer says it for its own work (TOPS_S4SAVE.safe, in both seasons' rollover.js): during the loader too, where a sign-in can be half done. On top of that: no match, no lobby, no screen the player is in the middle of. */
  function free() { try { if (window.TOPS_RESETTING || sessionStorage.getItem('tops_reset_go')) return false; } catch (e) {}
    if (/access_token=|refresh_token=|[?&#]code=/.test(location.hash + location.search)) return false;   // back from the sign-in page: the library has not taken it yet
    try { var V = window.TOPS_S4SAVE; if (V && V.safe && !V.safe()) return false; } catch (e) { return false; } if (early()) return true;
    try { if (typeof S !== 'undefined' && S && !S.done) return false; } catch (e) {} try { if (window.NET && NET.room) return false; } catch (e) {}
    return !['creator', 'msg', 'lesson', 'friends', 'shop', 'skills', 'result', 'perk'].some(vis) && !document.querySelector('[aria-modal="true"],.tc-sheet,.tcpk,#s3Sheet'); }
  // a request that ends by itself
  function get(url, o, ms) { var c = typeof AbortController === 'function' ? new AbortController() : null, t; if (c) o.signal = c.signal; return Promise.race([fetch(url, o), new Promise(function (_, no) { t = setTimeout(function () { try { c && c.abort(); } catch (e) {} no(new Error('late')); }, ms); })]).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; }); }
  // three loads didn't get this phone into the right season: say so, with one way on. The button takes the page from the network under a new address, so no kept copy can answer
  function stuck() { if (document.getElementById('s5Stuck')) return; log('season_stuck', { five: five, to: last }); var d = document.createElement('div'); d.id = 's5Stuck'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:#0b0c0f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;padding:24px;font:500 16px/1.45 Barlow,system-ui,sans-serif';
    d.innerHTML = '<b style="font:400 34px/1.05 \'Bebas Neue\',Barlow,sans-serif;letter-spacing:.02em">' + (last ? 'Season 5 is open' : 'The season changed') + '</b><span style="max-width:300px;color:#c9ccd2">This phone still has the older game. Your career is safe. Close other TOPS tabs, then load the new one.</span><button type="button" style="min-height:52px;padding:0 28px;border:0;border-radius:10px;background:#E2232A;color:#fff;font:700 17px Barlow,system-ui,sans-serif">Load the new game</button>';
    d.querySelector('button').onclick = function () { try { sessionStorage.removeItem(RK); } catch (e) {} var q = location.search.replace(/([?&])fresh=\d+&?/, '$1').replace(/[?&]$/, ''); location.replace(location.pathname + q + (q ? '&' : '?') + 'fresh=' + Date.now() + location.hash); };
    (document.body || document.documentElement).appendChild(d); }
  var going = false;
  function later(to) { if (wait) return; wait = true; tmr = setInterval(function () { if (last !== to || to === five) { clearInterval(tmr); wait = false; return; } if (free()) { clearInterval(tmr); wait = false; move(to); } }, 1500); }
  function move(to) {
    if (going) return; if (!free()) return later(to);
    // at most three loads in ten minutes in one tab: a phone that doesn't get there is told, instead of loading for ever
    var now = Date.now(), m = []; try { m = JSON.parse(sessionStorage.getItem(RK) || '[]').filter(function (t) { return now - t < 600000; }); } catch (e) {} if (m.length >= 3) return stuck();
    going = true;   // the page itself first, past any kept copy, so the load that follows is the newest game there is
    get(location.pathname + location.search, { cache: 'reload' }, 5000).then(function (r) { return r.text(); }).catch(function () {}).then(function () { going = false; if (last !== to || to === five) return; if (!free()) return later(to);
      try { m.push(now); sessionStorage.setItem(RK, JSON.stringify(m)); if (to) localStorage.setItem(K, '5'); else localStorage.removeItem(K); if ((localStorage.getItem(K) === '5') !== to) return; } catch (e) { return; }   // the mark must really be there
      log('season_move', { to: to ? 5 : 4 }); try { location.reload(); } catch (e) {} }); }
  // every question has a number: an answer that comes in after a newer one is dropped
  var sent = 0, heard = 0;
  function ask() { if (FORCE !== null || typeof fetch !== 'function') return Promise.resolve(null); var n = ++sent;
    return get(URLB + '/rest/v1/rpc/tops_season_now', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}', cache: 'no-store' }, 8000)
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (st) { if (n < heard) return st || null; var to = /^S5_(ACTIVE|PAUSED)$/.test(st || '') ? true : /^S4_/.test(st || '') ? false : null; if (to === null) return st || null; heard = n; last = to; if (to !== five) move(to); return st; }).catch(function () { return null; }); }
  window.TOPS_SEASONPICK = { five: five, ask: ask, state: function () { return { five: five, last: last, waiting: wait, free: free() }; } };
  if (FORCE !== null) return; ask();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ask(); }); window.addEventListener('online', ask); window.addEventListener('pageshow', function (e) { if (e.persisted) ask(); });   // coming to the front, whichever season
  setInterval(function () { if (document.visibilityState !== 'hidden' && !wait) ask(); }, 60000);
})();
