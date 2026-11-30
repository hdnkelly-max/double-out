/* S4 HAPTICS ON iPHONE (Experience, behind ?s4=1; Producer 22:15 "every dopamine moment must have a haptic"). Every buzz in the game (the
   level-up, prize money, NEW BEST, rival, promotion, house payoff, pack rip, Engine's 180 / checkout) calls navigator.vibrate, which
   Safari on iPhone does not have, so none of them were felt on Hayden's phone. Since iOS 18, toggling a native switch control
   (<input type="checkbox" switch>) plays the system's haptic tick, also from script. This fills navigator.vibrate in where it's missing:
   each 'on' segment of the pattern becomes one tick (a long one, two), so every existing call works with no other change.
   The game's own haptics setting (save.haptics === false) is checked by the callers as before; this checks it too. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG || typeof navigator === 'undefined' || typeof navigator.vibrate === 'function') return;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios && !window.TOPS_HAPTIC_FORCE) return;   // FORCE: tests only
  let lab = null, last = 0, n = 0;
  const el = () => { if (lab && lab.isConnected) return lab; const w = document.createElement('div'); w.setAttribute('aria-hidden', 'true');
    w.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    w.innerHTML = '<input type="checkbox" switch id="s4HapSw" tabindex="-1"><label for="s4HapSw">.</label>'; document.body.appendChild(w); lab = w.querySelector('label'); return lab; };
  const tick = () => { const now = performance.now(); if (now - last < 28) return; last = now; try { el().click(); n++; } catch (e) {} };
  function vibrate(p) {
    try { if (typeof save !== 'undefined' && save && save.haptics === false) return true; } catch (e) {}
    const a = Array.isArray(p) ? p : [p]; let t = 0;
    a.forEach((ms, i) => { ms = +ms || 0; if (i % 2 === 0 && ms > 0) { const at = t; setTimeout(tick, at); if (ms >= 40) setTimeout(tick, at + 32); } t += ms; });
    return true; }
  try { navigator.vibrate = vibrate; } catch (e) { try { Object.defineProperty(Navigator.prototype, 'vibrate', { value: vibrate, configurable: true }); } catch (x) {} }
  window.TOPS_S4HAPTIC = { ticks: () => n, vibrate };
})();
