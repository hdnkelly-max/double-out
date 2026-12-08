/* S4 NEW BEST (Experience, behind ?s4=1). Dopamine map #3: beating yourself counts, even in a loss. On the result screen, after the
   prize has been paid into the bank (TOPS_S4CASH) and before the level-up (which waits for this), a gold NEW BEST stamp slams onto each
   personal best this match set, with a rising sting and a double buzz:
     best leg (fewest darts) · average · high finish · best visit, in that order, two at most (the rest are still in the line)
   The stat cell it belongs to gets the stamp (Average, High out, Best visit); the best leg has no cell, so it gets a line of its own.
   Only a real best: the bests before the match are read at beginMatch (the game's own career().best, which recordBests() raises at
   the end), so a first-ever match (nothing to beat) stamps nothing. Tap skips; reduced motion: the stamps, no slam. Nothing here
   changes the save. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const au = () => { try { return typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; } catch (e) { return null; } };
  function osc(type, f0, f1, dur, gain, delay) { const c = au(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.03, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const sting = i => { const b = 392 * Math.pow(1.26, i); osc('sawtooth', b, b * 2, .22, .035); osc('triangle', b * 2, b * 2.2, .3, .07, .06); osc('sine', 1568 + i * 200, 1568 + i * 200, .35, .05, .16); osc('sine', 120, 50, .14, .3, .02); };
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const gS = () => { if (window.__s4bestS) return window.__s4bestS; try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };   // __s4bestS: tests only
  const avgOf = x => x && x.darts ? x.pts / x.darts * 3 : 0;

  const M = { b0: null };
  // the bests before this match (recordBests() raises them at the end)
  try { if (typeof beginMatch === 'function') { const _bm = beginMatch; window.beginMatch = beginMatch = function () { try { const c = career(); M.b0 = c && c.best ? Object.assign({}, c.best) : null; } catch (e) { M.b0 = null; } return _bm.apply(this, arguments); }; } } catch (e) {}

  /* what this match beat, best first */
  function found(s, b0) {
    if (!s || !s.p || !s.p[0] || !b0 || s.practice) return []; const me = s.p[0], out = [];
    const had = (b0.avg || 0) > 0;   // a first-ever match has nothing to beat
    if (!had) return out;
    if (me.bestLeg && me.bestLeg < 99 && me.bestLeg < (b0.leg || 99)) out.push({ k: 'leg', t: 'Best leg', v: me.bestLeg + ' darts', was: b0.leg < 99 ? b0.leg + ' darts' : '' });
    const a = avgOf(me); if (me.darts >= 9 && +a.toFixed(1) > +(b0.avg || 0).toFixed(1))   /* as shown, one decimal (ChatGPT P1) */ out.push({ k: 'avg', t: 'Average', v: a.toFixed(1), was: (b0.avg || 0).toFixed(1), cell: /^Average/i });
    if (me.hf && me.hf > (b0.hf || 0)) out.push({ k: 'hf', t: 'High finish', v: String(me.hf), was: b0.hf ? String(b0.hf) : '', cell: /^High out/i });
    if (me.bestVisit && me.bestVisit > (b0.visit || 0) && me.bestVisit >= 60) out.push({ k: 'visit', t: 'Best visit', v: String(me.bestVisit), was: b0.visit ? String(b0.visit) : '', cell: /^Best visit/i });
    return out;
  }

  const ST = { on: false, pend: 0, seen: null, end: null };
  const DONE = 's4best:done';
  /* REWARD DIRECTOR step 4 (doc 143, behind ?rwdir=1): this surface asks TOPS_RWDIR for its slot (Career's moment id) before it draws, and frees it when it is really gone.
     No gold under the flag (the model says gold:false). Flag off or director missing: exactly as before. Presentation only, nothing paid or saved. */
  function viaDir(kind, scr, go) {
    const D = window.TOPS_RWDIR; let h = null;
    try { if (D && D.live && D.live()) h = D.request({ kind, id: kind + '-' + Date.now(), group: 'result-' + kind }); } catch (e) { h = null; }
    if (!h || !h.live) { go(false); return; }
    let drawn = false, t0 = 0;
    /* a drop (the model's same-group rule) must never swallow the stamp or stall the chain: if the slot has not come in 4 s, draw as today */
    const fb = setTimeout(() => { if (drawn) return; drawn = true; try { h.cancel(); } catch (e) {} go(false); }, 4000);
    h.onEvict(() => { try { ST.end && ST.end('evict'); } catch (e) {} });
    h.onStart(p => { if (drawn) return; drawn = true; clearTimeout(fb);
      if (!scr.isConnected) { h.cancel(); try { window.dispatchEvent(new CustomEvent(DONE, { detail: {} })); } catch (e) {} return; }
      t0 = performance.now(); go(true);
      try { LOG('rw_surface', { kind, plan_ms: p && p.durationMs, tier: p && p.tier }); } catch (e) {}
      const iv = setInterval(() => { if (!ST.on || performance.now() - t0 > 6000) { clearInterval(iv); h.end(false); try { LOG('rw_surface_end', { kind, real_ms: Math.round(performance.now() - t0) }); } catch (e) {} } }, 100); });
  }
  function run(scr, list, rwd) {
    ST.on = true; let done = false; const timers = [];
    const show = list.slice(0, 2), more = list.length - show.length;
    // the line: NEW BEST and what, under the stat cells
    const tiles = scr.querySelector('.rbw-tiles'), line = document.createElement('div'); line.className = 's4b-line' + (rwd ? ' rwd' : ''); line.setAttribute('role', 'status');
    line.innerHTML = `<span class="s4b-stamp" aria-hidden="true">New best</span><span class="s4b-its">${show.map(x => `<span class="s4b-it"><b>${esc(x.t)} ${esc(x.v)}</b>${x.was ? `<small>was ${esc(x.was)}</small>` : ''}</span>`).join('')}${more > 0 ? `<span class="s4b-it more"><small>+${more} more</small></span>` : ''}</span>`;
    if (tiles) tiles.after(line); else { const rw = scr.querySelector('.rbw-rw'); if (rw) rw.before(line); else scr.prepend(line); }
    // the stamp on the cell it belongs to
    const cells = [...scr.querySelectorAll('.rbw-t')];
    // every best that has a cell gets its tag (the line lists the first two); the cell's own 'Best' chip (better than the opponent) steps aside
    const stamps = list.map(x => { const c = x.cell && cells.find(t => x.cell.test(((t.querySelector('small') || {}).textContent || '').trim())); if (!c) return null; c.classList.add('s4b-cell'); if (rwd) c.classList.add('rwd');
      c.querySelectorAll('.s4rs-pb').forEach(e => { e.hidden = true; });
      const st = document.createElement('i'); st.className = 's4b-tag'; st.textContent = 'New best'; st.setAttribute('aria-hidden', 'true'); c.appendChild(st); return st; });
    const finish = how => { if (done) return; done = true; timers.forEach(clearTimeout); line.classList.add('in', 'set'); line.querySelectorAll('.s4b-it').forEach(e => e.classList.add('in')); stamps.forEach(s => s && s.classList.add('in'));
      document.removeEventListener('pointerdown', skip, true); LOG('s4_newbest', { k: list.map(x => x.k), how });
      setTimeout(() => { ST.on = false; ST.end = null; try { window.dispatchEvent(new CustomEvent('s4best:done', { detail: { k: list.map(x => x.k) } })); } catch (e) {} }, how === 'still' ? 100 : 500); };
    const skip = () => finish('tap'); ST.end = finish;
    const mo = new MutationObserver(() => { const a = $id('rbApp'); if (!scr.isConnected || !a || a.hidden || !a.classList.contains('rb-resmode')) { mo.disconnect(); finish('gone'); } });
    { const a = $id('rbApp'); if (a) mo.observe(a, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true }); } timers.push(setTimeout(() => mo.disconnect(), 5000));
    if (RM()) { sting(0); buzz([12, 60, 12]); finish('still'); return; }
    document.addEventListener('pointerdown', skip, true);
    requestAnimationFrame(() => { line.classList.add('in'); try { line.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} });   /* above the sticky Continue (ChatGPT P1) */
    show.forEach((x, i) => timers.push(setTimeout(() => { if (done) return; const it = line.querySelectorAll('.s4b-it')[i]; if (it) it.classList.add('in'); stamps.forEach((st, j) => { if (st && (j === i || (i === show.length - 1 && j > i))) st.classList.add('in'); });
      if (i === 0) { line.classList.add('slam'); sting(0); buzz([14, 70, 14]); } else { osc('triangle', 1760, 1980, .12, .06); buzz(8); }   /* one sting for the moment, a light tick for the second (ChatGPT P1) */ }, 180 + i * 380)));
    timers.push(setTimeout(() => finish('end'), 180 + show.length * 380 + 500));
  }

  function check() { try {
    const app = $id('rbApp'); if (!app || app.hidden || !app.classList.contains('rb-resmode') || document.documentElement.classList.contains('bs-hold')) return;
    if (ST.on || ST.pend) return; const scr = app.querySelector('#rbMain .rb-scr'); if (!scr || scr === ST.seen || !scr.querySelector('.rbw-rw')) return;
    if (window.TOPS_S4CASH) { try { TOPS_S4CASH.check(); } catch (e) {} if (TOPS_S4CASH.active()) return; }   // money first
    ST.seen = scr; const list = found(gS(), M.b0); if (!list.length) return;
    ST.pend = setTimeout(() => { ST.pend = 0; if (scr.isConnected) { ST.pend = -1; viaDir('newBest', scr, rwd => { ST.pend = 0; run(scr, list, rwd); }); } else { try { window.dispatchEvent(new CustomEvent('s4best:done', { detail: {} })); } catch (e) {} } }, 250);
  } catch (e) { console.warn('s4 best', e); } }
  const watch = () => { const app = $id('rbApp'); if (!app) return setTimeout(watch, 500);
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true });
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); check(); };
  watch(); window.addEventListener('s4cash:done', () => setTimeout(check, 0));
  window.TOPS_S4BEST = { active: () => ST.on || !!ST.pend, check, found, M, skip: () => ST.end && ST.end('api'), _reset: () => { ST.seen = null; } };
})();
