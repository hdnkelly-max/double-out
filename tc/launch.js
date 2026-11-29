/* SEASON 4 LAUNCH CONFIG (Career, wip/s4/launch-plan.md §3). Runs first, in the page head, before game4.js, and makes ONE frozen decision
   that every part of the game reads: which season you're in, whether Season 4 rules are on, and which save slot (namespace) they use. So
   Season 4 rules always mean the Season 4 save; "S4 rules in the S3 save" can't happen once the launch is on.

   THE SWITCH: LAUNCH_ON below (false until launch day; Q&D flips it, one line). While it's false, window.TOPS_LAUNCH is null and nothing in
   the game changes (the ?s4=1 test flag works exactly as today). Staging can try the launch build with ?s4launch=1 (sticks; ?s4launch=0 off).

   With the launch on:
     no parameter, an old tops_s4='0' or '1'   -> Season 4 (the old test key is ignored, so no tester is pinned to Season 3)
     ?s4=0                                     -> the Season 3 archive, read-only: it plays on this device, never saves to the server, and
                                                  its practice goes to its own local slot (the preserved Season 3 local save is never changed)
     ?s4=1                                     -> back to Season 4
   The launch's own key is tops_s4L. */
(function () {
  'use strict';
  const LAUNCH_ON = false;   // launch day: true (Q&D, one line)
  let on = LAUNCH_ON;
  try { const t = new URLSearchParams(location.search).get('s4launch'); if (t === '1' || t === '0') localStorage.setItem('tops_s4launch_test', t); if (localStorage.getItem('tops_s4launch_test') === '1') on = true; } catch (e) {}
  if (!on) { window.TOPS_LAUNCH = null; return; }
  let s4 = true;
  try { const q = new URLSearchParams(location.search).get('s4'); if (q === '0' || q === '1') localStorage.setItem('tops_s4L', q); s4 = localStorage.getItem('tops_s4L') !== '0'; } catch (e) {}
  const NS4 = { key: 'doubleout_s4', table: 'tops_saves_s4', rpc: 'tops_save4_put', bak: 'tops_career_bak_s4', lb: 'tops_players_s4', lbRpc: 'tops_upsert4', season: 4 };
  // the archive: Season 3's server objects (read-only after migration A), a separate local slot seeded from the Season 3 local save
  const NS3 = { key: 'tops_s3_archive_play', table: 'tops_saves_s3', rpc: 'tops_save3_put', bak: 'tops_career_bak_s3_archive', lb: 'tops_players_s3', lbRpc: 'tops_upsert3', season: 3, readOnly: true };
  if (!s4) { try { if (localStorage.getItem(NS3.key) == null && localStorage.getItem('doubleout_s3') != null) localStorage.setItem(NS3.key, localStorage.getItem('doubleout_s3')); } catch (e) {} }
  window.TOPS_LAUNCH = Object.freeze({ on: true, season: s4 ? 4 : 3, s4, archive: !s4, ns: Object.freeze(s4 ? NS4 : NS3) });
  window.TOPS_S4FLAG = s4;
})();
