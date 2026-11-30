/* S4 dopamine #1 (Producer 20:18): THE 180 MOMENT, behind ?s4=1. The caller already roars it (callVisit) and the crowd goes up (sfxCheer,
   LOOK.crowd 'one80'); this adds the hit: a gold burst that fills the screen, the score slams in with a shock ring and sparks, a low boom
   under the slam and one sharp haptic pulse (Android; iPhone Safari has no web vibration). Your own 180 gets the full treatment; an opponent's gets a smaller steel one (no haptic).
   Visual only: wraps achVisit after it has run (scores, saves and throws untouched; nothing here touches Math.random). */
(function () {
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG || typeof achVisit !== 'function') return;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let live = null;
  // sparks on fixed angles (no randomness): 26 around the circle, every third one bigger and further
  const SPARKS = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2 + (i % 2) * .11, r = 30 + (i % 3) * 9 + (i % 5) * 2; return [Math.cos(a) * r, Math.sin(a) * r * .9, i % 3 === 0]; });
  function moment(who, mine, big) {
    try {
      if (live) { live.remove(); live = null; }
      const d = document.createElement('div'); d.className = 's4max' + (mine ? '' : ' opp') + (big ? ' big' : ''); d.setAttribute('aria-hidden', 'true');
      d.innerHTML = `<i class="fl"></i><i class="ry"></i><i class="rg"></i>${SPARKS.map(([x, y, lg]) => `<i class="sp${lg ? ' lg' : ''}" style="--dx:${x.toFixed(1)}vmin;--dy:${y.toFixed(1)}vmin"></i>`).join('')}<div class="nm"><b>180</b><small>${mine ? 'MAXIMUM' : esc(String(who || '').split(' ')[0].toUpperCase()) + ' · MAXIMUM'}</small></div>`;
      document.body.appendChild(d); document.body.classList.add('s4maxon'); live = d;
      // the slam lands ~170 ms in: the boom and the haptic go with it
      setTimeout(() => {
        try { if (typeof thump === 'function') { thump(62, .22, mine ? .5 : .25); thump(96, .12, mine ? .32 : .16, .02); } } catch (e) {}
        try { if (mine && !still() && navigator.vibrate) navigator.vibrate(big ? [40, 60, 40] : 40); } catch (e) {}
      }, 170);
      const done = () => { if (live === d && !window.__s4maxHold) { d.remove(); live = null; document.body.classList.remove('s4maxon'); } };   /* __s4maxHold: QA freezes it for shots */
      d.querySelector('.nm').addEventListener('animationend', done); setTimeout(done, 2400);
      try { window.LOG && LOG('s4_max', { mine: !!mine, big: !!big }); } catch (e) {}
    } catch (e) {}
  }
  const _av = achVisit;
  window.achVisit = achVisit = function (tc, R, vs0) {
    /* ChatGPT 8.2 P1: a routine 180 clears in ~850 ms (the next dart unlocks ~950 ms after a 180, so the board is clear to aim); the full
       1.6 s is for your first ever 180 and a back-to-back 180 (read before the game's own hook marks them) */
    let big = false; try { const first = typeof achHas === 'function' && !achHas('firstmax'), b2b = !!(S && S.ach && S.ach.last180); big = first || b2b; } catch (e) {}
    const r = _av.apply(this, arguments);
    try { if (typeof S !== 'undefined' && S && !S.drill && R && !R.bust && R.tot === 180) { const me = S.p[tc]; if (me) { const mine = tc === 0 && !me.ai && !me.remote; moment(me.disp || me.name, mine, mine && big); } } } catch (e) {}
    return r;
  };
  window.TOPS_S4MAX = { play: (mine, who, big) => moment(who || 'Rival', mine !== false, !!big) };
})();
