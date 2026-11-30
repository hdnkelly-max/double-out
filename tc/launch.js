/* SEASON 4 LAUNCH CONFIG (Career, wip/s4/launch-plan.md §3). Runs first, in the page head, before game4.js, and makes ONE frozen decision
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
   SEASON 4 LOCAL SLOTS ARE PER ACCOUNT: doubleout_s4:<user id>, or doubleout_s4:guest signed out. The slot key follows the account in use
   (TOPS_LAUNCH.setWho, called by tc/rollover.js when an account signs in), so one account's career is never written into another's. */
(function () {
  'use strict';
  const LAUNCH_ON = false;   // launch day: true (Q&D, one line)
  const STAGING = false;     // build.js sets true only for TOPS_GAME4_LAUNCH=1 builds
  const MAINT = false;       // build.js sets true only for TOPS_MAINT=1 builds (the maintenance build)
  let on = LAUNCH_ON || MAINT;
  if (STAGING && !MAINT) { try { const t = new URLSearchParams(location.search).get('s4launch'); if (t === '1' || t === '0') localStorage.setItem('tops_s4launch_test', t); if (localStorage.getItem('tops_s4launch_test') === '1') on = true; } catch (e) {} }
  if (!on) { window.TOPS_LAUNCH = null; return; }
  let s4 = true;   // ?s4=0 opens the Season 3 archive for THIS page load only (never sticky: no one can get stuck in it)
  try { s4 = !MAINT && new URLSearchParams(location.search).get('s4') !== '0'; } catch (e) { s4 = !MAINT; }
  let who = 'guest'; try { who = localStorage.getItem('tops_s4_who') || 'guest'; } catch (e) {}
  const NS4 = { table: 'tops_saves_s4', rpc: 'tops_save4_put', bak: 'tops_career_bak_s4', lb: 'tops_players_s4', lbRpc: 'tops_upsert4', season: 4 };
  Object.defineProperty(NS4, 'key', { enumerable: true, get: () => 'doubleout_s4:' + who });
  // the archive: Season 3's server objects (read-only after migration A), a separate local slot seeded from the Season 3 local save
  const NS3 = { key: 'tops_s3_archive_play', table: 'tops_saves_s3', rpc: 'tops_save3_put', bak: 'tops_career_bak_s3_archive', lb: 'tops_players_s3', lbRpc: 'tops_upsert3', season: 3, readOnly: true };
  if (!s4) { try { if (localStorage.getItem(NS3.key) == null && localStorage.getItem('doubleout_s3') != null) localStorage.setItem(NS3.key, localStorage.getItem('doubleout_s3')); } catch (e) {} }
  const setWho = id => { if (!s4) return false; const w = id ? String(id) : 'guest'; if (!/^[0-9a-f-]{36}$|^guest$/.test(w)) return false; who = w; try { localStorage.setItem('tops_s4_who', w); } catch (e) {} return true; };
  window.TOPS_LAUNCH = Object.freeze({ on: true, staging: STAGING && !LAUNCH_ON && !MAINT, maint: MAINT, season: s4 ? 4 : 3, s4, archive: !s4, ns: Object.freeze(s4 ? NS4 : NS3), who: () => who, setWho });
  window.TOPS_S4FLAG = s4;
  // the maintenance notice: always on top in the maintenance build, says what's happening and what's safe; "Check again" reloads (the
  // fixed release replaces this build at the same address)
  if (MAINT) { const show = () => { if (document.getElementById('s4Maint')) return; const d = document.createElement('div'); d.id = 's4Maint'; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483000;background:#14151a;color:#fff;border-bottom:2px solid #e1262d;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;font:600 14px/1.35 Inter,system-ui,sans-serif;display:flex;gap:12px;align-items:center';
      d.innerHTML = '<div style="flex:1"><b style="display:block;font-size:15px">Season 4 is paused for a short fix</b><span style="color:#c9ccd2">Your career is safe. Practise on the Season 3 archive meanwhile: nothing here saves to Season 4.</span></div><button type="button" style="min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid #fff;background:none;color:#fff;font:700 13px Inter,system-ui,sans-serif">Check again</button>';
      d.querySelector('button').onclick = () => { try { location.reload(); } catch (e) {} }; document.body.appendChild(d);
      // it never hides the game for long: after 8 s (or a tap on the text) it folds into a slim strip under the safe area, so the game's
      // own top bar stays usable; tapping the strip opens it again (ChatGPT maint r1 P2)
      const fold = on => { d.dataset.fold = on ? '1' : ''; const t = d.firstElementChild; t.querySelector('span').style.display = on ? 'none' : ''; d.querySelector('button').style.display = on ? 'none' : '';
        d.style.padding = on ? 'calc(2px + env(safe-area-inset-top,0px)) 12px 2px' : 'calc(10px + env(safe-area-inset-top,0px)) 16px 10px'; t.querySelector('b').style.fontSize = on ? '11px' : '15px'; d.style.opacity = on ? '.92' : '1'; };
      d.firstElementChild.onclick = () => fold(!d.dataset.fold); setTimeout(() => fold(true), 8000); window.TOPS_MAINT_FOLD = fold; };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show); }
})();
