/* S4 RIVAL BEATEN (Experience, behind ?s4=1). Dopamine map #8: personal stakes make an ordinary win memorable. When you beat someone who
   was already your rival before the match (TOPS_LIVING: nemesis, banker, shadow or emerging), the result screen gets a RIVAL BEATEN stamp
   with the rivalry's name, the head-to-head now, and the Back Page tease (the line this win gives the paper), a punchy sting and a buzz.
   Queue: the prize count, NEW BEST, then this, then the level-up (which waits for 's4rival:done'). Only a real rival from before the match
   (so a first meeting never stamps); a loss to one says nothing. Tap skips; reduced motion: the card, no slam. Nothing changes the save. */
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
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.02, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
  const sting = () => { osc('sine', 90, 40, .3, .45); osc('square', 70, 50, .14, .12); [220, 277, 330, 440].forEach((f, i) => osc('sawtooth', f, f * 1.01, .32, .035, .02 + i * .012)); osc('triangle', 880, 1320, .25, .06, .18); };
  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const gS = () => { if (window.__s4rivalS) return window.__s4rivalS; try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };   // __s4rivalS: tests only
  const L = () => { const x = window.TOPS_LIVING; return x && !x.off && typeof x.rivalFor === 'function' ? x : null; };
  const oppOf = s => { try { const o = s && s.p && s.p[1]; return o ? (o.disp || o.name || '') : ''; } catch (e) { return ''; } };
  const meName = () => { try { return String((typeof save !== 'undefined' && save.name) || 'You').split(' ')[0]; } catch (e) { return 'You'; } };
  const KIND = { rival: 'Your rival', nemesis: 'Nemesis', banker: 'Bogey man', shadow: 'Shadow', emerging: 'Rivalry' };
  const HEAD = { rival: (m, o) => M.before && M.before.run === 2 ? `${m} settles it with ${o}` : `${m} gets the better of ${o}`, nemesis: (m, o) => `${m} slays the nemesis`, banker: (m, o) => `${m} breaks the ${o} hoodoo`, shadow: (m, o) => `${m} shakes off ${o}`, emerging: (m, o) => `${m} draws first blood on ${o}` };

  const M = { before: null, opp: '' };
  try { if (typeof beginMatch === 'function') { const _bm = beginMatch; window.beginMatch = beginMatch = function () { M.before = null; M.opp = '';
      const r = _bm.apply(this, arguments); try { const o = oppOf(gS()), Lv = L(); if (o && Lv) { M.opp = o; const gr = window.TOPS_S4RIVALG && TOPS_S4RIVALG.get ? TOPS_S4RIVALG.get() : null, rv = gr && gr.id === o ? { kind: 'rival', h2h: { w: gr.w, l: gr.l }, run: gr.run } : (x => x && x.kind === 'nemesis' ? x : null)(Lv.rivalFor(o)); M.before = rv ? { kind: rv.kind, h2h: Object.assign({}, rv.h2h), run: rv.run | 0 } : null; } } catch (e) {} return r; }; } } catch (e) {}

  function what(s) { if (!s || !s.won || !M.before) return null; const o = M.opp || oppOf(s); if (!o) return null;
    let now = null; try { now = L() && L().rivalFor(o); } catch (e) {}
    const h = M.before.kind !== 'rival' && now && now.h2h ? now.h2h : { w: (M.before.h2h.w || 0) + 1, l: M.before.h2h.l || 0 }, kind = M.before.kind;
    return { opp: o, kind, lab: KIND[kind] || 'Rival', w: h.w, l: h.l, head: (HEAD[kind] || HEAD.emerging)(meName(), o) }; }

  const ST = { on: false, pend: 0, seen: null, end: null };
  const DONE = 's4rival:done';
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
  function run(scr, x, rwd) {
    ST.on = true; let done = false; const timers = [];
    const lead = x.w > x.l ? `You lead ${x.w}–${x.l}` : x.w === x.l ? `Level at ${x.w}–${x.l}` : `${x.w}–${x.l}, closing in`;
    const card = document.createElement('div'); card.className = 's4rv' + (rwd ? ' rwd' : ''); card.setAttribute('role', 'status');
    card.innerHTML = `<span class="s4rv-stamp" aria-hidden="true">Rival<br>beaten</span><span class="s4rv-tx"><small>${esc(x.lab)} · ${esc(x.opp)}</small><b>${esc(lead)}</b><em>Back Page: “${esc(x.head)}”</em></span>`;
    const anchor = scr.querySelector('.s4b-line') || scr.querySelector('.rbw-tiles') || scr.querySelector('.rbw-rw');
    if (anchor) anchor.after(card); else scr.prepend(card);
    const finish = how => { if (done) return; done = true; timers.forEach(clearTimeout); card.classList.add('in', 'set'); document.removeEventListener('pointerdown', skip, true); mo.disconnect(); LOG('s4_rival', { kind: x.kind, how });
      setTimeout(() => { ST.on = false; ST.end = null; try { window.dispatchEvent(new CustomEvent('s4rival:done', { detail: { kind: x.kind } })); } catch (e) {} }, how === 'still' || how === 'gone' ? 60 : 550); };
    const skip = () => finish('tap'); ST.end = finish;
    const mo = new MutationObserver(() => { const a = $id('rbApp'); if (!scr.isConnected || !a || a.hidden || !a.classList.contains('rb-resmode')) finish('gone'); });
    { const a = $id('rbApp'); if (a) mo.observe(a, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true }); }
    if (RM()) { sting(); buzz([20, 40, 20]); finish('still'); return; }
    document.addEventListener('pointerdown', skip, true);
    requestAnimationFrame(() => { card.classList.add('in'); try { card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} });
    timers.push(setTimeout(() => { card.classList.add('slam'); sting(); buzz([30, 40, 30]); }, 160));
    timers.push(setTimeout(() => card.classList.add('tease'), 650));
    timers.push(setTimeout(() => finish('end'), 1500));
  }
  function check() { try {
    const app = $id('rbApp'); if (!app || app.hidden || !app.classList.contains('rb-resmode') || document.documentElement.classList.contains('bs-hold')) return;
    if (ST.on || ST.pend) return; const scr = app.querySelector('#rbMain .rb-scr'); if (!scr || scr === ST.seen || !scr.querySelector('.rbw-rw')) return;
    if (window.TOPS_S4CASH) { try { TOPS_S4CASH.check(); } catch (e) {} if (TOPS_S4CASH.active()) return; }
    if (window.TOPS_S4BEST) { try { TOPS_S4BEST.check(); } catch (e) {} if (TOPS_S4BEST.active()) return; }   // money, then NEW BEST, then this
    ST.seen = scr; const x = what(gS()); if (!x) return;
    ST.pend = setTimeout(() => { ST.pend = 0; if (scr.isConnected) { ST.pend = -1; viaDir('rivalBeaten', scr, rwd => { ST.pend = 0; run(scr, x, rwd); }); } else try { window.dispatchEvent(new CustomEvent('s4rival:done', { detail: {} })); } catch (e) {} }, 200);
  } catch (e) { console.warn('s4 rival', e); } }
  const watch = () => { const app = $id('rbApp'); if (!app) return setTimeout(watch, 500);
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['class', 'hidden'], childList: true, subtree: true });
    new MutationObserver(check).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); check(); };
  watch(); window.addEventListener('s4cash:done', () => setTimeout(check, 0)); window.addEventListener('s4best:done', () => setTimeout(check, 0));
  window.TOPS_S4RIVAL = { active: () => ST.on || !!ST.pend, check, what, M, skip: () => ST.end && ST.end('api'), _reset: () => { ST.seen = null; } };
})();
