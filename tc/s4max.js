/* S4 dopamine moments (Engine). #1 (Producer 20:18): THE 180 MOMENT, behind ?s4=1. The caller already roars it (callVisit) and the crowd goes up (sfxCheer,
   LOOK.crowd 'one80'); this adds the hit: a gold burst that fills the screen, the score slams in with a shock ring and sparks, a low boom
   under the slam and one sharp haptic pulse (Android; iPhone Safari has no web vibration). Your own 180 gets the full treatment; an opponent's gets a smaller steel one (no haptic).
   Visual only: wraps achVisit after it has run (scores, saves and throws untouched; nothing here touches Math.random). */
(function () {
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG || typeof achVisit !== 'function') return;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let live = null;
  /* Producer 10:05: ONE graphic per event. The game's own old callouts for the same event (the #callout '180' / 'Game shot' text, core.js' maximum
     text, v10's CHECKOUT card #coCard, which draws 3.2 s from the leg-winning dart) are hidden for as long as the new moment's event is on screen
     (body.s4sup); they used to show through under the moment, or come back after a short one. */
  let coAt = -1e9; let supT = 0; const sup = ms => { try { document.body.classList.add('s4sup'); clearTimeout(supT); supT = setTimeout(() => document.body.classList.remove('s4sup'), ms); } catch (e) {} };
  // sparks on fixed angles (no randomness): 26 around the circle, every third one bigger and further
  const SPARKS = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2 + (i % 2) * .11, r = 30 + (i % 3) * 9 + (i % 5) * 2; return [Math.cos(a) * r, Math.sin(a) * r * .9, i % 3 === 0]; });
  /* Producer 20:41: nothing may overlap the HR chip or the camera frame. The moment is laid out from the screen as it is: the number in the
     board area (under the header, above the camera frame), the player's camera frame left clear and lit for a beat after the slam */
  function geo() { const H = innerHeight, W = innerWidth; let top = 48, pad = null;
    try { const m = [...document.querySelectorAll('button')].find(b => /^\s*menu\s*$/i.test(b.textContent) && b.getBoundingClientRect().top < 80); if (m) top = Math.round(m.getBoundingClientRect().bottom + 4); } catch (e) {}
    try { const e = document.getElementById('pullPad'), r = e && e.getBoundingClientRect(); if (r && r.height > 60 && r.top > top + 120) pad = { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) }; } catch (e) {}
    const bot = pad ? pad.t : Math.round(H * .5); return { top, bot, mid: Math.round((top + bot) / 2), area: bot - top, pad, W, H }; }
  function place(d, g) { const st = d.style; st.setProperty('--mx-top', g.top + 'px'); st.setProperty('--mx-bot', g.bot + 'px'); st.setProperty('--mx-mid', g.mid + 'px'); st.setProperty('--mx-area', g.area + 'px');
    if (g.pad) { st.setProperty('--mx-pt', g.pad.t + 'px'); st.setProperty('--mx-pl', g.pad.l + 'px'); st.setProperty('--mx-pw', g.pad.w + 'px'); st.setProperty('--mx-ph', g.pad.h + 'px'); } }
  // the beat after the slam: your player, lit. Experience's default celebration hooks in here (TOPS_S4MAX.onCelebrate or the event)
  function beat(kind, mine, big, g) { try { const det = { kind, mine: !!mine, big: !!big, frame: g && g.pad };
    /* Producer 21:04: the lower camera punches to your player for ~1 s (the face cam's react), and 'tops:180' fires for Experience's celebration */
    try { if (mine && typeof V !== 'undefined' && V.lookReact) V.lookReact(1000); } catch (e) {} if (kind === '180') try { window.dispatchEvent(new CustomEvent('tops:180', { detail: Object.assign({ seat: 0 }, det) })); } catch (e) {} if (typeof window.TOPS_S4MAX.onCelebrate === 'function') window.TOPS_S4MAX.onCelebrate(det); window.dispatchEvent(new CustomEvent('tops:s4celebrate', { detail: det })); } catch (e) {} }
  /* Producer 21:04: never two things at once. Achievement toasts that unlock with a moment wait until it has finished (then come in order),
     and the HR chip steps out while a moment plays. */
  const TQ = []; let hold = false;
  let NINE = false;   /* from '9-darter on' until its pill has gone: everything else waits */
  const PILL = () => NINE || !!document.querySelector('.s4nine:not(.out)');
  function afterMoment() { hold = false; hud(true); if (PILL()) return; const q = TQ.splice(0); q.forEach(([f, ctx, a], i) => setTimeout(() => { try { window.achToast.apply(ctx, a); } catch (e) {} }, 250 + i * 350)); }   /* through the gate again: a moment that started meanwhile holds them */
  function hud(on) { try { const c = [...document.querySelectorAll('body *')].find(e => /^\s*HR\s*\d/.test(e.textContent || '') && e.getBoundingClientRect().width > 60 && e.getBoundingClientRect().width < 260);
    const el = c || document.getElementById('hr'); if (el) el.classList.toggle('mx-hide', !on); } catch (e) {} }
  if (typeof achToast === 'function') { const _at = achToast; window.achToast = achToast = function () { if (live && !live.isConnected) live = null;
      /* the 'The Big Fish · Check out 170' achievement toast repeats the number the checkout moment (or the match-win line) just showed: the unlock still counts, the second display doesn't draw */
      try { if ((performance.now() - coAt < 5000 || matchWon()) && /check ?out|big fish/i.test(JSON.stringify(arguments[0]).slice(0, 400))) return; } catch (e) {} if (hold || live || PILL()) { TQ.push([_at, this, arguments]); return; } return _at.apply(this, arguments); }; }
  function moment(who, mine, big) {
    try {
      if (live) { live.remove(); live = null; }
      const g = geo();
      const d = document.createElement('div'); d.className = 's4max' + (mine ? '' : ' mx-opp') + (big ? ' mx-big' : ''); d.setAttribute('aria-hidden', 'true');
      d.innerHTML = mine ? `<i class="mx-fl"></i><div class="mx-up"><i class="mx-ry"></i><i class="mx-rg"></i>${SPARKS.map(([x, y, lg]) => `<i class="mx-sp${lg ? ' mx-lg' : ''}" style="--dx:${x.toFixed(1)}vmin;--dy:${y.toFixed(1)}vmin"></i>`).join('')}</div>${g.pad ? '<i class="mx-pf"></i>' : ''}<div class="mx-nm"><b>180</b><small>MAXIMUM</small></div>`
        : `<div class="mx-bn"><b>180</b><small>${esc(String(who || '').split(' ')[0].toUpperCase())}</small></div>`;   /* the rival's: a slim banner under the header, nothing over the board's centre, the HR chip or the frame */
      const M = mine && window.TOPS_LOOK && window.TOPS_180; if (M) d.innerHTML = M.html();   /* S5 LOOK: the number in metal, lit by the room (tc/look/40hud.js), 1.85 s from the dart */
      place(d, g); document.body.appendChild(d); document.body.classList.add('s4maxon'); live = d; hud(false); sup(2100); if (M) M.play(d);
      if (mine) setTimeout(() => beat('180', mine, big, g), M ? 620 : big ? 420 : 300);
      // the slam lands ~170 ms in: the boom and the haptic go with it
      setTimeout(() => {
        try { if (typeof thump === 'function') { thump(62, .22, mine ? .5 : .25); thump(96, .12, mine ? .32 : .16, .02); } } catch (e) {}
        try { if (mine && !still() && navigator.vibrate) navigator.vibrate(big ? [40, 60, 40] : 40); } catch (e) {}
      }, M ? 560 : 170);
      const done = () => { if (live === d && !window.__s4maxHold) { d.remove(); live = null; document.body.classList.remove('s4maxon'); afterMoment(); } };   /* __s4maxHold: QA freezes it for shots */
      (d.querySelector('.mx-nm') || d.querySelector('.mx-bn')).addEventListener('animationend', ev => { if (ev.target === ev.currentTarget) done(); }); setTimeout(done, 2400);
      try { window.LOG && LOG('s4_max', { mine: !!mine, big: !!big }); } catch (e) {}
    } catch (e) {}
  }
  /* S4 dopamine #5 (Producer 20:18): THE 100+ CHECKOUT. The number slams in green-gold under 'CHECKOUT', the three darts that took it out
     land one by one as chips, a ring and sparks at the slam, one haptic pulse. 140+ says BIG CHECKOUT, 170 says THE BIG FISH. A rival's
     ton-plus out gets the small steel version. A match-winning checkout is left to Big Stage's own winning-dart cut. */
  function checkout(who, mine, n, labels) {
    try {
      if (live) { live.remove(); live = null; }
      const g = geo();
      const tag = n >= 170 ? 'THE BIG FISH' : n >= 140 ? 'BIG CHECKOUT' : 'CHECKOUT', d = document.createElement('div');
      d.className = 's4max s4co mx-big' + (mine ? '' : ' mx-opp') + (n >= 140 ? ' mx-hi' : ''); d.setAttribute('aria-hidden', 'true');
      const chips = (labels || []).slice(0, 3).map((l, i) => `<em style="animation-delay:${(.32 + i * .12).toFixed(2)}s">${esc(l)}</em>`).join('');
      d.innerHTML = mine ? `<i class="mx-fl"></i><div class="mx-up"><i class="mx-rg"></i>${SPARKS.map(([x, y, lg]) => `<i class="mx-sp${lg ? ' mx-lg' : ''}" style="--dx:${x.toFixed(1)}vmin;--dy:${y.toFixed(1)}vmin"></i>`).join('')}</div>${g.pad ? '<i class="mx-pf"></i>' : ''}<div class="mx-nm"><small class="mx-tg">${tag}</small><b>${n | 0}</b>${chips ? `<span class="mx-ch">${chips}</span>` : ''}</div>`
        : `<div class="mx-bn"><b>${n | 0}</b><small>${esc(String(who || '').split(' ')[0].toUpperCase())} · ${n >= 170 ? 'BIG FISH' : 'OUT'}</small></div>`;
      place(d, g); const LK = mine && window.TOPS_MO && TOPS_MO.big ? TOPS_MO.big(d, { n: n | 0, kind: n >= 170 ? 'fish' : 'out', tag, labels, g }) : 0; document.body.appendChild(d); d._t0 = performance.now(); document.body.classList.add('s4maxon'); live = d; hud(false); sup(3400); coAt = performance.now();
      if (mine) setTimeout(() => beat('checkout', mine, n >= 140, g), 480);
      setTimeout(() => {
        try { if (typeof thump === 'function') thump(70, .18, mine ? .45 : .22); if (mine && typeof sfxPerfect === 'function') sfxPerfect(n >= 140 ? 7 : 4); } catch (e) {}
        try { if (mine && !still() && navigator.vibrate) navigator.vibrate(n >= 170 ? [40, 60, 40] : 40); } catch (e) {}
      }, LK ? 440 : 170);
      const done = () => { if (live === d && !window.__s4maxHold) { d.remove(); live = null; document.body.classList.remove('s4maxon'); afterMoment(); } };
      { const e0 = d.querySelector('.mx-nm') || d.querySelector('.mx-bn'); if (e0) e0.addEventListener('animationend', ev => { if (ev.target === ev.currentTarget) done(); }); } setTimeout(done, LK || 2600);
      try { window.LOG && LOG('s4_checkout', { mine: !!mine, n }); } catch (e) {}
    } catch (e) {}
  }
  /* S4 dopamine #10 (Producer 20:18): '9-DARTER ON'. After two visits of a 501 leg, if the 3 darts left can still finish (141-170, no bogey
     number), the moment says so (gold, a hush and one pulse), then a slim pill stays under the header for the third visit: '9-DARTER ON · 141'
     counting down as the darts land, gone when it's done or broken. A rival's gets the pill only. The finish itself is the game's own
     NINE DARTER flash. */
  const BOGEY = new Set([169, 168, 166, 165, 163, 162, 159]);
  const OUT1 = n => n === 50 || (n > 0 && n <= 40 && n % 2 === 0);   // one dart: a double or the bull
  const canOut = (n, d) => d <= 0 ? n === 0 : n <= 0 ? n === 0 : d === 1 ? OUT1(n) : d === 2 ? n <= 110 && n !== 109 && n !== 108 && n !== 106 && n !== 105 && n !== 103 && n !== 102 && n !== 99 : n <= 170 && !BOGEY.has(n);
  let nineT = 0;
  function nine(tc, who, mine) {
    try {
      const g = geo(); clearInterval(nineT); document.querySelectorAll('.s4nine').forEach(e => e.remove()); NINE = true;
      const me = S.p[tc], start = me.score, leg = S.legSeq ? S.legSeq.length : 0;
      /* it follows the second 180's own moment (back-to-back = the full 1.6 s), never cuts it short */
      const wait = live ? (window.TOPS_180 ? 1950 : 1650) : 0;
      if (mine) setTimeout(() => { if (live) { live.remove(); live = null; }
        const d = document.createElement('div'); d.className = 's4max s4n9 mx-big'; d.setAttribute('aria-hidden', 'true');
        d.innerHTML = `<i class="mx-fl"></i><div class="mx-up"><i class="mx-rg"></i></div><div class="mx-nm"><small class="mx-tg">PERFECT LEG</small><b>9-DARTER ON</b><small class="mx-lf">${start} in 3</small></div>`;
        place(d, g); document.body.appendChild(d); document.body.classList.add('s4maxon'); live = d; hud(false);
        setTimeout(() => { try { if (typeof sfxHeart === 'function') sfxHeart(); if (!still() && navigator.vibrate) navigator.vibrate(30); } catch (e) {} }, 170);
        const done = () => { if (live === d && !window.__s4maxHold) { d.remove(); live = null; document.body.classList.remove('s4maxon'); afterMoment(); } };
        d.querySelector('.mx-nm').addEventListener('animationend', ev => { if (ev.target === ev.currentTarget) done(); }); setTimeout(done, 2600); }, wait);
      // the pill for the third visit
      const pill = document.createElement('div'); pill.className = 's4nine' + (mine ? '' : ' mx-opp'); pill.setAttribute('role', 'status');
      const name = mine ? '' : esc(String(who || '').split(' ')[0].toUpperCase()) + ' · ';
      const draw = () => { pill.innerHTML = `<b>${name}9-DARTER ON</b><span>${me.score}</span>`; pill.style.setProperty('--mx-bot', g.bot + 'px'); };
      draw(); setTimeout(() => { if (pill.isConnected || !S) return; document.body.appendChild(pill); }, (mine ? 1400 : 0) + wait);
      let last = me.legDarts;
      nineT = setInterval(() => { try {
        const gone = !S || S.p[tc] !== me || (S.legSeq ? S.legSeq.length : 0) !== leg || me.legDarts < 6 || me.legDarts >= 9 || me.score === 0 || !canOut(me.score, 9 - me.legDarts);
        if (gone) { clearInterval(nineT); pill.classList.add('out'); setTimeout(() => { pill.remove(); NINE = false; if (!live || !live.isConnected) { live = null; afterMoment(); } }, 400); return; }
        if (me.legDarts !== last) { last = me.legDarts; draw(); pill.classList.remove('tick'); void pill.offsetWidth; pill.classList.add('tick'); }
      } catch (e) { clearInterval(nineT); pill.remove(); NINE = false; } }, 150);
      try { window.LOG && LOG('s4_nine_on', { mine: !!mine, left: start }); } catch (e) {}
    } catch (e) {}
  }
  /* payoff-r1 (12 Dec): achVisit runs AFTER landCore has counted the leg (me.legs++ is in the winning dart's own code), so the winning leg is already in me.legs here: a match win is legs >= need, not legs + 1 >= need. The old +1 read every leg before the last one as a match win too (a 121 out in leg 1 of a best of 3 got no checkout moment). */
  const matchWin = (me) => { try { if (S.sets || S.setsTo) return false; const need = Math.ceil((S.bestOf || 1) / 2); return (me.legs || 0) >= need; } catch (e) { return false; } };
  const _av = achVisit;
  /* REWARD DIRECTOR step 3 (doc 143, behind ?rwdir=1): your 180 and your 100+ checkout ask TOPS_RWDIR for their slot, so the Major gap and the one-at-a-time rule
     see them, and the real end of the moment frees the slot. Flag off or director missing: exactly as before. The draw, the timings and the art are NOT changed
     here (the model's 2.4 s / 1.0 s plate lengths are logged as plan_ms next to the real length, to be tuned from the data). */
  function viaDir(kind, ctx, id, draw) {
    const D = window.TOPS_RWDIR; let h = null;
    try { if (D && D.live && D.live()) h = D.request({ kind, ctx, id, group: 'throw' }); } catch (e) { h = null; }
    if (!h || !h.live) { draw(); return; }
    let drawn = false;
    h.onStart(p => { if (drawn) return; drawn = true; const t0 = performance.now(); draw();
      try { window.LOG && LOG('rw_surface', { kind, plan_ms: p && p.durationMs, tier: p && p.tier }); } catch (e) {}
      const iv = setInterval(() => { if (!live || !live.isConnected || performance.now() - t0 > 6000) { clearInterval(iv); h.end(false); try { window.LOG && LOG('rw_surface_end', { kind, real_ms: Math.round(performance.now() - t0) }); } catch (e) {} } }, 100); });
  }
  const _moment = moment, _checkout = checkout;
  moment = function (who, mine, big) { if (!mine) return _moment(who, mine, big); viaDir('m180', { first: !!big, roll: 1 }, 'm180-' + Date.now(), () => _moment(who, mine, big)); };
  checkout = function (who, mine, n, labels) { if (!mine) return _checkout(who, mine, n, labels); viaDir('checkout', { score: n | 0 }, 'co-' + Date.now(), () => _checkout(who, mine, n, labels)); };
  window.achVisit = achVisit = function (tc, R, vs0) {
    /* ChatGPT 8.2 P1: a routine 180 clears in ~850 ms (the next dart unlocks ~950 ms after a 180, so the board is clear to aim); the full
       1.6 s is for your first ever 180 and a back-to-back 180 (read before the game's own hook marks them) */
    try { const me = S && S.p[tc]; hold = !!(R && !R.bust && me && !S.drill && (R.tot === 180 || (R.won && vs0 >= 100 && !matchWin(me)) || (!R.won && (S.start || 501) === 501 && me.legDarts === 6 && canOut(me.score, 3)))); } catch (e) { hold = false; }
    let big = false; try { const first = typeof achHas === 'function' && !achHas('firstmax'), b2b = !!(S && S.ach && S.ach.last180); big = first || b2b; } catch (e) {}
    const r = _av.apply(this, arguments);
    try { if (typeof S !== 'undefined' && S && !S.drill && R && !R.bust && R.tot === 180) { const me = S.p[tc]; if (me) { const mine = tc === 0 && !me.ai && !me.remote; moment(me.disp || me.name, mine, mine && big); } } } catch (e) {}
    try { if (typeof S !== 'undefined' && S && !S.drill && R && !R.bust && !R.won && (S.start || 501) === 501) { const me = S.p[tc]; if (me && me.legDarts === 6 && canOut(me.score, 3)) nine(tc, me.disp || me.name, tc === 0 && !me.ai && !me.remote); } } catch (e) {}
    try { if (typeof S !== 'undefined' && S && !S.drill && R && !R.bust && R.won && vs0 >= 100) { const me = S.p[tc]; if (me && !matchWin(me)) checkout(me.disp || me.name, tc === 0 && !me.ai && !me.remote, vs0, R.labels); } } catch (e) {}
    if (hold && !live) afterMoment();   /* nothing played after all: let the toasts out */
    return r;
  };
  /* anything the old code draws for the same event after the window opened (core's maximum text, v10's CHECKOUT card) is taken out as it appears */
  try { new MutationObserver(ms => { if (!document.body.classList.contains('s4sup')) return; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.id === 'coCard' || (n.classList && n.classList.contains('tc-maxtxt')))) n.remove(); })); }).observe(document.body, { childList: true }); } catch (e) {}
  /* the old text callout for the same event ('180', 'Game shot', 'RESPECT') is not drawn at all while the moment's window is open: the CSS alone let
     it come back when its own timer ran past the moment (a slow phone, a short moment) */
  if (typeof flash === 'function') { const _f = flash; flash = function (txt) { try { if (document.body.classList.contains('s4sup') && /^(180|game shot|respect)$/i.test(String(txt).trim())) return; } catch (e) {} return _f.apply(this, arguments); }; }
  /* ONE checkout number on a winning double (Producer 12:49). The old game drew it twice: the 'Game shot' callout's 'N checkout' line and v10's CHECKOUT
     card, and a match win added Big Stage's cut. Now: 100+ leg out = the new moment alone (above); a smaller leg out = the CHECKOUT card alone (the caller still
     says 'Game shot'); a match win = the 'Game shot, and the match · N out' line alone; under Big Stage's winner cut, neither. */
  function matchWon() { try { return !!(S && S.p && !S.sets && !S.setsTo && S.p.some(p => (p.legs || 0) >= Math.ceil((S.bestOf || 1) / 2))); } catch (e) { return false; } }
  if (typeof flash === 'function') { const _f3 = flash; flash = function (txt, cls, sub) { try { if (String(txt) === 'Game shot' && S && !S.drill && !S.online && !/match/i.test(String(sub || ''))) return; } catch (e) {} return _f3.apply(this, arguments); }; }
  try { new MutationObserver(ms => { if (!matchWon()) return; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.id === 'coCard') n.remove(); })); }).observe(document.body, { childList: true }); } catch (e) {}
  /* the leg after a ton-plus checkout: the moment gets its payoff beat (~0.65 s from the slam), then it steps out (0.2 s fade) with the old CHECKOUT
     card, so nothing sits over the between-legs card or the next leg's first dart (Producer 10:05: leg-win lag) */
  if (typeof endLeg === 'function') { const _e = endLeg; endLeg = function () { const self = this, args = arguments, snap = S;
    const go = () => { try { const c = document.getElementById('coCard'); if (c) c.remove(); document.body.classList.remove('s4sup');
        if (live && live.isConnected) { const d = live; d.classList.add('mx-out'); setTimeout(() => { if (live === d) { d.remove(); live = null; document.body.classList.remove('s4maxon'); afterMoment(); } }, 220); } } catch (e) {}
      return _e.apply(self, args); };
    try { if (live && live.isConnected && live._t0) { const left = 650 - (performance.now() - live._t0); if (left > 40) { setTimeout(() => { if (S === snap && !(S && S.done)) go(); }, left); return; } } } catch (e) {}
    return go(); }; }
  window.TOPS_S4MAX = { onCelebrate: null, geo, canOut, nine: (mine, who) => { try { const tc = mine === false ? 1 : 0; nine(tc, who || (S.p[tc] && S.p[tc].name), mine !== false); } catch (e) {} }, play: (mine, who, big) => moment(who || 'Rival', mine !== false, !!big), checkout: (n, mine, labels, who) => checkout(who || 'Rival', mine !== false, n || 121, labels || ['T20', 'T11', 'D14']) };
})();
