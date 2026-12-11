/* HUD readability (backlog 72 and 41), DEFAULT ON, kill switch ?hud=0 (sticks for the tab; ?hud=1 turns it back on; needs the S4 match flag too). Installs the stylesheet and html.hud2; the bug itself is drawn by tc/s4bug.js (hudHtml).
   Flag off: this file does nothing (no style element, no class), and tc/s4bug.js never reaches its hud code. */
(function () {
  'use strict';
  const HUD_DEFAULT_ON = true;   // <<< the one line a release flips
  const on = (() => { try { const q = new URLSearchParams(location.search).get('hud'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_hud', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_hud'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return HUD_DEFAULT_ON; })();
  if (!on) return;
  const st = document.createElement('style'); st.id = 's4hudCss'; st.textContent = "__HUD_CSS__"; document.head.appendChild(st);
  document.documentElement.classList.add('hud2');
})();
