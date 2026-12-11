/* S4 RING (backlog 14, timing ring comprehension). DEFAULT ON, kill switch ?ring=0 (sticks for the tab like ?pace=0). Presentation only:
   no throw timing, no scoring, no release-to-result logic is touched. Off = src: no style, no element, no observer, and the pad says what it said.
   What was unclear (first match, audit of the pull pad):
   1. While you hold, the pad said "Release when the ring turns green". The ring on the board is cream and only flashes lime for a moment in the
      perfect window, and only on Rookie and Club offline. On other levels it never turns green, so the line sent a new player looking for a colour.
      Now it says "Let go at the smallest ring": true at every level, and it is the whole rule (the ring shrinks, then opens again).
   2. The pad line turns lime inside the release window ("Now · let go"), the same lime as the ring's own flash. (The timing bar is hidden since
      the v3 release cue: the ring is the cue, so nothing about the bar is touched.)
   3. First 2 darts ever (save.totThrows < 2): one extra line while the pull builds, "Release at the smallest ring. Red means late.", gone when
      the window opens, the dart is let go, or the pad is anything but pulling. After that dart the hint never shows again. It says nothing about
      colour for the good release, because the lime flash is Rookie and Club only; red (late) is true at every level.
   Own file: this one, plus one call in game4.js feelPadTick for the pull line (TOPS_RING.pullLabel). */
(function (root) {
  'use strict';
  const RING_DEFAULT_ON = true;   // <<< ?ring=1 / ?ring=0 override it for a test
  const HINT_DARTS = 2;           // the hint shows while save.totThrows is under this
  const LABEL = 'Let go at the smallest ring';
  const HINT = 'Release at the smallest ring. Red means late.';
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('ring'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_ring', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_ring'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return RING_DEFAULT_ON; };
  const ENABLED = readFlag();
  const api = { enabled: ENABLED, LABEL, HINT, HINT_DARTS, pullLabel: n => LABEL, hintFor: n => (n | 0) < HINT_DARTS ? HINT : '' };
  root.TOPS_RING = api;
  if (!ENABLED || !root.document) return;
  const doc = root.document;
  const css = '.pa-ringhint{display:none}'
    + 'body.lk-match .pa-ringhint{display:block;position:absolute;left:18px;right:18px;top:34px;z-index:2;text-align:center;font:700 11px/1.3 Manrope,sans-serif;letter-spacing:.06em;text-transform:none;color:#c6f36b;text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.8);opacity:0;transition:opacity .15s;pointer-events:none}'
    + 'body.lk-match.ring-hint .pa.pulling:not(.inwin) .pa-ringhint{opacity:1}'
    + 'body .pa.inwin #paLabel{color:#c6f36b!important}';
  function boot() {
    const pa = doc.getElementById('pullArea'); if (!pa || pa.querySelector('.pa-ringhint')) return;
    const st = doc.createElement('style'); st.id = 'ring-css'; st.textContent = css; doc.head.appendChild(st);
    const h = doc.createElement('div'); h.className = 'pa-ringhint'; h.setAttribute('aria-hidden', 'true'); h.textContent = HINT; pa.appendChild(h);
    let last = '';
    const sync = () => { const cl = pa.className; if (cl === last) return; last = cl; if (!/\bpulling\b/.test(cl)) return;
      let n = 99; try { n = (typeof save !== 'undefined' && save) ? (save.totThrows | 0) : 99; } catch (e) {} doc.body.classList.toggle('ring-hint', n < HINT_DARTS && (!root.TOPS_TIPS || root.TOPS_TIPS.on())); };
    new root.MutationObserver(sync).observe(pa, { attributes: true, attributeFilter: ['class'] }); sync(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
