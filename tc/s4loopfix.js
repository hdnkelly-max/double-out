/* TOPS S4 LOOP FIX (11 Dec; audit-loop backlog 8 and 47). Between the result and the next match, two things a player sees:
   1. no forced stat pick: the points still bank (the level-up card shows them) and the hub Home shows one tap row to spend them
   2. no random pub line: the 45% flavour sheet (tiers 0 and 1) was a message with nothing to act on; the objective and rival sheets stay, they carry news
   Finding (11 Dec): with Season 4 on, players see the rb result screen (rbApp.rb-resmode, Continue #rbRGo); the old #result screen sits hidden behind it,
   so it is left alone here.
   Flag ?loop=1 (remembered in tops_loop, ?loop=0 clears). LOOP_DEFAULT_ON is the release switch: flip it to true and nothing else changes.
   Off: this file adds no element and wraps nothing. Display and flow only: no score, save, economy or throw code changes. */
(function () {
  'use strict';
  const LOOP_DEFAULT_ON = false;
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('loop'); if (q === '1' || q === '0') localStorage.setItem('tops_loop', q); const v = localStorage.getItem('tops_loop'); return v == null ? LOOP_DEFAULT_ON : v === '1'; } catch (e) { return LOOP_DEFAULT_ON; } })();
  window.TOPS_LOOPFIX = { on: FLAG };
  if (!FLAG) return;
  document.documentElement.classList.add('lf-on');
  const careerNow = () => { try { const c = career(); return c && !c.run ? c : null; } catch (e) { return null; } };

  /* the post-match chain. v09's wrapper shows the stat pick when L.st2Shown is unset; mark it shown so the points just bank */
  try {
    const _ar = afterResult;
    afterResult = function (L) { try { if (L && !L.lfSeen && careerNow()) { L.lfSeen = true; L.st2Shown = true; L.flavour = null; } } catch (e) {} return _ar.apply(this, arguments); };
  } catch (e) { console.warn('loopfix after', e); }

  /* 1: one tap row on the hub Home when points are waiting. v09 keeps its helpers private, so the count is bank + levels not yet banked from its public state. */
  const pts = () => { try { if (!careerNow()) return 0; const s = TOPS_st(); if (!s) return 0; let lv = s.lvSeen; try { lv = Math.max(lv, C3.V3().lv); } catch (e) {} return Math.max(0, (s.bank | 0) + (lv - s.lvSeen)); } catch (e) { return 0; } };
  /* installed on load so it sits outside every other Home wrapper (the house view replaces the Home html without calling the one below it) */
  const hook = () => { try {
    const UI = window.TOPS_S3UI; if (!UI || !UI.view || UI.view.lf) return;
    const _v = UI.view;
    UI.view = function (t) { const h = _v.apply(this, arguments); if (t !== 'home') return h; const n = pts(); return n ? '<button type="button" class="lf-pts" id="lfPts"><b>' + n + '</b><span>stat point' + (n > 1 ? 's' : '') + ' to spend</span><i>Spend</i></button>' + h : h; };
    UI.view.lf = 1;
  } catch (e) { console.warn('loopfix hub', e); } };
  if (document.readyState === 'complete') hook(); else addEventListener('load', hook);
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#lfPts'); if (!t) return; e.preventDefault(); try { TOPS_statPick(() => showHub()); } catch (x) { console.warn('loopfix pick', x); } }, true);
})();
