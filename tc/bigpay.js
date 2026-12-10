/* TOPS S4 big-score payoff (Engine, 11 Dec; behind ?bsp=1, S4 only). Spec: doc 156 weakness #1.
   What S4 already has (tc/s4max.js): the 180 moment (gold burst, slam, ring, sparks, boom) and the 100+ checkout slam. What it lacked: anything for the
   100 to 179 visits in between, which got only a bigger number. This adds that ladder: a cool edge flash for 100 to 139 and a red edge flash plus a ring for
   140 to 179. 180 and checkouts are left to s4max so nothing doubles up. Rules:
   - Looks only. It never touches the throw, the 660 ms timing, the rig, scoring or turn order. It adds no timer to the turn.
   - One fixed element, pointer-events:none, opacity and transform animations only (compositor). Removed 900 ms after it fires.
   - Off with prefers-reduced-motion (the callout still shows). Off unless ?bsp=1 AND TOPS_S4FLAG.
   - Wraps flash() (the callout call every visit already makes), so no new hook into the throw path. Every wrapper is try/catch. */
(function () {
  'use strict';
  if (window.TOPS_BSP_LOADED) return; window.TOPS_BSP_LOADED = true;
  const q = (() => { try { return new URLSearchParams(location.search).get('bsp'); } catch (e) { return null; } })();
  const on = () => q === '1' && !!window.TOPS_S4FLAG && !(window.LOOK && LOOK.rm);
  const css = `#bsPay{position:fixed;inset:0;z-index:60;pointer-events:none;contain:strict;overflow:hidden}
#bsPay i{position:absolute;inset:0;opacity:0;will-change:opacity}
#bsPay .bp-ring{position:absolute;left:50%;top:42%;width:46vmin;height:46vmin;margin:-23vmin 0 0 -23vmin;border-radius:50%;border:3px solid #e9e4d8;opacity:0;will-change:transform,opacity}
#bsPay.t100 i{background:radial-gradient(ellipse at 50% 45%,transparent 58%,rgba(233,228,216,.18) 100%);animation:bpf .42s ease-out}
#bsPay.t140 i{background:radial-gradient(ellipse at 50% 45%,transparent 50%,rgba(232,56,44,.26) 100%);animation:bpf .55s ease-out}
#bsPay.t140 .bp-ring{animation:bpr .55s ease-out}
@keyframes bpp{0%{transform:scale(1)}45%{transform:scale(var(--bpk,1.12))}100%{transform:scale(1)}}
.bp-punch{animation:bpp .16s ease-out;transform-origin:50% 60%}
@keyframes bpf{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
@keyframes bpr{0%{opacity:.9;transform:scale(.35)}100%{opacity:0;transform:scale(1.5)}}`;
  /* ChatGPT P1 (11 Dec): only the local human's visits celebrate, never an AI or partner turn */
  const mine = () => { try { const p = S && S.p && S.p[S.cur]; return !!p && !p.ai && !S.mateTurn && !S.online; } catch (e) { return false; } };
  let el = null, tm = 0;
  function ensure() { if (el) return el; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'bsPay'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; el.innerHTML = '<i></i><b class="bp-ring"></b>'; document.body.appendChild(el); return el; }
  function fire(kind) { if (!on()) return false; const e = ensure(); clearTimeout(tm); e.hidden = false; e.className = ''; void e.offsetWidth; e.className = kind;
    punch(kind); tm = setTimeout(() => { e.hidden = true; e.className = ''; }, 900); return true; }
  /* ChatGPT (11 Dec, 9/10): a 160 ms scale punch on the dock score of the player who scored; the real number is already on screen (no count-up, no delay).
     Transform only, so no layout. 100 to 139 punches 1.10, 140 to 179 punches 1.16. */
  let pt = 0, pe = null;
  function punch(kind) { try { const who = (typeof S !== 'undefined' && S) ? S.cur : 0; const n = document.getElementById('score' + who); if (!n) return; clearTimeout(pt); if (pe) pe.classList.remove('bp-punch'); pe = n;
      n.style.setProperty('--bpk', kind === 't140' ? '1.16' : '1.10'); n.classList.remove('bp-punch'); void n.offsetWidth; n.classList.add('bp-punch'); pt = setTimeout(() => { n.classList.remove('bp-punch'); }, 220); } catch (e) {} }
  window.TOPS_BSP = { fire, on, kindOf: (txt, sub) => { const s = String(txt); if (/^\d+$/.test(s)) { const n = +s; return n >= 180 ? null : n >= 140 ? 't140' : n >= 100 ? 't100' : null; } return null; } };
  try { const _f = window.flash || (typeof flash === 'function' ? flash : null); if (!_f) return;
    const wrapped = function (txt, cls, sub) { const r = _f.apply(this, arguments); try { const k = TOPS_BSP.kindOf(txt, sub); if (k && mine()) fire(k); } catch (e) {} return r; };
    window.flash = wrapped; try { flash = wrapped; } catch (e) {}
  } catch (e) {}
})();
