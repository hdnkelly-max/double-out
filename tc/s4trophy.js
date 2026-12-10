/* S4 TROPHY OWNERSHIP + PROMOTION MOMENT (Experience, behind ?trophy=1; off unless set, ?trophy=0 clears it). Backlog 44 and 45.
   1 Cabinet: tapping a WON trophy opens a short picture-first detail (the trophy art, the event, and the date, the final's opponent and the final
     score of the newest win). It reads only what the save holds (TC_API.st().troph[].wins[]): a field that is not stored is left out, never made up.
     A score is shown only if it is a real score (3-1); a backfilled win stores the event name there, which is not a score and is not shown.
   2 Promotion: when the Circuit level goes up, a 2.8 s moment: the new venue's name and the hub's own level plate (s3/img/v{n}.jpg), gold on dark.
     Once per promotion: the last level it saw is kept in localStorage (tops_trophy_lv), so a reload never replays it; the first sight of a save
     only records the level. A tap closes it. It waits while the game's own promotion card is on screen. Nothing here writes the save. */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('trophy'); if (q === '1' || q === '0') localStorage.setItem('tops_trophy', q); return localStorage.getItem('tops_trophy') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  try { const st = document.createElement('style'); st.textContent = /*S4TP_CSS*/''; document.head.appendChild(st); } catch (e) {}   /* the css rides in this file (build.js), so flag off adds nothing to the page */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const api = () => window.TC_API && TC_API.st && TC_API.st() ? TC_API : null;

  /* ---------- 1 the trophy detail ---------- */
  const SCORE = /^\s*\d{1,3}\s*[–\-:]\s*\d{1,3}\s*$/;
  function facts(T, got) {   // pure: what the save really holds for the newest win; a missing field is simply absent
    const ws = (got && got.wins || []).filter(w => w && typeof w === 'object'), w = ws[ws.length - 1] || {}, out = { name: T.n, img: T.img, wins: ws.length, lines: [] };
    const d = w.at != null ? new Date(w.at) : null;
    if (d && !isNaN(d)) out.lines.push(['Date', d.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })]);
    if (typeof w.venue === 'string' && w.venue.trim() && w.venue.trim() !== T.n) out.lines.push(['Venue', w.venue.trim()]);
    if (typeof w.opp === 'string' && w.opp.trim()) out.lines.push(['Final against', w.opp.trim()]);
    if (typeof w.score === 'string' && SCORE.test(w.score)) out.lines.push(['Final score', w.score.trim()]);
    return out;
  }
  function close() { const e = document.getElementById('s4twDetail'); if (e) e.remove(); }
  function openDetail(id) {
    const A = api(); if (!A) return null; const T = A.D.TROPHIES.find(x => x.id === id), got = T && (A.st().troph || []).find(x => x.id === id); if (!got) return null;
    close(); const f = facts(T, got), d = document.createElement('div'); d.id = 's4twDetail'; d.className = 's4tw-d'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', T.n);
    d.innerHTML = `<div class="s4tw-card"><div class="s4tw-art"><img alt="" src="assets/cards/${esc(T.img)}.webp"></div><span class="s4tw-k">${f.wins > 1 ? 'Won ' + f.wins + ' times · latest' : 'Won'}</span><h2>${esc(T.n)}</h2>`
      + (f.lines.length ? `<dl>${f.lines.map(l => `<div><dt>${esc(l[0])}</dt><dd>${esc(l[1])}</dd></div>`).join('')}</dl>` : '') + `<button type="button" class="s4tw-x">Close</button></div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.s4tw-x')) close(); }); document.body.appendChild(d); LOG('s4_trophy_detail', { id, n: f.lines.length }); return f;
  }
  document.addEventListener('click', e => {   // capture: the cabinet's own trophy buttons (2D cabinet, and the Season 4 case that clicks them)
    try { const b = e.target.closest && e.target.closest('.tc-sheet.tc-cab .tc-tro, .tc-sheet.tc-cab .s4k3-t.won'); if (!b) return; const A = api(); if (!A) return; let id = null;
      if (b.classList.contains('s4k3-t')) { const T = A.D.TROPHIES[+b.dataset.i]; id = T && T.id; } else { const al = (b.querySelector('img') || {}).alt, T = A.D.TROPHIES.find(x => x.n === al); id = T && T.id; }
      if (!id || !openDetail(id)) return; e.stopPropagation(); e.preventDefault(); } catch (x) { console.warn('s4 trophy', x); } }, true);

  /* ---------- 2 the promotion moment ---------- */
  const KEY = 'tops_trophy_lv', lvNow = () => { try { const k = career().circuit; return k && typeof k.level === 'number' ? Math.max(0, Math.min(6, k.level | 0)) : null; } catch (e) { return null; } };
  const s3a = p => p + (window.TOPS_S3V && TOPS_S3V[p] ? '?v=' + TOPS_S3V[p] : '');
  let shown = null, tm = null;
  function dismiss() { clearTimeout(tm); const e = document.getElementById('s4twPromo'); if (e) { e.classList.add('out'); setTimeout(() => e.remove(), 220); } shown = null; }
  function promo(n) {
    const C = window.TOPS_CIRCUIT, L = C && C.LEVELS && C.LEVELS[n]; if (!L) return false; dismiss();
    const d = document.createElement('div'); d.id = 's4twPromo'; d.className = 's4tw-p'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
    d.innerHTML = `<div class="s4tw-bg" style="background-image:url(${esc(s3a('s3/img/v' + n + '.jpg'))})"></div><div class="s4tw-mid"><span class="s4tw-pk">Promoted · Level ${n + 1} of 7</span><h2>${esc(L.n)}</h2><p>${esc(L.s)}</p><small>Tap to continue</small></div>`;
    d.addEventListener('pointerdown', dismiss); document.body.appendChild(d); shown = n; tm = setTimeout(dismiss, RM() ? 2000 : 2800); LOG('s4_trophy_promo', { level: n }); return true;
  }
  function tick() {
    try { const n = lvNow(); if (n == null) return; let seen = null; try { const v = localStorage.getItem(KEY); seen = v == null ? null : +v; } catch (e) { return; }
      if (seen == null || n <= seen) { if (seen !== n) localStorage.setItem(KEY, String(n)); return; }   // first sight, or a drop: record quietly
      const pr = document.querySelector('.s5promo'); if (pr && pr.getClientRects().length) return;   // the game's own card is up: wait for it
      if (shown != null) return; localStorage.setItem(KEY, String(n)); promo(n);
    } catch (e) { console.warn('s4 trophy tick', e); } }
  setInterval(tick, 900);
  window.TOPS_S4TROPHY = { on: true, facts, openDetail, close, promo, dismiss, tick };
})();
