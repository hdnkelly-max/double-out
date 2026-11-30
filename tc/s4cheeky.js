/* S4 cheeky moments (Experience, behind ?s4=1). Hayden via Producer 30 Nov 18:40: "TOPS is a private game between adult mates; more
   cheeky, crude humour." Design + ChatGPT round: wip/s4/town-experience wip/s4/cheeky/DESIGN.md. Art: Director (assets/s4/cheeky/*).
   1. The Helicopter: the DEFAULT 180 celebration (your 180, Locker 180 slot empty, or set to it). 2 s in the camera pane only (your half,
      never over the board), a tap skips it and never becomes a throw. Censored cartoon: the chibi from behind, hips swinging, a big
      spinning TOPS flight and a CENSORED tape over everything below the shirt (Director draws nothing under them). The caller's own 180
      call plays as always; a crowd line by level sits over it.
   2. House moments: about 1 in 8 Home visits, at most once a day, never the same one twice running, never in your first week or over a
      sheet: a postcard of a fictional Boys' Trip crew mate doing something daft in your house, one line, one button. Nothing in the game
      changes (no money, items or stats).
   3. Cheeky mode: a switch in the ☰ menu, ON by default, kept in the save (save.s4cheeky.on). Off: none of the above.
   Art is optional: a piece whose art isn't in yet doesn't play (so this can ship behind the preview as Director's files land). */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const ART = 'assets/s4/cheeky/';
  const st = () => { try { if (!save.s4cheeky) save.s4cheeky = { on: true }; return save.s4cheeky; } catch (e) { return { on: true }; } };
  const on = () => st().on !== false;
  const keep = () => { try { persist(); } catch (e) {} };
  const lvl = () => { try { return Math.max(0, Math.min(6, career().circuit.level | 0)); } catch (e) { return 0; } };
  const CROWD = ['PUT IT AWAY, MATE!', "We've got a bloody dress code!", "That's not regulation equipment!", 'Someone check his flight dimensions!', 'Typical behaviour across the ditch!', "That's coming out of your prize money.", "Polite cough. We've gone to adverts."];
  /* Producer 21:27: vary the caption: the level's own line plus a few that fit anywhere, picked at random (never the same twice running) */
  const ANY = ['Mate. It\'s a Tuesday.', 'The RSA committee will be in touch.', 'Not in front of the nan.', 'Somebody get him a towel.', 'That one\'s going on the Back Page.'];   /* dry beats loud (ChatGPT P1) */
  let lastCap = ''; const caption = () => { const pool = [CROWD[lvl()], ...ANY].filter(x => x !== lastCap); lastCap = pool[(Math.random() * pool.length) | 0]; return lastCap; };
  const ICON = { kebab: '🥙', telly: '📺', sugar: '🥄', fridge: '🧀', mow: '🚜', cone: '🚧' };
  const MOMENTS = [
    { id: 'kebab', t: "Apparently it's his emotional support kebab.", b: 'Leave him be' },
    { id: 'telly', t: 'Not a single bloody dart in the board.', b: 'Confiscate darts' },
    { id: 'sugar', t: "Caught one of the boys with the sugar in three neat lines on the bench. 'It's for the coffee.' There is no coffee.", b: 'Yeah, right' },
    { id: 'fridge', t: 'Caught him halfway through a block of cheese.', b: 'Shut the fridge' },
    { id: 'mow', t: 'Council noise complaint. Lawns look mint, though.', b: 'Bring him inside' },
    { id: 'cone', t: "Built a monument. Couldn't build a sentence.", b: 'Get the hose' },
  ];
  // art: loaded and decoded before use; a file that fails marks that piece missing (it doesn't play)
  const IMG = {};
  const load = f => IMG[f] || (IMG[f] = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => res(i)); i.onerror = () => res(null); i.src = ART + f; }));
  const HELI = ['heli_1.webp', 'heli_2.webp', 'heli_3.webp', 'heli_flight.webp', 'heli_tape.webp'];

  const buzz = p => { try { if (typeof save !== 'undefined' && save && save.haptics === false) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  /* ---------- 1 the Helicopter ---------- */
  // whoop-whoop: two rising two-tone calls (the game's own audio context; silent when sound is off)
  function whoop() { try { const c = typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; if (!c) return; { const t = c.currentTime + .3, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'sine';   /* a spinning whistle, then dead silence at the stop (ChatGPT P1) */
      o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(1500, t + .9); l.frequency.value = 14; lg.gain.value = 120; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .05); g.gain.setValueAtTime(.08, t + .88); g.gain.linearRampToValueAtTime(.0001, t + .9);
      o.connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t + .92); l.stop(t + .92); } } catch (e) {} }
  const H = { el: null, t: 0, pend: 0, engine: false, engineSaw: false };
  // Engine's hook: window 'tops:180' after the slam ({ detail: { seat } }); seat 0 (you) only
  window.addEventListener('tops:180', ev => { const d = (ev && ev.detail) || {}; if ((d.seat | 0) !== 0) return; H.engine = true; H.engineSaw = true; clearTimeout(H.pend); H.pend = 0;
    try { if (mine()) helicopter(S && S.p && S.p[0] ? (S.p[0].disp || S.p[0].name) : ''); } catch (e) {} setTimeout(() => { H.engineSaw = false; }, 1500); });
  function pane() { const s = getComputedStyle(document.documentElement), n = v => parseFloat(s.getPropertyValue(v)) || 0; const r = { x: n('--lk-px'), y: n('--lk-py'), w: n('--lk-pw'), h: n('--lk-ph') }; return r.w > 100 && r.h > 120 ? r : null; }
  function heliDone(why) { document.documentElement.classList.remove('s4heli'); const e = H.el; if (!e) return; H.el = null; clearTimeout(H.t); e.classList.add('out'); setTimeout(() => e.remove(), 260); LOG('s4_cheeky_heli_end', { why }); }
  async function helicopter(name) {
    if (!on() || H.el || H.busy) return false;
    try { if (typeof S !== 'undefined' && S) { if (H.matchS === S) { LOG('s4_cheeky_heli_skip', { why: 'once a match' }); return false; } } } catch (e) {}   /* the first 180 of a match only (ChatGPT P1: repetition fatigue) */
    H.busy = true; try { if (typeof S !== 'undefined' && S) H.matchS = S; } catch (e) {}
    /* Producer 21:27: Big Stage cuts to the crowd on a 180 too; the Helicopter IS the 180 celebration, so while it plays Big Stage's cut and
       its caller line are hidden (html.s4heli), never both on screen. Engine's shared pop-up queue will order them properly. */   // one at a time: two calls inside the async art check made two
    try { return await heliIn(name); } finally { H.busy = false; } }
  async function heliIn(name) {
    /* Producer 20:53: the Helicopter is THE default 180 now, so it can't wait for Director's art: until heli_*.webp land, the stand-in is
       the game's own render of your player (V.heroShot) swinging, a spinning TOPS flight and the CENSORED tape across the middle, all
       drawn here. Director's files replace it the moment they're in. */
    const imgs = await Promise.all(HELI.map(load)), art = !imgs.some(x => !x);
    let hero = ''; if (!art) { try { hero = V.heroShot ? V.heroShot(save.look, save.name || 'You', career().tier | 0, save.flight) || '' : ''; } catch (e) {} if (!hero) { LOG('s4_cheeky_heli_skip', { why: 'art' }); return false; } }
    const P = pane(); if (!P) return false;
    const e = H.el = document.createElement('div'); e.id = 's4Heli'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'The Helicopter, censored');
    Object.assign(e.style, { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px', height: P.h + 'px' });
    e.innerHTML = (art ? `<div class="fig"><img class="f1" src="${ART}heli_1.webp" alt=""><img class="f2" src="${ART}heli_2.webp" alt=""><img class="f3" src="${ART}heli_3.webp" alt="">
      <img class="fl" src="${ART}heli_flight.webp" alt=""><img class="tp" src="${ART}heli_tape.webp" alt=""></div>`
      : `<div class="fig sb"><img class="hero" src="${hero}" alt=""><span class="blur"></span><span class="tape2"><b>Censored</b></span></div>
         <div class="rx"><span class="nan"><i>🙈</i><small>Nan</small></span><span class="mates"><i>🙌</i><small>The boys</small></span></div>`) + `<div class="cr"><b>${esc(caption())}</b></div>`;
    const swallow = ev => { ev.preventDefault(); ev.stopPropagation(); };
    e.addEventListener('pointerdown', ev => { swallow(ev); heliDone('tap'); }); ['pointerup', 'touchstart', 'touchend', 'click', 'mousedown', 'mouseup'].forEach(t => e.addEventListener(t, swallow, { passive: false }));
    document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on')); document.documentElement.classList.add('s4heli');
    whoop(); buzz([20, 60, 20, 60, 20]);   // the spin, felt (Producer 22:15: every moment has sound + haptic)
    try { if (S) S.noPullUntil = Math.max(S.noPullUntil || 0, performance.now() + 400); } catch (x) {}
    /* comedy timing (ChatGPT P1): 0.3 s turn, 0.9 s of helicopter, then it STOPS dead and the crowd is embarrassed for 0.8 s */
    setTimeout(() => { if (H.el === e) { e.classList.add('stop'); buzz(45); } }, 1200);
    H.t = setTimeout(() => heliDone('time'), window.TOPS_S4CHEEKY_HOLD ? 60000 : 2000);   // HOLD: frame captures only (a screenshot can take longer than the 2 s) LOG('s4_cheeky_heli', { lv: lvl(), name }); return true;
  }
  // your 180, when the Locker's 180 slot is empty (the default) or set to the Helicopter; any other equipped 180 celebration plays instead
  const mine = () => { try { const c = save.look && save.look.cel; return !c || !c.max || c.max === 'cel_heli'; } catch (e) { return true; } };
  if (typeof achVisit === 'function') {
    const _av = achVisit;
    window.achVisit = achVisit = function (tc, R) {
      const r = _av.apply(this, arguments);
      try { if (tc === 0 && R && !R.bust && R.tot === 180 && S && !S.online && S.p && S.p[0] && !S.p[0].ai && mine()) { const nm = S.p[0].disp || S.p[0].name; clearTimeout(H.pend);
          /* Engine's 180 slam (score slam, roar, haptic) plays first and fires 'tops:180' when it's done; until Engine ships that hook (or if it
             doesn't fire), the Helicopter follows our own detection after a beat, so it never sits on top of the slam */
          H.pend = setTimeout(() => { H.pend = 0; if (!H.engineSaw) helicopter(nm); }, H.engine ? 1600 : 450); } } catch (e) { console.warn('s4 cheeky', e); }
      return r;
    };
  }
  // a match start warms the art, so the first 180 has nothing to wait for (5 small files, only while cheeky and the default)
  if (typeof beginMatch === 'function') { const _bm = beginMatch; window.beginMatch = beginMatch = function () { const r = _bm.apply(this, arguments); try { if (on() && mine()) HELI.forEach(load); } catch (e) {} return r; }; }

  /* ---------- 2 house moments ---------- */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const busy = () => !!document.querySelector('.tc-sheet, .tc-poster, .tcpk, .rb-sheet, .s3-sheet, .s4s5, #s3Wel, .s4hh-mini, #s4Hm, #s4ldLoad, .s4l-first, [aria-modal="true"]');
  const firstWeek = () => { try { const k = career().circuit; return (k.week | 0) < 2 && !(k.history || []).length; } catch (e) { return true; } };
  let roll = () => Math.random() < 1 / 8;
  // the Boys' Trip cards (TC_DATA, from Director's s4-cards.json): picture, name, flavour line
  const boys = () => { try { return (window.TC_DATA && TC_DATA.CARDS || []).filter(c => c.set === 's4_boys_trip' && c.flavour).map(c => ({ id: c.id, n: c.name, line: c.flavour, src: 's3/assets/cards/art/' + c.id + '.webp' })); } catch (e) { return []; } };
  async function houseMoment(force) {
    const s = st(); if (!on() || document.getElementById('s4Hm') || busy()) return false;
    if (!force && (s.hmDay === today() || firstWeek() || !roll())) return false;
    let pool = MOMENTS.filter(m => m.id !== s.hmLast), m = pool[(Math.random() * pool.length) | 0], img = await load('hm_' + m.id + '.webp'), src = ART + 'hm_' + m.id + '.webp', kick = 'Meanwhile, at your place';
    /* Producer 21:16: until Director's hm_*.webp land, the Boys' Trip crew (Director's own S4 card set: its art, name and line) turn up
       at your place instead: a real card's picture and words, nothing invented */
    let icon = '';
    /* no art yet: half the time a written gag with its cartoon icon (the line-of-sugar one included), half the time the Boys' Trip crew card */
    if (!img && (force === 'gag' || (force !== 'crew' && Math.random() < .5))) { icon = ICON[m.id] || '😬'; kick = "One of the boys is round"; }
    else if (!img) { const B = boys().filter(c => c.id !== s.hmLast); const c = B[(Math.random() * B.length) | 0];
      const ci = c && await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = c.src; });
      if (!ci) { LOG('s4_cheeky_hm_skip', { id: m.id, why: 'art' }); return false; }
      m = { id: c.id, t: `${c.n}. ${c.line}`, b: 'Leave them to it' }; src = c.src; kick = "The Boys' Trip crew are round"; }
    const app = document.getElementById('rbApp'); if (!app || app.hidden || !app.querySelector('.s4hh') || busy()) return false;
    s.hmDay = today(); s.hmLast = m.id; keep();
    const d = document.createElement('div'); d.id = 's4Hm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Someone is in your house');
    d.innerHTML = `<div class="pc"><div class="ph${icon ? ' ic' : ''}">${icon ? `<span aria-hidden="true">${icon}</span>` : `<img src="${src}" alt="">`}</div><span class="k">${esc(kick)}</span><p>${esc(m.t)}</p><button type="button" class="go">${esc(m.b)}</button></div>`;
    const close = ev => { if (ev) { ev.preventDefault(); ev.stopPropagation(); } d.classList.add('out'); setTimeout(() => d.remove(), 240); LOG('s4_cheeky_hm_close', { id: m.id }); };
    d.addEventListener('click', close); app.appendChild(d); requestAnimationFrame(() => d.classList.add('on'));
    // a little door-knock: sound + haptic
    try { const c = typeof AU !== 'undefined' && AU && AU.ctx && AU.on !== false ? AU.ctx : null; if (c) [0, .14].forEach(dl => { const t = c.currentTime + dl, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(90, t + .08); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .1); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .12); }); } catch (e) {}
    buzz([14, 120, 14]); LOG('s4_cheeky_hm', { id: m.id }); return true;
  }
  // a Home visit: the house view appears in the hub (re-draws while already on Home don't count)
  let wasHome = false;
  const seeHome = () => { const app = document.getElementById('rbApp'), now = !!(app && !app.hidden && app.querySelector('.s4hh')); if (now && !wasHome) setTimeout(() => houseMoment(false), 900); wasHome = now; };
  const watch = () => { const app = document.getElementById('rbApp'); if (!app) return setTimeout(watch, 600); new MutationObserver(seeHome).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); seeHome(); };
  watch();

  /* ---------- 3 Cheeky mode in the ☰ menu ---------- */
  const label = () => `Cheeky mode: ${on() ? 'On' : 'Off'}`;
  const menuObs = () => { const app = document.getElementById('rbApp'); if (!app) return setTimeout(menuObs, 600); new MutationObserver(() => addToggle(0)).observe(app, { childList: true }); };
  const IC_CHEEKY = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-3.5 6.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zm7 0a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zM7.5 14h9c-.6 2-2.4 3.4-4.5 3.4S8.1 16 7.5 14z" fill="currentColor"/><path d="M15.2 8.2l2.2-1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  /* the S4 menu (tc/s4set1.js) dresses the sheet and moves any button it doesn't know into 'For testers': wait for its switches row, then
     sit beside Sound and Caller in the same style; an undressed sheet gets a plain button */
  function addToggle(tries) { const m = document.getElementById('rbMenuSheet'); if (!m || m.querySelector('[data-cheeky]')) return;
    const sw = m.querySelector('.s4r-sw'); if (!sw && (tries | 0) < 8) { setTimeout(() => addToggle((tries | 0) + 1), 50); return; }
    const b = document.createElement('button'); b.type = 'button'; b.dataset.cheeky = '1';
    const draw = () => { if (sw) { b.className = 's4r-tg'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on())); b.innerHTML = `${IC_CHEEKY}<b>Cheeky</b><small>${on() ? 'On' : 'Off'}</small><i></i>`; b.setAttribute('aria-label', label()); }
      else { b.setAttribute('aria-pressed', String(on())); b.textContent = label(); } };
    draw();
    b.addEventListener('click', ev => { ev.stopPropagation(); const s = st(); s.on = !on(); keep(); draw(); LOG('s4_cheeky_mode', { on: on() }); if (!on()) { heliDone('off'); const h = document.getElementById('s4Hm'); if (h) h.remove(); } });
    (sw || m).appendChild(b); }
  menuObs();

  window.TOPS_S4CHEEKY = { on, set: v => { st().on = !!v; keep(); }, helicopter, houseMoment, MOMENTS, CROWD, _roll: f => { roll = f; }, _newMatch: () => { H.matchS = null; } };   // _newMatch: tests only
})();
