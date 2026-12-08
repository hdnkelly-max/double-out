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
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();   /* Career's launch build decides (TOPS_LAUNCH.s4) */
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

  /* ---------- 0 one welcome (8 Dec, ChatGPT: the sign-in splash and the welcome say the same thing) ----------
     A new player is already looking at the sign-in splash (START AT THE LOCAL. AIM FOR THE PALACE.) and then the title's New career; the
     welcome overlay on top repeated both. Mark it seen before it opens (rb/s3.js checks tops_s3_welcome when it is about to show it).
     Returning players keep Season 4's welcome. Nothing else changes: the title's New career goes on to the creator as before. */
  try { if (isNew() && !localStorage.getItem('tops_s3_welcome')) { localStorage.setItem('tops_s3_welcome', '1'); LOG('s4fr_nowel', {}); } } catch (e) {}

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
    const TV = window.TOPS_TOWNVIEW; if (!TV || !TV.on || !window.TOPS_TOWN) return false;   /* the street only with its flag (the house hub is the landing) */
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
    const f = function (story, done) { if (story && story === STORY.intro && !window.TOPS_RESETTING) { try { if (firstTown(done)) return; } catch (e) { console.warn('s4 first town', e); }
        /* the house hub (the S4 landing): That's me goes home, Jonno's message is on the phone and PLAY TONIGHT is the next tap */
        try { if (window.TOPS_S4HOUSE && TOPS_S4HOUSE.on) { LOG('s4fr_house', {}); showHub(); return; } } catch (e) { console.warn('s4 first house', e); } }
      return orig.apply(this, arguments); };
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
  #s4Ft .co{position:absolute;left:12px;right:12px;bottom:10px;display:flex;align-items:center;gap:10px;max-width:380px;margin:0 auto;padding:8px 12px;border-radius:14px;background:rgba(14,15,19,.82);border:1px solid rgba(255,255,255,.12);color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.45);transition:opacity .3s}
  #s4Ft .co b{display:block;font:800 14.5px/1.15 Inter,system-ui,sans-serif}#s4Ft .co small{display:block;margin-top:2px;font:600 12px/1.25 Inter,system-ui,sans-serif;color:#d4d1ca}
  #s4Ft .ic{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%}#s4Ft .ic.r{background:#e1262d}#s4Ft .ic svg{width:20px;height:20px}#s4Ft .ic.b svg{width:34px;height:34px}
  #s4Ft.f-ch .ch{opacity:0}#s4Ft.f-all .ch,#s4Ft.f-all .rg,#s4Ft.f-all .co{opacity:0}
  body.s4ft-on #paLabel{visibility:hidden}
  @media (prefers-reduced-motion:reduce){#s4Ft .rg{animation:none}}`;
  document.head.appendChild(ftCss);

  /* ---------- 6 one reward screen after a result (replaces the forced level-up stat picks and the card queue) ----------
     After the Match result's Continue (the game's afterResult, once its own chat messages are done): one screen with how the night went,
     the level ring (XP this match, levels gained), skill points banked (spent in Locker whenever you like: the forced pick never comes
     back), the unlock, card picks (they open after your third match, win or lose), the prize and the next opponent, and one red button:
     the next round (the game's own Play next: the walk-on), or next league night after a loss. 'Back to town' is the game's own way on.
     Banked points, picks and the card intro live in the save that already syncs; nothing is lost by waiting. */
  const MATCHES = () => { try { const c = career(); return ((c && c.wins) || 0) + ((c && c.losses) || 0); } catch (e) { return 0; } };
  window.TOPS_S4_CARDGATE = () => !(new URLSearchParams(location.search).get('s4rw') === '1') || MATCHES() >= 3;   /* WIP: the gate only with ?s4rw=1 */
  const RW = { at: null };   // the level and XP when the match began
  const xpTot = (lv, xp) => { let t = xp || 0; try { for (let i = 1; i < lv; i++) t += C3.lvNeed(i); } catch (e) {} return t; };
  if (typeof window.beginMatch === 'function') { const _bm = window.beginMatch; window.beginMatch = function () { try { const v = window.C3 && C3.V3 && C3.V3(); RW.at = v ? { lv: v.lv, xp: v.xp } : null; } catch (e) {} return _bm.apply(this, arguments); }; }
  const roundName = r => { try { return window.TOPS_S3_ROUND ? TOPS_S3_ROUND(r) : r; } catch (e) { return r; } };
  function rewardData(L) {
    const c = career(), v = window.C3 && C3.V3 ? C3.V3() : null, E = window.TOPS_CIRCUIT, S3 = window.TOPS_S3, r3 = L.s3res || {};
    const at = RW.at || (v ? { lv: v.lv, xp: v.xp } : { lv: 1, xp: 0 }), lv1 = v ? v.lv : at.lv, gained = Math.max(0, xpTot(lv1, v && v.xp) - xpTot(at.lv, at.xp));
    let need = 1; try { need = C3.lvNeed(lv1); } catch (e) {}
    const k = c && c.circuit, ev = (L.s3 && E && E.eventOf(L.s3.id)) || null, me = L.p[0] || {}, op = L.p[1] || {};
    let unl = null; for (let x = at.lv + 1; x <= lv1; x++) { try { const rr = C3.rewardAt(x); if (rr && rr.k !== 'cash') { unl = rr; break; } } catch (e) {} }
    let picks = 0; try { picks = TC_API.openPicks().length; } catch (e) {}
    let bank = 0; try { bank = (save.st2 && save.st2.bank) || 0; } catch (e) {}
    let nxt = null; try { const vw = S3.view(); if (r3.next && vw && vw.live && vw.live.opp) { const o = vw.live.opp, no = E.nextOpp(k); nxt = { n: o.name, a: Math.round(o.avg), round: roundName(no ? no.round : vw.live.roundName), legs: (no && no.legs) || o.legs, raw: o.raw }; } } catch (e) {}
    let nextNight = null; try { if (!r3.next) { const vw = S3.view(); const e2 = vw && !vw.live && (vw.calendar || []).find(x => x.canAfford && !x.invite); nextNight = e2 ? { n: e2.n, where: e2.where, wk: 'this week' } : { n: 'Next league night', where: (ev && ev.where) || '', wk: 'next week' }; } } catch (e) {}
    let prize = 0; try { prize = ev ? E.prizeFor(ev, 'W') || 0 : 0; } catch (e) {}
    const first = MATCHES() <= 1;
    return { won: !!L.won, first, ev, round: roundName(L.s3 && L.s3.round != null ? L.s3.round : r3.round) || (ev ? '' : ''), r3, me, op, at, lv1, gained, need, xp: v ? v.xp : 0, ups: lv1 - at.lv, bank, unl, picks, matches: MATCHES(), nxt, nextNight, prize, legs: [me.legs || 0, op.legs || 0] };
  }
  function ringSvg(f) { const R = 40, C = 2 * Math.PI * R; return `<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="${R}" fill="#0e0f12" stroke="#2b2d34" stroke-width="7"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="#e1262d" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * Math.max(.04, Math.min(1, f))).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 48 48)"/></svg>`; }
  function rewardScreen(L, onNext, onBack) {
    const d0 = rewardData(L), d = d0, won = d.won, evName = d.ev ? String(d.ev.n || '').split(' · ')[0] : 'League night';
    const round = (() => { try { const lv = career().circuit; const rr = (L.s3 && L.s3.roundName) || (d.r3 && d.r3.roundName); return rr || ''; } catch (e) { return ''; } })();
    const lead = d.first ? 'Night one' : (round || 'Tonight');
    const head = won ? (d.r3 && d.r3.done ? `${esc(lead)}: <em>Champion</em>` : `${esc(lead)}: <em>Through</em>`) : `${esc(lead)}: <em class="out">Out, ${d.legs[0]}–${d.legs[1]}</em>`;
    const opF = String(d.op.disp || d.op.name || 'him').split(' ')[0];
    const sub = !won && d.legs[0] > 0 ? `You took a leg off ${esc(opF)}${d.first ? ' on your first night' : ''}. The league runs every week.` : !won ? 'Every darts player has a night like that. The league runs every week.' : '';
    const pts = d.ups, ptsTxt = pts ? `${pts} skill point${pts > 1 ? 's' : ''} banked. Spend ${pts > 1 ? 'them' : 'it'} in Locker whenever you like.` : d.bank ? `${d.bank} skill point${d.bank > 1 ? 's' : ''} waiting in Locker.` : `${Math.max(0, d.need - d.xp)} XP to level ${d.lv1 + 1}.`;
    const rows = [];
    if (pts || d.bank) rows.push(`<div class="r"><span class="ic n">+${pts || d.bank}</span><span class="t"><b>Skill point${(pts || d.bank) > 1 ? 's' : ''}</b><small>Scoring, finishing, control, rhythm, composure</small></span><button type="button" class="lk" data-rw="spend">Spend ›</button></div>`);
    if (d.unl) { let ic = ''; try { ic = C3.rIco(d.unl); } catch (e) {} rows.push(`<div class="r"><span class="ic u">${ic || '★'}</span><span class="t"><b>${esc(d.unl.n)}</b><small>Unlocked · fit ${d.unl.k === 'shirt' ? 'it in the creator' : 'them in Shop'}</small></span><button type="button" class="lk" data-rw="fit">Fit ›</button></div>`); }
    const left = Math.max(0, 3 - d.matches);
    if (d.picks && left) rows.push(`<div class="r"><span class="ic n g">${d.picks}</span><span class="t"><b>Card pick${d.picks > 1 ? 's' : ''}</b><small>Open after your third match, win or lose</small></span><span class="lk q">Later</span></div>`);
    else if (left) rows.push(`<div class="r"><span class="ic n g">${left}</span><span class="t"><b>Match${left > 1 ? 'es' : ''} to cards</b><small>Card picks open after your third match, win or lose</small></span><span class="lk q">Soon</span></div>`);
    else if (d.picks) rows.push(`<div class="r"><span class="ic n g">${d.picks}</span><span class="t"><b>Card pick${d.picks > 1 ? 's' : ''}</b><small>Each pick shows three cards; keep one</small></span><button type="button" class="lk" data-rw="cards">Open ›</button></div>`);
    const cells = won ? `<div class="cl"><div><small>Prize money</small><b>${d.r3 && d.r3.done ? '$' + Math.round(d.prize).toLocaleString('en-NZ') + ' paid' : 'Paid at the end'}</b></div><div><small>Winner takes</small><b class="gd">$${Math.round(d.prize).toLocaleString('en-NZ')}</b></div></div>` : '';
    let nxRow = '', go = '', gos = '', back = 'Back to town';
    if (won && d.nxt) { let img = ''; try { const ol = typeof oppLookFor === 'function' ? oppLookFor({ oppName: d.nxt.n, oppKey: d.nxt.n, oppAvg: d.nxt.raw || d.nxt.a }) : null; img = ol ? V.portrait(ol, d.nxt.n, career().tier | 0) || '' : ''; } catch (e) {}
      const ft = Math.ceil((d.nxt.legs || 3) / 2), nf = String(d.nxt.n).split(' ')[0];
      nxRow = `<div class="nx"><span class="ph">${img ? `<img alt="" src="${img}">` : esc(nf[0] || '?')}</span><span class="t"><small>${esc(d.nxt.round)} · next · first to ${ft} legs</small><b>${esc(d.nxt.n)}</b><small>Averages about ${d.nxt.a}</small></span><span class="q">Up next</span></div>`;
      go = `Next: ${esc(d.nxt.round)} v ${esc(nf)}`; gos = `${esc((d.ev && d.ev.where) || evName)} · first to ${ft} legs · starts now`; }
    else if (!won && d.nextNight) { go = d.nextNight.wk === 'next week' ? 'Next league night' : 'Play on'; gos = `${esc(d.nextNight.where || d.nextNight.n)} · ${d.nextNight.wk}`; back = 'Practise the throw first'; }
    const el = document.createElement('div'); el.id = 's4Rw'; el.className = 's4rw' + (won ? ' w' : ' l'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 's4RwH');
    const frac = d.need ? d.xp / d.need : 0;
    el.innerHTML = `<div class="art" style="background-image:url(${asset(won ? 's3/plates/pub_walk.webp' : 'assets/rb/result_loss.jpg')})"></div><div class="bd">
      <span class="k">${esc(evName)}${round ? ' · ' + esc(round) : ''}</span><h2 id="s4RwH">${head}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}
      <div class="lv"><span class="ring">${ringSvg(frac)}<b>${d.lv1}</b></span><span class="t"><small>${d.ups ? `Level up · ${d.at.lv} → ${d.lv1}` : `Level ${d.lv1}`}</small><b>${d.gained ? '+' + d.gained.toLocaleString('en-NZ') + ' XP' : 'XP for the night'}</b><small>${ptsTxt}</small></span></div>
      ${rows.length ? `<div class="rows">${rows.join('')}</div>` : ''}${cells}${nxRow}
      <div class="ft">${go ? `<button type="button" class="go" data-rw="next"><b>${go}</b><small>${gos}</small></button>` : `<button type="button" class="go" data-rw="back"><b>Continue</b><small>Back to the Circuit</small></button>`}${go ? `<button type="button" class="bk" data-rw="${won ? 'back' : 'practise'}">${back}</button>` : ''}</div></div>`;
    document.body.appendChild(el); try { el.querySelector('.go').focus({ preventScroll: true }); } catch (e) {}
    LOG('s4rw_show', { won, ups: d.ups, picks: d.picks, m: d.matches });
    let gone = false; const close = () => { if (gone) return false; gone = true; el.remove(); return true; };
    el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-rw]'); if (!b) return; const a = b.dataset.rw; LOG('s4rw_' + a, {});
      if (a === 'next') { if (close()) onNext(); }
      else if (a === 'back') { if (close()) onBack(); }
      else if (a === 'practise') { if (close()) { onBack(); setTimeout(() => { try { if (window.TOPS_RB) TOPS_RB.open('practice'); } catch (e) {} }, 300); } }
      else if (a === 'spend') { if (close()) { onBack(); setTimeout(() => { try { if (window.TOPS_RB) TOPS_RB.open('locker'); else showHub('player'); } catch (e) {} }, 300); } }
      else if (a === 'fit') { if (close()) { onBack(); setTimeout(() => { try { if (window.TOPS_RB) TOPS_RB.open('shop'); else showShop(); } catch (e) {} }, 300); } }
      else if (a === 'cards') { if (close()) { onBack(); } } });
    return el;
  }
  const RW_ON = (() => { try { return new URLSearchParams(location.search).get('s4rw') === '1'; } catch (e) { return false; } })();   /* WIP (Producer 30 Nov 10:06: first run replaced by the house hub): off unless ?s4rw=1 */
  if (RW_ON && typeof window.afterResult === 'function') {
    const _ar = window.afterResult;
    window.afterResult = afterResult = function (L) {
      try {
        if (L && !L.s4rw && L.s3 && !L.online && !L.practice && typeof ui !== 'undefined' && ui.mode === 'career' && career() && !career().run && !L.objMsg && !L.rivalMsg && !L.flavour && !L.tableMsg) {
          L.s4rw = 1; L.st2Shown = true; L.draftN = 0;   // no forced level-up pick: the points bank (v0.9's own syncPts banks them on the hub's boot)
          const self = this, rest = () => _ar.call(self, L);
          const plain = !L.after || L.after === 'koNext' || L.after === 'money';
          rewardScreen(L, () => { if (plain) { try { playNext(); } catch (e) { console.warn('s4 reward next', e); rest(); } } else rest(); }, rest);
          return;
        }
      } catch (e) { console.warn('s4 reward', e); }
      return _ar.apply(this, arguments);
    };
  }
  // the card intro, after three matches: Experience's copy over the game's own sheet (its Open and Later are the game's)
  new MutationObserver(() => { const s = document.querySelector('.tc-sheet.tc-welcome:not([data-s4fr])'); if (!s) return; s.dataset.s4fr = '1'; s.classList.add('s4fr-cards');
    const h = s.querySelector('.tc-h'), kk = s.querySelector('.tcpk__kicker'), big = s.querySelector('.tc-wel-big'), how = s.querySelector('.tc-wel-how'), go = s.querySelector('#tcWelGo'), lt = s.querySelector('#tcWelLater'), n = (big && big.querySelector('b') || {}).textContent || '';
    if (kk) kk.textContent = 'After three matches · win or lose'; if (h) h.innerHTML = 'Cards<br><em>are here.</em>';
    if (big) big.outerHTML = `<p class="s4fr-cp">You’ve earned ${esc(n)} pick${n === '1' ? '' : 's'}. Each pick shows three cards; keep one. Cards unlock looks and celebrations, never better darts.</p>`;
    if (how) how.remove(); s.querySelectorAll('.tc-wel > p:not(.s4fr-cp)').forEach(p => p.remove());
    if (go) go.innerHTML = `<b>Open ${esc(n)} pick${n === '1' ? '' : 's'}</b><small>Takes about 20 seconds</small>`; if (lt) lt.textContent = 'Later · they’ll wait in Locker'; }).observe(document.body, { childList: true });

  /* ---------- 8 fast start (behind ?fast=1, stored as tops_fast; ?fast=0 clears it) ----------
     A new player is not walled behind the sign-in splash before the first dart: the title is the welcome, the save is a guest save (the same one
     the splash's own Play as guest makes), and a small "Played before? Sign in" link on the title opens the splash for returning players.
     Signed-in players and everyone with the flag off are untouched. tests/onboard-fast.js. */
  try {
    const q = new URLSearchParams(location.search).get('fast'); if (q === '1' || q === '0') localStorage.setItem('tops_fast', q);
    const FAST = localStorage.getItem('tops_fast') === '1';
    if (FAST && typeof showLogin === 'function' && typeof showTitle === 'function') {
      const _login = showLogin, _title = showTitle;
      showLogin = function () { if (save.authSeen || isNew()) { save.authSeen = true; try { persist(); } catch (e) {} LOG('s4fast_guest', {}); return showTitle(); } return _login.apply(this, arguments); };
      /* guest rules (ChatGPT 8 Dec): online play and the shared leaderboard stay behind sign-in; a guest career is stored on this device */
      try { const _post = lbPost; lbPost = function () { if (!(window.NET && NET.user)) return Promise.resolve(); return _post.apply(this, arguments); }; } catch (e) {}
      const needSign = () => { try { const st = document.getElementById('onStatus'); if (st) st.textContent = 'Sign in to play online. Guest progress stays on this device.'; } catch (e) {} try { const t = document.getElementById('title'); if (t) t.hidden = true; _login(); const s = document.getElementById('loginStatus'); if (s) s.textContent = 'Sign in to play online. Your guest career stays on this device.'; } catch (e) {} };
      try { const _host = onlineHost, _join = onlineJoin; onlineHost = function () { if (!(window.NET && NET.user)) return needSign(); return _host.apply(this, arguments); }; onlineJoin = function () { if (!(window.NET && NET.user)) return needSign(); return _join.apply(this, arguments); }; } catch (e) {}
      /* ---- signing in never replaces a career silently (ChatGPT 8 Dec, P1/P2) ----
         1. a guest backup is written and read back BEFORE anything is replaced; one that already exists is never overwritten (later ones get a timestamped key);
         2. when the account already has a career, a confirmation decides: Load account career / Keep playing as guest (guest keeps playing, signed out here, no push);
         3. a failed account fetch is not an empty account: the guest career stays, nothing is pushed, the player is told;
         4. the backup has a Restore route on the title (guests only). */
      const BK = 'tops_guest_backup', hasBk = () => { try { return !!localStorage.getItem(BK); } catch (e) { return false; } };
      const backup = why => { try { const raw = JSON.stringify(save), key = hasBk() ? BK + '_' + Date.now() : BK; localStorage.setItem(key, raw); if (localStorage.getItem(key) !== raw) return false; localStorage.setItem('tops_guest_backup_meta', JSON.stringify({ key, at: Date.now(), why, matches: save.matches || 0 })); LOG('s4fast_backup', { why, key, m: save.matches || 0 }); return true; } catch (e) { return false; } };
      let hold = 0;
      try { const _push = cloudPush; cloudPush = function () { if (hold) return; return _push.apply(this, arguments); }; } catch (e) {}
      const modal = (html, btns) => new Promise(res => { const d = document.createElement('div'); d.id = 's4fastConfirm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(5,7,9,.78)'; d.innerHTML = '<div style="max-width:340px;width:100%;background:#15181d;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:20px;color:#f4efe6;font:500 15px/1.4 Inter,system-ui,sans-serif"><p style="margin:0 0 16px">' + html + '</p>' + btns.map((b, k) => '<button type="button" data-k="' + k + '" style="display:block;width:100%;min-height:48px;margin:8px 0 0;border-radius:12px;border:' + (b.pri ? '0' : '1px solid rgba(255,255,255,.2)') + ';background:' + (b.pri ? '#e0222b' : 'transparent') + ';color:#fff;font:700 15px Inter,system-ui,sans-serif">' + b.t + '</button>').join('') + '</div>'; d.onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { d.remove(); res(+b.dataset.k); } }; document.body.appendChild(d); const f = d.querySelector('button'); f && f.focus(); });
      const notice = t => { try { window.TOPS_RB && TOPS_RB.toast ? TOPS_RB.toast(t) : (window.toast && toast(t)); } catch (e) {} window.__s4fastNote = t; };
      const guestAgain = () => { try { NET.user = null; save.cloudUser = null; persist(); NET.sb && NET.sb.auth && NET.sb.auth.signOut && NET.sb.auth.signOut().catch(() => {}); } catch (e) {} };
      try {
        let how = null;
        const _adopt = netAdopt; netAdopt = function (cloud) {
          how = 'adopt'; const self = this, args = arguments;
          let played = false; try { played = !isNew(); } catch (e) {}
          if (!(cloud && cloud.career && played)) return _adopt.apply(self, args);
          if (!backup('signin')) { hold++; LOG('s4fast_nobackup', {}); guestAgain(); hold--; notice('Could not back up your guest career, so nothing was changed. You are still playing as a guest.'); return; }
          if (cloud.season !== SEASON) return _adopt.apply(self, args);   /* the game's own rollover path handles an older season; the guest save is already backed up */
          hold++;
          modal('Your account already has a career. Signing in will load that career instead of your guest progress.', [{ t: 'Load account career', pri: 1 }, { t: 'Keep playing as guest' }]).then(k => {
            if (k === 0) { try { _adopt.call(self, cloud); } catch (e) { guestAgain(); notice('Could not load your account career. You are still playing as a guest.'); } hold--; LOG('s4fast_load', {}); try { showTitle(); } catch (e) {} }
            else { guestAgain(); hold--; LOG('s4fast_keep', {}); try { showTitle(); } catch (e) {} }
          });
        };
        const _cp = cloudPush; cloudPush = function (now) { if (now === true && how === null) how = 'empty'; return _cp.apply(this, arguments); };
        const _si = netSignedIn; netSignedIn = async function (user) {
          how = null; const wasGuest = (() => { try { return !isNew(); } catch (e) { return false; } })();
          if (wasGuest && save.cloudUser && save.cloudUser.id && save.cloudUser.id !== user.id) backup('other-account');
          const r = await _si.apply(this, arguments);
          /* the fetch neither found a career nor an empty account: it failed (or the player moved on): the guest career stays and is never pushed over the account */
          if (how === null && NET.user) { hold++; guestAgain(); hold--; notice('Could not reach your account. You are still playing as a guest.'); LOG('s4fast_failed', {}); try { showTitle(); } catch (e) {} }
          return r;
        };
        window.TOPS_S4FAST = { backup, hasBackup: hasBk, restore: async () => { const meta = (() => { try { return JSON.parse(localStorage.getItem('tops_guest_backup_meta') || 'null'); } catch (e) { return null; } })(); const key = meta && localStorage.getItem(meta.key) ? meta.key : BK; const raw = localStorage.getItem(key); if (!raw || (window.NET && NET.user)) return false; const k = await modal('Restore your guest career from this device? It will replace the career currently on this device.', [{ t: 'Restore guest career', pri: 1 }, { t: 'Cancel' }]); if (k !== 0) return false; try { const b = JSON.parse(raw); save = Object.assign({}, b, { authSeen: true, cloudUser: null }); persist(); LOG('s4fast_restore', {}); showTitle(); return true; } catch (e) { return false; } } };
      } catch (e) {}
      showTitle = function () { const r = _title.apply(this, arguments); try { const t = document.getElementById('title'); if (t && !(window.NET && NET.user)) { t.querySelectorAll('[data-fast-signin],[data-fast-note],[data-fast-restore]').forEach(e => e.remove()); const cr = document.getElementById('btnCredits'), host = cr && cr.parentNode ? cr.parentNode : t; const b = document.createElement('button'); b.type = 'button'; b.className = 'tl-link'; b.dataset.fastSignin = '1'; b.textContent = isNew() ? 'Played before? Sign in' : 'Sign in to save your career'; b.onclick = () => { window.__s4fastSignIn = 1; t.hidden = true; _login(); }; host.insertBefore(b, cr || null); const n = document.createElement('small'); n.dataset.fastNote = '1'; n.textContent = (window.__s4fastNote && typeof window.__s4fastNote === 'string' ? window.__s4fastNote + ' ' : '') + 'Playing as a guest: your progress is stored on this device. Clearing browser data may delete your guest progress.'; n.style.cssText = 'display:block;text-align:center;color:#b4b7bf;font:500 12px/1.3 Inter,system-ui,sans-serif;margin:2px 12px 4px'; host.insertBefore(n, cr || null); if (window.TOPS_S4FAST && TOPS_S4FAST.hasBackup()) { const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'tl-link'; rb.dataset.fastRestore = '1'; rb.textContent = 'Restore guest career backup'; rb.onclick = () => TOPS_S4FAST.restore(); host.insertBefore(rb, cr || null); } } } catch (e) {} return r; };
      /* this module can load after the boot already drew the splash: if it is up for a guest, move on to the title */
      const lg = () => { try { const l = document.getElementById('login'); if (l && !l.hidden && !(window.NET && NET.user) && (save.authSeen || isNew()) && !window.__s4fastSignIn) { save.authSeen = true; try { persist(); } catch (e) {} l.hidden = true; showTitle(); } } catch (e) {} };
      lg(); setTimeout(lg, 1500); setTimeout(lg, 4000);
    }
  } catch (e) {}

  window.TOPS_S4FIRST = { isNew, firstTown, card: () => card(), state: () => FR ? { b2: !!FR.b2, card: !!FR.card } : null };
})();
