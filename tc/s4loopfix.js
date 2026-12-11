/* TOPS S4 LOOP FIX (11 Dec; audit-loop backlog 8 and 47). Between the result and the next match, three things a player sees:
   1. no forced stat pick: the points still bank (the level-up card shows them, the hub Home shows one tap row to spend them)
   2. the result screen leads with score, earnings and your three key numbers; the stat table and progress sit behind one "Match stats" button
   3. no message stack: the objective sheet repeats the chips already on the result, and the random pub line moves under the score as one line
   Flag ?loop=1 (remembered in tops_loop, ?loop=0 clears). LOOP_DEFAULT_ON is the release switch: flip it to true and nothing else changes.
   Off: this file adds no element and wraps nothing. Display and flow only: no score, save, economy or throw code changes. */
(function () {
  'use strict';
  const LOOP_DEFAULT_ON = false;
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('loop'); if (q === '1' || q === '0') localStorage.setItem('tops_loop', q); const v = localStorage.getItem('tops_loop'); return v == null ? LOOP_DEFAULT_ON : v === '1'; } catch (e) { return LOOP_DEFAULT_ON; } })();
  window.TOPS_LOOPFIX = { on: FLAG };
  if (!FLAG) return;
  document.documentElement.classList.add('lf-on');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $id = id => document.getElementById(id);
  const careerNow = () => { try { const c = career(); return c && !c.run ? c : null; } catch (e) { return null; } };

  /* 1 + 3: the post-match chain. v09's wrapper shows the stat pick when L.st2Shown is unset; mark it shown so the points just bank */
  try {
    const _ar = afterResult;
    afterResult = function (L) { try { if (L && !L.lfSeen && careerNow()) { L.lfSeen = true; L.st2Shown = true; } } catch (e) {} return _ar.apply(this, arguments); };
  } catch (e) { console.warn('loopfix after', e); }

  /* 2 + 3: the result screen */
  const decorate = () => {
    const r = $id('result'); if (!r) return;
    const on = !!(careerNow() && S && !S.practice && typeof ui !== 'undefined' && ui.mode === 'career');
    r.classList.toggle('lf-sum', on); r.classList.remove('lf-open');
    const old = $id('lfQuip'); if (old) old.remove();
    const btn = $id('lfMore'); if (btn) { btn.textContent = 'Match stats and progress'; btn.setAttribute('aria-expanded', 'false'); }
    if (!on) return;
    if (!btn) {
      const host = r.querySelector('.rx-left'); if (!host) return;
      const b = document.createElement('button'); b.type = 'button'; b.id = 'lfMore'; b.className = 'lf-more'; b.textContent = 'Match stats and progress'; b.setAttribute('aria-expanded', 'false');
      b.onclick = () => { const open = r.classList.toggle('lf-open'); b.textContent = open ? 'Hide match stats' : 'Match stats and progress'; b.setAttribute('aria-expanded', String(open)); if (open) { try { r.querySelector('.rx-right').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } };
      host.appendChild(b);
    }
    /* the objective sheet repeats the chips already drawn (cash and XP are banked): no modal. The pub line becomes one line under the score. */
    S.objMsg = null;
    const f = S.flavour; S.flavour = null;
    if (f && f.lines && f.lines.length) { const p = document.createElement('p'); p.id = 'lfQuip'; p.className = 'lf-quip'; p.innerHTML = '<b>' + esc(f.from) + '</b> ' + esc(f.lines.join(' ')); const sc = r.querySelector('.res-score'); if (sc) sc.insertAdjacentElement('afterend', p); }
  };
  try {
    const _em = endMatch;
    endMatch = function () { const r = _em.apply(this, arguments); try { decorate(); } catch (e) { console.warn('loopfix result', e); } return r; };
  } catch (e) { console.warn('loopfix end', e); }

  /* 1: one tap row on the hub Home when points are waiting */
  const pts = () => { try { if (!careerNow()) return 0; try { syncPts(); } catch (e) {} const s = TOPS_st(); return s && s.bank > 0 && canSpend() ? s.bank : 0; } catch (e) { return 0; } };
  try {
    const UI = window.TOPS_S3UI;
    if (UI && UI.view) {
      const _v = UI.view;
      UI.view = function (t) { const h = _v.apply(this, arguments); if (t !== 'home') return h; const n = pts(); return n ? '<button type="button" class="lf-pts" id="lfPts"><b>' + n + '</b><span>stat point' + (n > 1 ? 's' : '') + ' to spend</span><i>Spend</i></button>' + h : h; };
    }
  } catch (e) { console.warn('loopfix hub', e); }
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#lfPts'); if (!t) return; e.preventDefault(); try { TOPS_statPick(() => showHub()); } catch (x) { console.warn('loopfix pick', x); } }, true);
})();
