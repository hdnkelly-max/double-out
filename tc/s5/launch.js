/* THE SEASON. ONE NUMBER: SEASON_NO below. Season 5 (24 Dec 2026, Hayden: "Package it as season 5, clear all saves and results") is 5. Every season-
   numbered name in the game (the save slot, the tables, the functions, the stamps in the save, the words on screen) is made from it here, so an
   older save can't be read as this season's: it lives under another name on the phone and on the server. Next season = 6, plus sql/s6/.
     TOPS_LAUNCH.season 5 | .name 'The Great Hall' | .title 'Season 5: The Great Hall' | .f the save's stamps | .pre the device-key prefix
   "Season 4 rules" below (.s4, TOPS_S4FLAG, ?s4=0) means the career RULE SET that Season 4 introduced and Season 5 keeps; it is not the season
   on the calendar. Runbook: docs/look/SEASON5.md.

   Written for the Season 4 launch (Career, wip/s4/launch-plan.md §3). Runs first, in the page head, before game4.js, and makes ONE frozen decision
   that every part of the game reads: which season you're in, whether Season 4 rules are on, and which save slot (namespace) they use. So
   Season 4 rules always mean the Season 4 save; "S4 rules in the S3 save" can't happen once the launch is on.

   THE SWITCH: LAUNCH_ON below (false until launch day; Q&D flips it, one line). build.js refuses to build LAUNCH_ON = true unless game4.js
   carries the launch edit (wip/s4/game4_launch.patch), so a release can't run Season 4 rules on the Season 3 slot. While it's false,
   window.TOPS_LAUNCH is null and nothing in the game changes (the ?s4=1 test flag works exactly as today).
   STAGING: only a staging build (TOPS_GAME4_LAUNCH=1, which build.js turns STAGING on for) honours ?s4launch=1; a production build ignores it.
   MAINT: the MAINTENANCE BUILD (build.js with TOPS_MAINT=1; launch plan §1). It goes up instead of the release when the client itself is
   broken: everyone gets the Season 3 archive, read-only (never a Season 4 save, no ?s4 escape), and the paused notice. It never reads or
   writes a Season 4 slot, so unsent Season 4 progress on a device waits untouched for the fixed release.

   With the launch on:
     no parameter, an old tops_s4='0' or '1'   -> Season 4 (the old test key is ignored, so no tester is pinned to Season 3)
     ?s4=0                                     -> the Season 3 archive, read-only: it plays on this device, never saves to the server, and
                                                  its practice goes to its own local slot (the preserved Season 3 local save is never changed)
     (?s4=0 lasts for that page load only; any normal open is Season 4)
   LOCAL SLOTS ARE PER SEASON AND PER ACCOUNT: doubleout_s5:<user id>, or doubleout_s5:guest signed out. The slot key follows the account in use
   (TOPS_LAUNCH.setWho, called by tc/rollover.js when an account signs in), so one account's career is never written into another's. */
(function () {
  'use strict';
  const SEASON_NO = 5, SEASON_NAME = 'The Great Hall';
  const GEN = '';   // '' the first launch. Launching Season 5 AGAIN after an undo: 'b', then 'c' (docs/look/SEASON5.md, "Launching again"). The phone's slot and notes get a new name, so a career from the undone launch can't meet the new one
  const LAUNCH_ON = true;   // launch day: true (Q&D, one line)
  const STAGING = false;     // build.js sets true only for TOPS_GAME4_LAUNCH=1 builds
  const MAINT = false;       // build.js sets true only for TOPS_MAINT=1 builds (the maintenance build)
  let on = LAUNCH_ON || MAINT;
  if (STAGING && !MAINT) { try { const t = new URLSearchParams(location.search).get('s4launch'); if (t === '1' || t === '0') localStorage.setItem('tops_s4launch_test', t); if (localStorage.getItem('tops_s4launch_test') === '1') on = true; } catch (e) {} }
  if (!on) { window.TOPS_LAUNCH = null; return; }
  let s4 = true;   // ?s4=0 opens the Season 3 archive for THIS page load only (never sticky: no one can get stuck in it)
  try { s4 = !MAINT && new URLSearchParams(location.search).get('s4') !== '0'; } catch (e) { s4 = !MAINT; }
  const N = SEASON_NO, PRE = 'tops_s' + N + GEN + '_', WHOK = PRE + 'who', IDRE = /^[0-9a-f-]{36}$|^guest$/;
  // whose slot: this season's own mark, else whoever last used last season's game on this phone (so a signed-in player isn't taken for a guest on the first open)
  let who = 'guest'; try { who = localStorage.getItem(WHOK) || localStorage.getItem('tops_s' + (N - 1) + '_who') || 'guest'; if (!IDRE.test(who)) who = 'guest'; } catch (e) {}
  const slotOf = (w, n) => 'doubleout_s' + (n && n !== N ? n : N + GEN) + ':' + w;
  const NS4 = { table: 'tops_saves_s' + N, rpc: 'tops_save' + N + '_put', init: 'tops_init' + N, mine: 'tops_s' + (N - 1) + '_mine', conflict: 'tops_s' + N + '_conflict_put', bak: 'tops_career_bak_s' + N,
    lb: 'tops_players_s' + N, lbRpc: 'tops_upsert' + N, bestleg: 'tops_bestleg_s' + N, mp: 'tops_mp_results_s' + N, season: N };
  Object.defineProperty(NS4, 'key', { enumerable: true, get: () => slotOf(who) });
  // the stamps in the save: a save says which season it was born in, and carries last season's summary
  const F = Object.freeze({ schema: 'schema' + N, born: 'born' + N, reset: 'reset' + N, sum: 's' + (N - 1) + 'sum' });
  // the archive: Season 3's server objects (read-only after migration A), a separate local slot seeded from the Season 3 local save
  const NS3 = { key: 'tops_s3_archive_play', table: 'tops_saves_s3', rpc: 'tops_save3_put', bak: 'tops_career_bak_s3_archive', lb: 'tops_players_s3', lbRpc: 'tops_upsert3', bestleg: 'tops_bestleg_s3', mp: 'tops_mp_results', season: 3, readOnly: true };
  if (!s4) { try { if (localStorage.getItem(NS3.key) == null && localStorage.getItem('doubleout_s3') != null) localStorage.setItem(NS3.key, localStorage.getItem('doubleout_s3')); } catch (e) {} }
  const setWho = id => { if (!s4) return false; const w = id ? String(id) : 'guest'; if (!IDRE.test(w)) return false; try { localStorage.setItem(WHOK, w); if (localStorage.getItem(WHOK) !== w) return false; } catch (e) { return false; } who = w; return true; };   // stored and read back, or nothing changes: a mark that isn't there would open another account's slot on the next load
  window.TOPS_LAUNCH = Object.freeze({ on: true, staging: STAGING && !LAUNCH_ON && !MAINT, maint: MAINT, season: s4 ? N : 3, now: N, name: SEASON_NAME, title: 'Season ' + N + ': ' + SEASON_NAME, f: F, pre: PRE, slotOf, s4, archive: !s4, ns: Object.freeze(s4 ? NS4 : NS3), who: () => who, setWho, hdr: s4 ? Object.freeze({ 'X-Client-Info': 'tops-s' + N }) : null });   // hdr: every call to the server says which season this page plays (sql/s5/B tops_page_season). A header the library sends anyway, so nothing new for a browser to ask about
  window.TOPS_S4FLAG = s4;
  /* a page of an earlier season can be the one that leads here (a tab left open, a match about to start when the release lands). What it left behind belongs to
     that season: the match hand-over in this tab, and the little notes on this phone (last match, best leg notice, new-card count). They are dropped once per tab and
     once per phone, before anything reads them. The saves themselves are never touched here. The trophy photos exist only on the phone, so they are put aside, not deleted. */
  if (s4) {
    try { const T = 'tops_season_tab'; if (sessionStorage.getItem(T) !== String(N)) { ['tops_reset_go', 'tops_reset', 'tops_s4load', 'tops_s4rv', 'tops_town_back', 'tops_town_betnote'].forEach(k => sessionStorage.removeItem(k)); sessionStorage.setItem(T, String(N)); } } catch (e) {}
    try { const D = PRE + 'dev'; if (localStorage.getItem(D) == null) { const W = 'tops_s4_wall', keep = W + ':s' + (N - 1), w = localStorage.getItem(W); localStorage.setItem(D, new Date().toISOString());
        Object.keys(localStorage).filter(k => /^tops_(lastdeb|s4p_bestleg|s3_bl|s3_seen|s4hh_cards|s4hh_msg|s4hh_v|s4hs_tab_.*)$/.test(k)).forEach(k => localStorage.removeItem(k));
        if (w != null) { localStorage.removeItem(W); try { if (localStorage.getItem(keep) == null) localStorage.setItem(keep, w); } catch (e) { localStorage.setItem(W, w); } } } } catch (e) {}
  }
  // the maintenance notice: always on top in the maintenance build, says what's happening and what's safe; "Check again" reloads (the
  // fixed release replaces this build at the same address)
  if (MAINT) { const show = () => { if (document.getElementById('s4Maint')) return; const d = document.createElement('div'); d.id = 's4Maint'; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483000;background:#14151a;color:#fff;border-bottom:2px solid #e1262d;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;font:600 14px/1.35 Inter,system-ui,sans-serif;display:flex;gap:12px;align-items:center';
      d.innerHTML = '<div style="flex:1"><b style="display:block;font-size:15px">Season ' + N + ' is paused for a short fix</b><span style="color:#c9ccd2">Your career is safe. Practise on the Season 3 archive meanwhile: nothing here saves to Season ' + N + '.</span></div><button type="button" style="min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid #fff;background:none;color:#fff;font:700 13px Inter,system-ui,sans-serif">Check again</button>';
      d.querySelector('button').onclick = () => { try { location.reload(); } catch (e) {} }; document.body.appendChild(d);
      // it never hides the game for long: after 8 s (or a tap on the text) it folds into a slim strip under the safe area, so the game's
      // own top bar stays usable; tapping the strip opens it again (ChatGPT maint r1 P2)
      const fold = on => { d.dataset.fold = on ? '1' : ''; const t = d.firstElementChild; t.querySelector('span').style.display = on ? 'none' : ''; d.querySelector('button').style.display = on ? 'none' : '';
        d.style.padding = on ? 'calc(2px + env(safe-area-inset-top,0px)) 12px 2px' : 'calc(10px + env(safe-area-inset-top,0px)) 16px 10px'; t.querySelector('b').style.fontSize = on ? '11px' : '15px'; d.style.opacity = on ? '.92' : '1'; };
      d.firstElementChild.onclick = () => fold(!d.dataset.fold); setTimeout(() => fold(true), 8000); window.TOPS_MAINT_FOLD = fold; };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show); }
})();
