/* TOPS LOOK · 50 STUDIO 0: the switch for the walk-on studio, the flight studio and the TV presentation (files 50studio1 to 7). OFF unless ?studio=1 (kept for the tab; ?studio=0 ends it), until the critic
   has passed stills of it in the game. Off = none of those files runs: the walk-on is the one in tc/core.js, flights and match-up cards are as they were. Turn it on for everyone: ON = true. */
(function () {
  'use strict'; if (!window.TOPS_LOOK) return; const ON = false; let v = ON;
  try { const q = new URLSearchParams(location.search).get('studio'), k = 'tops_studio'; if (q === '1' || q === '0') sessionStorage.setItem(k, q); const s = q || sessionStorage.getItem(k); if (s === '1') v = true; else if (s === '0') v = false; } catch (e) {}
  window.TOPS_STUDIO_ON = v;
})();
