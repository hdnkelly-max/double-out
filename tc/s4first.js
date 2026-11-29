/* S4 first run (Experience wip/s4/first-run, ChatGPT 9.3; Producer 30 Nov: Tier 0, the biggest player-facing win), behind ?s4=1.
   Four taps to the first match: Start your career, That's me, the Kauri Arms, Play your first match. The town is seen before match one.
   1 Welcome, new players only (no Circuit history, no throws): the game's own once-per-device #s3Wel with the first-run copy
     (EVERY CAREER STARTS AT THE PUB.) and 'Played before? Sign in'. Returning players keep Set 4's Season 4 welcome (tc/s4set4.js).
   2 Creator: Set 2's design; That's me is sticky (tc/s4ftp.js); a 3-step chip (Your player · Tūī Downs · First throw).
   3 The creator's That's me used to open Jonno's chat screen (showMsg(STORY.intro, … playNext)). Now the street opens, already at the
     Kauri Arms: Jonno's text as a toast, then a pill; the Start here pin gets the red ring and 'Tap the Kauri Arms'. Nothing blocks:
     the pin, the pub's marker, the League night dock or the pill opens the Kauri Arms card.
   4 The Kauri Arms card: the draw (the town's own booking, the Circuit's match), Jonno's line, and PLAY YOUR FIRST MATCH, which is the
     town's own play (the same match as before; back at the pub's door after it).
   If the street can't open (no WebGL, no week), the game's own chat screen runs as before. */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const asset = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // a new player: no Circuit history or live match, and never thrown a dart (a returning player has one or the other)
  function isNew() { try { const c = save.career, k = c && c.circuit; if (k && ((k.history || []).length || k.live)) return false; return !((save.totThrows || 0) > 0); } catch (e) { return true; } }
  const STEPS = ['Your player', 'Tūī Downs', 'First throw'];
  const stepChip = i => `<span class="s4fr-steps" aria-label="Step ${i + 1} of 3: ${STEPS[i]}">${STEPS.map((s, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('')}<b>${STEPS[i]}</b></span>`;

  /* ---------- 1 the welcome, for a new player ---------- */
  function welcomeFirst(d) {
    if (!d || d.dataset.s4fr || !isNew()) return; const box = d.querySelector('.s3-welbox'), go = d.querySelector('#s3WelGo'); if (!box || !go) return;
    d.dataset.s4fr = '1'; d.classList.add('s4fr-wel');
    const art = d.querySelector('.s3-welart'); if (art) art.style.backgroundImage = `url(${asset('s3/plates/pub_walk.webp')})`;
    const h = box.querySelector('h2'), ul = box.querySelector('ul'), k = d.querySelector('.s3-welk'); if (k && h) box.insertBefore(k, h);   /* the mock's tag sits over the headline */
    if (h) h.innerHTML = 'Every career<br><em>starts at the pub.</em>';
    if (ul) ul.outerHTML = '<p class="s4fr-lede">Make your player, walk into the Kauri Arms and throw your first dart. About 30 seconds.</p>';
    go.innerHTML = '<b>Start your career</b><small>Pub to the Palace · 7 levels</small>';
    if (!box.querySelector('.s4fr-in')) { const a = document.createElement('p'); a.className = 's4fr-in'; a.innerHTML = 'Played before? <button type="button">Sign in</button>'; box.appendChild(a);
      a.querySelector('button').onclick = () => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} d.remove(); LOG('s4fr_signin', {}); try { showLogin(); } catch (e) { console.warn('s4 first sign in', e); } }; }
  }
  // set 4 restyles the same overlay first (its observer runs before ours): ours goes on after, for a new player only
  function welWatch() { const d = $id('s3Wel'); if (d) { if (!d.dataset.s4w) { setTimeout(welWatch, 30); return; } welcomeFirst(d); } }
  new MutationObserver(() => { if ($id('s3Wel') && !$id('s3Wel').dataset.s4fr) welWatch(); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- 2 the creator's step chip (a new career only) ---------- */
  function creatorChip() { const cr = $id('creator'); if (!cr || cr.hidden || !creatorChip.on) return; if (cr.querySelector('.s4fr-steps')) return;
    const host = cr.querySelector('#s4crStage') || cr.querySelector('.cx-stage') || cr.firstElementChild; if (!host) return;
    host.insertAdjacentHTML('afterbegin', `<div class="s4fr-crk">${stepChip(0)}</div>`); }
  if (typeof window.showCreator === 'function') { const _sc = window.showCreator; window.showCreator = function (editing) { creatorChip.on = !editing && isNew(); const r = _sc.apply(this, arguments); setTimeout(creatorChip, 0); setTimeout(creatorChip, 120); return r; }; }

  /* ---------- 3 + 4 the street, already at the Kauri Arms ---------- */
  const CSS = `
  .s4fr-jon{position:absolute;left:12px;right:12px;top:calc(96px + env(safe-area-inset-top,0px));z-index:40;display:flex;align-items:center;gap:12px;max-width:440px;margin:0 auto;padding:12px 14px;border:0;border-radius:16px;background:#f4f1ea;color:#121317;text-align:left;font:600 14.5px/1.35 Inter,system-ui,sans-serif;box-shadow:0 14px 34px rgba(0,0,0,.5);cursor:pointer;transform-origin:100% 50%;transition:left .45s cubic-bezier(.2,.8,.2,1),padding .45s,border-radius .45s,max-width .45s,transform .45s,opacity .3s}
  .s4fr-jon .av{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#e1262d;color:#fff;font:800 16px/1 Inter,system-ui,sans-serif}
  .s4fr-jon .tx{min-width:0}.s4fr-jon small{display:block;margin-bottom:3px;font:800 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6d6f76}
  .s4fr-jon .pl{display:none}
  .s4fr-jon.pill{left:auto;right:12px;max-width:260px;padding:7px 14px 7px 7px;border-radius:999px;font-size:13.5px}
  .s4fr-jon.pill .av{width:30px;height:30px;font-size:13px}.s4fr-jon.pill .full{display:none}.s4fr-jon.pill .pl{display:block;font-weight:700}
  .s4fr-jon.in{animation:s4frIn .35s cubic-bezier(.2,.8,.2,1)}@keyframes s4frIn{from{opacity:0;transform:translateY(-12px)}}
  #hint.s4fr-ring{box-shadow:0 0 0 3px #e1262d,0 0 0 7px rgba(225,38,45,.28),0 10px 26px rgba(0,0,0,.5)!important;animation:s4frPulse 1.6s ease-in-out infinite}
  @keyframes s4frPulse{50%{box-shadow:0 0 0 3px #e1262d,0 0 0 11px rgba(225,38,45,.12),0 10px 26px rgba(0,0,0,.5)}}
  #hint .s4fr-tap{position:absolute;left:calc(100% + 10px);top:calc(100% + 8px);display:flex;align-items:center;gap:6px;white-space:nowrap;padding:8px 12px;border-radius:999px;background:rgba(10,11,14,.88);border:1px solid rgba(255,255,255,.16);color:#fff;font:700 13.5px/1 Inter,system-ui,sans-serif;pointer-events:none}
  #hint .s4fr-tap::before{content:'';width:0;height:0;border:6px solid transparent;border-right:9px solid #fff;border-left:0}
  .s4fr-steps{display:inline-flex;align-items:center;gap:4px;padding:6px 11px 6px 9px;border-radius:999px;background:rgba(10,11,14,.78);border:1px solid rgba(255,255,255,.14);color:#f4f1ea;font:800 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase}
  .s4fr-steps i{display:block;width:12px;height:3px;border-radius:2px;background:rgba(255,255,255,.3)}.s4fr-steps i.done{background:#f4f1ea}.s4fr-steps i.on{background:#e1262d}.s4fr-steps b{margin-left:5px;font:inherit}
  .s4fr-tk{position:absolute;left:0;right:0;top:calc(62px + env(safe-area-inset-top,0px));z-index:39;display:flex;justify-content:center;pointer-events:none}
  .s4fr-card{position:absolute;inset:0;z-index:70;display:flex;flex-direction:column;justify-content:flex-end;background:#0b0c0f;color:#f4f1ea;font-family:Inter,system-ui,sans-serif;animation:s4frUp .32s cubic-bezier(.2,.8,.2,1)}
  @keyframes s4frUp{from{opacity:0;transform:translateY(28px)}}
  .s4fr-card .art{position:absolute;inset:0 0 34%;background:center 40%/cover no-repeat}
  .s4fr-card .art::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,12,15,.15) 0,rgba(11,12,15,0) 40%,#0b0c0f 100%)}
  .s4fr-card .x{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top,0px));z-index:2;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(10,11,14,.6);color:#fff;font:400 22px/1 Inter,system-ui,sans-serif;cursor:pointer}
  .s4fr-card .bd{position:relative;padding:0 16px calc(18px + env(safe-area-inset-bottom,0px));max-width:520px;width:100%;box-sizing:border-box;margin:0 auto}
  .s4fr-card .tag{display:inline-block;padding:5px 8px;border-radius:4px;background:#e1262d;color:#fff;font:800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase}
  .s4fr-card h3{margin:10px 0 14px;font:400 46px/.92 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.02em;text-transform:uppercase}
  .s4fr-card .jq{margin:0 0 14px;padding:2px 0 2px 12px;border-left:3px solid #e1262d;font:600 15px/1.4 Inter,system-ui,sans-serif;color:#e6e3dc}
  .s4fr-card .jq small{display:block;margin-bottom:5px;font:800 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#a7a39b}
  .s4fr-card .op{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:12px;border-radius:14px;background:#16171c;border:1px solid #2d2f37}
  .s4fr-card .op .ph{flex:none;width:58px;height:58px;border-radius:50%;overflow:hidden;background:#24262d;border:2px solid #f4f1ea;display:grid;place-items:center;font:400 24px/1 'Bebas Neue',Impact,sans-serif}
  .s4fr-card .op .ph img{width:100%;height:100%;object-fit:cover}
  .s4fr-card .op .t{flex:1;min-width:0}.s4fr-card .op small{display:block;font:600 12.5px/1.3 Inter,system-ui,sans-serif;color:#a7a39b}
  .s4fr-card .op b{display:block;margin:3px 0;font:400 28px/1 'Bebas Neue',Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .s4fr-card .op .nx{flex:none;font:800 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#a7a39b}
  .s4fr-card .go{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:64px;border:0;border-radius:14px;background:#e1262d;color:#fff;cursor:pointer}
  .s4fr-card .go b{font:400 30px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.06em;text-transform:uppercase}.s4fr-card .go small{font:700 12px/1 Inter,system-ui,sans-serif;opacity:.92}
  .s4fr-card .go:disabled{opacity:.6}
  @media (max-width:380px){.s4fr-card .op .nx{display:none}.s4fr-card h3{font-size:42px}}
  .s4fr-card button:focus-visible,.s4fr-jon:focus-visible{outline:2px solid #fff;outline-offset:3px}
  @media (prefers-reduced-motion:reduce){.s4fr-jon,.s4fr-card{animation:none!important;transition:none!important}#hint.s4fr-ring{animation:none}}`;
  const JON = { full: 'We’re one short at the Kauri tonight. 501, knockout. You in? First beer’s on me.', pill: 'You in? Kauri Arms, tonight', card: 'Fill in for us? Eight of us, knockout. First beer’s on me.' };
  let FR = null;   // the first run in progress: { root, w, done, timers }
  function firstTown(done) {
    const TV = window.TOPS_TOWNVIEW; if (!TV || !window.TOPS_TOWN) return false;
    try { localStorage.removeItem('tops_town_seen'); sessionStorage.removeItem('tops_town_back'); } catch (e) {}   // the Start here pin is the first-visit pin
    if (TV.isOpen()) TV.close('first');
    if (!TV.open('first')) return false;
    const host = $id('s4Town'), root = host && host.shadowRoot; if (!root) { TV.close('first'); return false; }
    const w = TOPS_TOWN.week(); const v = (w && w.tonight && w.tonight.v) || 'pub';
    FR = { root, v, done, T: [] }; LOG('s4fr_town', { v });
    const st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
    const tk = document.createElement('div'); tk.className = 's4fr-tk'; tk.innerHTML = stepChip(1); root.appendChild(tk);
    const j = document.createElement('button'); j.type = 'button'; j.className = 's4fr-jon in'; j.setAttribute('aria-label', 'Jonno: ' + JON.full);
    j.innerHTML = `<span class="av" aria-hidden="true">J</span><span class="tx"><span class="full"><small>Jonno · just now</small>${esc(JON.full)}</span><span class="pl">${esc(JON.pill)}</span></span>`;
    root.appendChild(j);
    const hint = root.getElementById('hint');
    // beat 2 (2.6 s, or the first touch): the toast becomes a pill, the pin gets the ring and the arrow
    const beat2 = () => { if (!FR || FR.b2) return; FR.b2 = 1; j.classList.add('pill'); tk.style.display = 'none';
      if (hint && !hint.querySelector('.s4fr-tap')) { hint.classList.add('s4fr-ring'); hint.insertAdjacentHTML('beforeend', '<span class="s4fr-tap">Tap the Kauri Arms</span>'); } };
    FR.T.push(setTimeout(beat2, still() ? 1800 : 2600));
    // the pin, the pub's marker, the League night dock and the pill all open the card (capture: before the street's own walk)
    root.addEventListener('click', ev => { if (!FR || FR.card) return; const t = ev.target;
      const hit = t.closest && (t.closest('#hint') || t.closest('.s4fr-jon') || t.closest(`.bcn[data-b="${v}"]`) || t.closest('[data-a="tonight"]'));
      if (!hit) { if (!FR.b2) beat2(); return; } ev.preventDefault(); ev.stopPropagation(); beat2(); card(); }, true);
    root.addEventListener('pointerdown', () => { if (FR && !FR.b2) beat2(); }, true);
    return true;
  }
  function card() {
    const R = FR && FR.root; if (!R) return; FR.card = true; LOG('s4fr_card', {});
    let r = null; try { r = TOPS_TOWN.go(FR.v, 'book'); } catch (e) { console.warn('s4 first book', e); }
    const o = r && r.ok && r.opp, w = TOPS_TOWN.week(), t = w && w.tonight, legs = o && /best of (\d+)/.exec(o.fmt || ''), ft = legs ? Math.ceil(+legs[1] / 2) : 2;
    const initials = n => String(n || '?').split(/\s+/).filter(x => !/^the$/i.test(x)).map(x => x[0]).join('').slice(0, 2).toUpperCase();
    const d = document.createElement('div'); d.className = 's4fr-card'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 's4frH');
    d.innerHTML = `<div class="art" style="background-image:url(${asset('s3/plates/pub_walk.webp')})"></div><button type="button" class="x" aria-label="Back to the street">×</button>
      <div class="bd"><span class="tag">${esc((t && t.t) || 'League night')} · Tonight</span><h3 id="s4frH">The Kauri Arms</h3>
      <p class="jq"><small>Jonno</small>${esc(JON.card)}</p>
      ${o ? `<div class="op"><span class="ph">${o.img ? `<img alt="" src="${o.img}">` : esc(initials(o.f || o.n))}</span><span class="t"><small>${esc(o.round || (t && t.round) || 'Tonight')} · first to ${ft} legs · 501</small><b>${esc(o.f || o.n)}</b><small>Averages about ${o.a}</small></span><span class="nx">You next</span></div>` : ''}
      <button type="button" class="go"><b>Play your first match</b><small>${esc(o && o.round ? o.round + ' · starts now' : 'Starts now')}</small></button></div>`;
    R.appendChild(d); const go = d.querySelector('.go'); try { go.focus({ preventScroll: true }); } catch (e) {}
    if (o && !o.img) setTimeout(() => { try { const r2 = TOPS_TOWN.go(FR.v, 'book'), im = r2 && r2.opp && r2.opp.img, ph = d.querySelector('.op .ph'); if (im && ph) ph.innerHTML = `<img alt="" src="${im}">`; } catch (e) {} }, 900);
    d.querySelector('.x').onclick = () => { d.remove(); FR.card = false; };
    go.onclick = () => { if (go.disabled) return; go.disabled = true; LOG('s4fr_play', {}); const fr = FR; FR = null; (fr.T || []).forEach(clearTimeout);
      // the town's own play (the Circuit's match, back at this door after it); if the booking failed, the game's own next match
      let ok = false; if (o) { try { const p = TOPS_TOWN.go(fr.v, 'play'); ok = !!(p && p.ok); } catch (e) {} }
      if (!ok) { try { TOPS_TOWNVIEW.close('first'); } catch (e) {} try { fr.done && fr.done('in'); } catch (e) { console.warn('s4 first play', e); } } };
  }
  // That's me → newCareer(); showMsg(STORY.intro, … playNext): the street instead of the chat screen
  function hook() {
    if (typeof window.showMsg !== 'function' || typeof STORY === 'undefined') return false; if (window.showMsg.__s4fr) return true;
    const orig = window.showMsg;
    const f = function (story, done) { if (story && story === STORY.intro && !window.TOPS_RESETTING) { try { if (firstTown(done)) return; } catch (e) { console.warn('s4 first town', e); } } return orig.apply(this, arguments); };
    Object.keys(orig).forEach(k => { f[k] = orig[k]; }); f.__s4fr = 1; window.showMsg = f; return true;
  }
  // after tc/s4ftp.js's own wrapper (it re-wraps until it's in): ours goes outside it
  (function wait(n) { if (window.showMsg && window.showMsg.__s4ftp && hook()) return; if (n < 60) setTimeout(() => wait(n + 1), 250); else hook(); })(0);
  /* ---------- 5 the first throw: two prompts, only in the camera pane, never on the board ----------
     Shown while save.totThrows < 2, on your own aim (your turn, nothing in flight). Dart 1: '↑ Drag the board to aim' at the top of the
     pane, a ring on your player (the pull pad) and the coach line (it stands in for the pad's own 'Aim on the board · then hold here').
     Touching the board fades the chip; touching the pad fades the lot. Dart 2: aim higher for the big scores, until any touch.
     No throw code is touched: a light check (5 a second) runs only until your second dart has gone, then stops for good. */
  const FT = { el: null, n: -1, faded: {} };
  const PIC = { hand: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V6.5a1.5 1.5 0 013 0V12m0-1.5v-5a1.5 1.5 0 013 0V12m0-4.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L4.6 14a1.5 1.5 0 012.5-1.7L8 13.5"/></svg>',
    board: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#141518" stroke="#f4f1ea" stroke-width="1.5"/><circle cx="20" cy="20" r="15" fill="#e9e4d6"/><path d="M20 20 L17.2 5.3 A15 15 0 0 1 22.8 5.3 Z" fill="#141518"/><path d="M17.6 7.9 A12.2 12.2 0 0 1 22.4 7.9 L21.9 10.4 A9.6 9.6 0 0 0 18.1 10.4 Z" fill="#e1262d"/><circle cx="20" cy="20" r="2.6" fill="#2a9d55"/><circle cx="20" cy="20" r="1.1" fill="#e1262d"/><path d="M20 26v-7M17.5 21.5 20 19l2.5 2.5" stroke="#e1262d" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>' };
  function ftOn() { try { return typeof S !== 'undefined' && S && !S.done && !S.online && !S.practice && S.view === 0 && S.cur === 0 && !S.busy && document.body.classList.contains('lk-match'); } catch (e) { return false; } }
  function ftDraw(n) {
    const pa = $id('pullArea'), r = pa && pa.getBoundingClientRect(); if (!r || r.height < 120) { if (FT.el && FT.el.className) { FT.el.className = ''; document.body.classList.remove('s4ft-on'); FT.n = -1; } return; }
    if (!FT.el) { FT.el = document.createElement('div'); FT.el.id = 's4Ft'; FT.el.setAttribute('aria-live', 'polite'); document.body.appendChild(FT.el); }
    const e = FT.el; e.style.left = r.left + 'px'; e.style.top = r.top + 'px'; e.style.width = r.width + 'px'; e.style.height = r.height + 'px';
    if (FT.n === n) return; FT.n = n; FT.faded = {};
    e.innerHTML = n === 0
      ? `<span class="ch">↑ Drag the board to aim</span><i class="rg" aria-hidden="true"></i><div class="co"><span class="ic r">${PIC.hand}</span><span><b>Hold your player to pull back</b><small>Let go to throw · pull straight for straight</small></span></div>`
      : `<div class="co"><span class="ic b">${PIC.board}</span><span><b>Aim higher for the big scores</b><small>Drag up until the cross sits in the red band at 20</small></span></div>`;
    e.className = 'on n' + n; document.body.classList.add('s4ft-on');
  }
  function ftHide(done) { if (FT.el) { FT.el.className = ''; if (done) { FT.el.remove(); FT.el = null; } } document.body.classList.remove('s4ft-on'); if (done) FT.n = -1; }
  const ftIv = setInterval(() => { try {
    const n = (typeof save !== 'undefined' && save && save.totThrows) || 0; if (n >= 2 && FT.n !== -2) { if (FT.el || FT.n >= 0) ftHide(true); if (n >= 2) { FT.n = -2; clearInterval(ftIv); } return; }
    if (!ftOn()) { if (FT.el && FT.el.className) { FT.el.className = ''; document.body.classList.remove('s4ft-on'); FT.n = -1; } return; }
    ftDraw(n);
  } catch (e) {} }, 200);
  document.addEventListener('pointerdown', ev => { if (!FT.el || !FT.el.className) return; const onPad = !!(ev.target.closest && ev.target.closest('#pullArea'));
    if (FT.n === 0 && !onPad) { FT.el.classList.add('f-ch'); return; } FT.el.classList.add('f-all'); document.body.classList.remove('s4ft-on'); }, true);
  const ftCss = document.createElement('style');
  ftCss.textContent = `#s4Ft{position:fixed;z-index:30;pointer-events:none;display:none;font-family:Inter,system-ui,sans-serif}#s4Ft.on{display:block}
  #s4Ft .ch{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(10,11,14,.82);border:1px solid rgba(255,255,255,.16);color:#fff;font:700 13.5px/1 Inter,system-ui,sans-serif;white-space:nowrap;transition:opacity .3s}
  #s4Ft .rg{position:absolute;left:50%;top:46%;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;border:3px solid rgba(255,255,255,.92);box-shadow:0 0 0 6px rgba(255,255,255,.14);animation:s4ftP 1.8s ease-in-out infinite;transition:opacity .3s}
  @keyframes s4ftP{50%{transform:scale(1.08);box-shadow:0 0 0 12px rgba(255,255,255,.06)}}
  #s4Ft .co{position:absolute;left:12px;right:12px;bottom:16px;display:flex;align-items:center;gap:12px;max-width:380px;margin:0 auto;padding:11px 14px;border-radius:14px;background:rgba(14,15,19,.9);border:1px solid rgba(255,255,255,.12);color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.45);transition:opacity .3s}
  #s4Ft .co b{display:block;font:800 15px/1.2 Inter,system-ui,sans-serif}#s4Ft .co small{display:block;margin-top:3px;font:600 12.5px/1.3 Inter,system-ui,sans-serif;color:#c9c6bf}
  #s4Ft .ic{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%}#s4Ft .ic.r{background:#e1262d}#s4Ft .ic svg{width:22px;height:22px}#s4Ft .ic.b svg{width:40px;height:40px}
  #s4Ft.f-ch .ch{opacity:0}#s4Ft.f-all .ch,#s4Ft.f-all .rg,#s4Ft.f-all .co{opacity:0}
  body.s4ft-on #paLabel{visibility:hidden}
  @media (prefers-reduced-motion:reduce){#s4Ft .rg{animation:none}}`;
  document.head.appendChild(ftCss);

  window.TOPS_S4FIRST = { isNew, firstTown, card: () => card(), state: () => FR ? { b2: !!FR.b2, card: !!FR.card } : null };
})();
