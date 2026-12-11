/* S4 DECIDER (backlog 42, wk-decider): the last leg of a match looks like the last leg. DEFAULT ON, ?decider=0 turns it off (kept in the session).
   Presentation only. It reads the match (S) and never writes to it: no scoring, turn order, throw logic, timers on the game or save field is touched.
   Deciding = two sides, a match of more than one leg, and both sides one leg from winning (1-1 in a best of 3, 2-2 in a best of 5 ...).
   In sets, both sides on toWin-1 sets and legs-1 legs. Not in practice, drills, bull-off, or 3+ player games.
   1 A gold rim on the scoreboard (the S4 board in its shadow root, or the classic one) and a gold "Decider" tag in the middle cell, from the moment the leg is set up (behind the leg card) to the end of the match.
   2 A banner, DECIDING LEG / Next leg wins the match, that slides in over the board at the first turn of the leg, holds 1.6 s and leaves.
     It never takes a tap (pointer-events none), never holds the game (no busy flag, no delay) and is the same whoever starts. Reduced motion: a plain fade.
   Off = src: the module installs nothing, no wrapper, no style, no node. */
(function (root) {
  'use strict';
  const DECIDER_DEFAULT_ON = true;   // <<< the one line a release flips. ?decider=1 / ?decider=0 in the page still override it
  const HOLD_MS = 1600;

  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('decider'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_decider', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_decider'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DECIDER_DEFAULT_ON; };

  // pure: is this match state in its deciding leg? s = the game's S (read only)
  function deciding(s) {
    try {
      if (!s || s.done || s.practice || s.drill || s.bull || !s.p || s.p.length !== 2) return false;
      const z = s.s4 && s.s4.sets;
      if (z) return z.won.every(x => x === z.toWin - 1) && s.p.every(p => p.legs === z.legs - 1) && (z.toWin > 1 || z.legs > 1);
      const need = Math.ceil((s.bestOf || 1) / 2);
      return need >= 2 && s.p.every(p => (p.legs | 0) === need - 1);
    } catch (e) { return false; } }

  const CSS = 'body.dcd-on .sb{box-shadow:0 -2px 16px rgba(242,193,78,.32),0 -10px 28px rgba(0,0,0,.4)!important}'
    + 'body.dcd-on .sb::before{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid var(--tk-gold,#F2C14E);border-bottom:0;pointer-events:none;z-index:6;box-sizing:border-box}'
    + 'body.dcd-on #sbMid small{font-size:0!important;line-height:0!important;letter-spacing:0!important}'
    + 'body.dcd-on #sbMid small::after{content:"Decider";font:800 10px/1 "Barlow Condensed",system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--tk-gold,#F2C14E)}'
    + 'body.dcd-on #sbMid b{color:var(--tk-gold,#F2C14E)!important}'
    + '.dcd-ban{position:fixed;left:50%;bottom:calc(var(--lk-sb,128px) + var(--lk-pull,0px) + 14px);transform:translate(-50%,0);z-index:60;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 22px 8px;border-radius:12px;'
    + 'background:linear-gradient(180deg,rgba(34,28,12,.94),rgba(16,14,8,.94));border:1.5px solid var(--tk-gold,#F2C14E);box-shadow:0 6px 22px rgba(0,0,0,.5),0 0 18px rgba(242,193,78,.28);white-space:nowrap;max-width:92vw;box-sizing:border-box;animation:dcdIn .22s cubic-bezier(.2,.9,.3,1) both}'
    + '.dcd-ban b{font:800 26px/1 "Barlow Condensed",system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--tk-gold,#F2C14E)}'
    + '.dcd-ban small{font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.04em;color:#e9e2cc}'
    + '.dcd-ban.dcd-out{animation:dcdOut .3s ease-in both}'
    + '@keyframes dcdIn{from{opacity:0;transform:translate(-50%,14px) scale(.96)}to{opacity:1;transform:translate(-50%,0) scale(1)}}'
    + '@keyframes dcdOut{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-6px)}}'
    + '@media (max-height:680px){.dcd-ban{padding:6px 18px 6px}.dcd-ban b{font-size:22px}.dcd-ban small{font-size:11px}}'
    + '@media (prefers-reduced-motion:reduce){.dcd-ban,.dcd-ban.dcd-out{animation:none}.dcd-ban.dcd-out{opacity:0;transition:opacity .2s}}';

  let ENABLED = false, last = null, timer = 0, styled = false;
  const on = () => ENABLED;
  const sNow = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };
  const legSum = s => s.p.reduce((a, p) => a + (p.legs | 0), 0) + (s.s4 && s.s4.sets ? s.s4.sets.won[0] + s.s4.sets.won[1] : 0);

  function clearBanner() { if (timer) { clearTimeout(timer); timer = 0; } const o = document.getElementById('decBanner'); if (o) o.remove(); }
  // sit just above whichever scoreboard is on screen: the S4 board (inside #s4Boards' shadow root) or the classic .sb
  function panel() { const h = document.getElementById('s4Boards'), q = h && !h.hidden && h.shadowRoot && h.shadowRoot.querySelector('.pan,.cpt'); return q || document.querySelector('.sb'); }
  function place(el) { try { const q = panel(), r = q && q.getBoundingClientRect(); if (r && r.height > 0 && r.top > 0) el.style.bottom = Math.round(root.innerHeight - r.top + 10) + 'px'; } catch (e) {} }
  // the S4 board lives in a shadow root: its rim and tag come from a style in that root, switched by data-dcd on the host
  const SHADOW = ':host([data-dcd]) .pan,:host([data-dcd]) .cpt{border-color:var(--gold,#f2c14e)!important;box-shadow:0 0 0 1px var(--gold,#f2c14e),0 0 20px rgba(242,193,78,.34)}'
    + ':host([data-dcd]) .mid .big{color:var(--gold,#f2c14e)}'
    + ':host([data-dcd]) .mid>small:first-child{font-size:0}:host([data-dcd]) .mid>small:first-child::after{content:"Decider";font:800 10px/1 \'Barlow Condensed\',Inter,system-ui,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:var(--gold,#f2c14e)}';
  function shadowTag(on) { try { const h = document.getElementById('s4Boards'); if (!h) return; h.toggleAttribute('data-dcd', on); const sr = h.shadowRoot; if (sr && !sr.getElementById('dcdShadow')) { const st = document.createElement('style'); st.id = 'dcdShadow'; st.textContent = SHADOW; sr.appendChild(st); } } catch (e) {} }
  function banner() {
    clearBanner(); const el = document.createElement('div'); el.id = 'decBanner'; el.className = 'dcd-ban'; el.setAttribute('role', 'status');
    el.innerHTML = '<b>Deciding leg</b><small>Next leg wins the match</small>'; document.body.appendChild(el);
    place(el); [140, 500, 1000].forEach(ms => setTimeout(() => { if (el.isConnected) place(el); }, ms));   // the board redraws for the first turn: measure again
    timer = setTimeout(() => { el.classList.add('dcd-out'); timer = setTimeout(() => { el.remove(); timer = 0; }, 320); }, HOLD_MS); }
  function css() { if (styled) return; styled = true; const st = document.createElement('style'); st.id = 'decStyle'; st.textContent = CSS; document.head.appendChild(st); }

  // rim: follows the state. banner: once per leg, at the leg's first turn.
  function sync(turn) {
    const s = sNow(), d = deciding(s); document.body.classList.toggle('dcd-on', d); shadowTag(d);
    if (!d) { if (!s || s.done) clearBanner(); if (s && !s.done) last = null; return; }
    if (!turn) return; const k = { s, n: legSum(s) };
    if (last && last.s === k.s && last.n === k.n) return; last = k; banner(); }

  function install(force) {
    ENABLED = force == null ? readFlag() : !!force; if (!ENABLED || typeof document === 'undefined') return false;
    if (typeof startTurn !== 'function' || typeof endLeg !== 'function' || typeof endMatch !== 'function') return false;
    css();
    const _st = startTurn, _el = endLeg, _em = endMatch;
    startTurn = function () { const r = _st.apply(this, arguments); if (ENABLED) { try { sync(true); } catch (e) {} } return r; };
    endLeg = function () { const r = _el.apply(this, arguments); if (ENABLED) { try { sync(false); } catch (e) {} } return r; };
    endMatch = function () { const r = _em.apply(this, arguments); try { document.body.classList.remove('dcd-on'); shadowTag(false); last = null; clearBanner(); } catch (e) {} return r; };
    return true; }

  const API = { DECIDER_DEFAULT_ON, HOLD_MS, deciding, install, on, setOn: v => { ENABLED = !!v; if (!ENABLED) { try { document.body.classList.remove('dcd-on'); shadowTag(false); clearBanner(); } catch (e) {} } return ENABLED; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_DECIDER = API;
  install();
})(typeof window !== 'undefined' ? window : this);
