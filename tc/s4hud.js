/* HUD readability (backlog 72 and 41), behind ?hud=1 (needs the S4 match flag too). Installs the stylesheet and html.hud2; the bug itself is drawn by tc/s4bug.js (hudHtml).
   Flag off: this file does nothing (no style element, no class), and tc/s4bug.js never reaches its hud code. */
(function () {
  'use strict';
  let on = false; try { on = new URLSearchParams(location.search).get('hud') === '1'; } catch (e) {}
  if (!on) return;
  const st = document.createElement('style'); st.id = 's4hudCss'; st.textContent = "__HUD_CSS__"; document.head.appendChild(st);
  document.documentElement.classList.add('hud2');
})();
