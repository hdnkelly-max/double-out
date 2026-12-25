/* FIRSTDART (Builder, 13 Dec, backlog item 2): a new player throws a dart within 30 seconds of opening the game.
   DEFAULT ON. Kill switch: ?firstdart=0 (sticks for the tab, like ?fastintro=0) restores the creator screen before match one.

   What the audit found (guest, cold open, nothing pre-seeded; tests/firstdart.js counts it): after ?gboot (no login splash) and ?fastintro, four taps
   and a 3 s cut stood between the title and the first pull: New career, That's me (the creator: pick one of six models, type a name; it also waits while a
   newly picked model loads), Play tonight, 'Tap to start' on match one's versus card, then the crowd cut over the pad, whose first press is swallowed.
   The creator is all editable later (Menu > Look) and its defaults are what That's me saves untouched (name You, the Hayden model, the free starter
   darts). The card's tap and the cut are only there to be dismissed.

   What this does, for a brand-new player only (no career, no match, no dart thrown, no saved slot):
   1 New career goes straight on, doing exactly what the creator's That's me does with its defaults: name kept or 'You', newCareer(), then the
     game's own STORY.intro hand-off (the house hub with PLAY TONIGHT, as before). No second code path for the career: same functions, same order.
   2 Match one's versus card ('Tap to start', tc/s4intro.js) closes itself after 2 s for that one match, instead of waiting for a tap while it
     holds the pull pad shut. A tap still closes it sooner.
   3 Match one's opening 3 s crowd cut (tc/bigstage.js, over the pull pad: the first press only skips it) is closed as it is built: only while no dart
     has gone, so walk-on, win and replay cuts are never touched.
   4 The creator is deferred, not lost: after match one, the hub shows a small 'Name your player' chip once. It opens the creator's own edit mode
     (Save returns to the hub). x or the chip's own tap retires it for good.
   A signed-in player whose cloud save may still be arriving (late or failed read, save layer not ready, a stored session not yet resolved) is not 'new':
   they keep the creator path as before.
   Nothing here touches throwing, release, flight, scoring, auth, boot or the save code. It reads save, career(), newCareer(), persist(), showMsg
   and showCreator, and writes only what That's me writes (save.name, the new career) plus one localStorage key (tops_fd_nudge). */
(function () {
  'use strict';
  let ON = true; try { ON = typeof topsFlag === 'function' ? topsFlag('firstdart') : !/[?&]firstdart=0(&|#|$)/.test(location.search); } catch (e) {}
  window.TOPS_FIRSTDART = ON; if (!ON) return;
  const $id = id => document.getElementById(id);
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const NW = 'tops_fd_nudge_for';   // the save owner the chip was made for
  const NK = 'tops_fd_nudge';   // '1' = the creator was skipped and the chip is still due; '0' = retired
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // a brand-new player: no career, no match, no dart, no saved slot. Anything else keeps the creator exactly as it was.
  function fresh() {
    try {
      if (!window.TOPS_S4FLAG || window.TOPS_RESETTING || window.__noGL) return false;
      if (typeof save === 'undefined' || !save || typeof career !== 'function' || typeof newCareer !== 'function' || typeof showMsg !== 'function' || typeof STORY === 'undefined') return false;
      if (career()) return false;
      // POSITIVELY a new guest, or fail closed. A returning player on a new or cleared device is never 'brand-new' while their save may still be on its way,
      // so each of these must hold, and any missing piece (no NET, no save layer, an unknown owner) means the creator path as before:
      //  - NET exists and has no late (pullLate) or failed (pullFailed) cloud read;
      //  - the Season 4 save layer is installed and not in its archive / broken stand-in, and reports who owns the active slot;
      //  - the owner is the guest slot with no account uid and no signed-in user, no stored sign-in session the page has not resolved yet, and no OAuth
      //    return in the URL. A signed-in player never skips, whatever the save layer says.
      const N = window.NET; if (!N || typeof N !== 'object') return false;
      if (N.pullLate || N.pullFailed) return false;
      const SV = window.TOPS_S4SAVE; if (!SV || typeof SV.state !== 'function') return false;
      const ss = SV.state(); if (!ss || ss.archive || ss.broken || ss.stopped) return false;
      // only a true guest skips the creator: any signed-in user (ready or not, uid matching or not) keeps the creator path, always
      if (N.user) return false;
      if (ss.uid || ss.who !== 'guest') return false;   // a stale account uid, or a slot that is not the guest's
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && /^sb-.*-auth-token$/.test(k)) return false; } } catch (e) { return false; }
      // an OAuth return in the URL (token, code, error): a sign-in is arriving. Same test as game4.js netBoot / gbootOK.
      if (/access_token=|refresh_token=|code=/.test(location.hash + location.search) || /[#?&](error|error_description)=/.test(location.hash + location.search)) return false;
      if ((save.matches | 0) > 0 || (save.darts | 0) > 0 || (save.totThrows | 0) > 0) return false;
      const sl = save.slots; if (sl && (sl.run || sl.career)) return false;
      return true;
    } catch (e) { return false; }
  }

  let going = false, inSkip = false;
  // true = handled (do not open the creator); false = nothing was created, the caller opens the creator as before.
  function skipCreator() {
    if (going) return true; going = true;
    let made = false;
    try {
      try { audioInit(); } catch (e) {}
      // what the creator's That's me does for an untouched creator (game4.js showCreator): name || 'You', persist, newCareer, the intro hand-off
      save.name = String(save.name || '').trim() || 'You'; persist();
      inSkip = true; try { newCareer(); } finally { inSkip = false; } made = true;
      lsSet(NK, '1'); lsSet(NW, ownerNow()); watch();
      showMsg(STORY.intro, act => { playNext(); });
      LOG('fd_skip', {});
      setTimeout(() => { going = false; }, 1500); return true;
    } catch (e) {
      console.warn('firstdart skip', e);
      let have = false; try { have = made || !!career(); } catch (e2) {}
      if (have) {
        // newCareer() or the hand-off threw after the career exists: the career is real and saved, so it is left exactly as it is. Opening the creator over it
        // would let That's me run newCareer() a second time and wipe it. The chip stays due (the player can still name themself) and the failure is logged.
        LOG('fd_skip_partial', { msg: String(e && e.message || e).slice(0, 120) }); setTimeout(() => { going = false; }, 1500); return true;
      }
      going = false; return false;   // nothing was created: the creator opens as before
    }
  }
  const ownerNow = () => { try { const s = window.TOPS_S4SAVE && TOPS_S4SAVE.state(); return String(s && s.who || ''); } catch (e) { return ''; } };
  // a different career starting (the game's own newCareer, from anywhere but our skip) retires the chip: it belongs to the career it was made for
  try { if (typeof window.newCareer === 'function' && !window.newCareer.__fd) { const nc = window.newCareer; const w = function () { if (!inSkip && lsGet(NK) === '1') { lsSet(NK, '0'); LOG('fd_nudge_newcareer', {}); } return nc.apply(this, arguments); }; w.__fd = 1; window.newCareer = w; } } catch (e) {}
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('#btnNewCareer'); if (!b || b.disabled) return;
    if (going) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (!fresh()) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (!skipCreator()) { try { showCreator(false); } catch (e) {} }
  }, true);

  // ---------- 3 match one: the intro card closes itself ----------
  // tc/s4intro.js's versus card says 'Tap to start' and waits for that tap (its own safety close is 30 s), holding the pull pad shut for the whole time
  // (S.noPullUntil +60 s). ?fastintro was meant to give match one a card of about 1.25 s; the old card did, this one does not, so the new player's first
  // dart waited on a tap they had to find. For match one only (the game's own S.fastIntro: a new player, tier 0, no dart yet) the card now closes
  // 2 s after it appears (it turns tappable at 1.2 s, so there is time to see who you play); a tap still closes it earlier, exactly as before. Closing is the
  // card's own close(): same fade, same 450 ms no-pull guard, same 's4intro:done'. Never while a pull is held.
  // match one = the game's own FASTINTRO match. tc/s4introlen.js gives routine matches the same short start (S.fastIntro too) and says so (TOPS_INTROLEN.shortened()): those are not match one.
  const matchOne = () => { try { return !!(typeof S !== 'undefined' && S && S.fastIntro && !(window.TOPS_INTROLEN && TOPS_INTROLEN.shortened && TOPS_INTROLEN.shortened())); } catch (e) { return false; } };
  // the auto-close only ever acts on a live match one: its card still on the page, the match not abandoned (S cleared by Quit) or finished
  const introLive = el => { try { return !!(el && el.isConnected && matchOne() && !S.done); } catch (e) { return false; } };
  function watchIntro() {
    const arm = (el, n) => { if (!el || el.dataset.fdArmed) return; const fi = matchOne();
      if (!fi) { if (!n && el.dataset.fdChain) return; el.dataset.fdChain = '1'; if ((n | 0) < 40 && el.isConnected) setTimeout(() => arm(el, (n | 0) + 1), 250); return; }   // one retry chain per card   // the card can be built a beat before the match object says it is match one (a slow box): look again for up to 10 s instead of giving up
      el.dataset.fdArmed = '1';
      const t0 = performance.now(); let tries = 0; const tryClose = () => { try {
        if (!el.isConnected || !window.TOPS_S4INTRO || !TOPS_S4INTRO.active() || ++tries > 100) return;   // already closed (a tap), replaced, the page moved on, or given up
        if (!introLive(el)) return;   // the match was abandoned (quit: S cleared) or is over
        if (typeof S !== 'undefined' && S && S.pulling) { setTimeout(tryClose, 300); return; }
        TOPS_S4INTRO.close('firstdart'); LOG('fd_intro_auto', { ms: Math.round(performance.now() - t0) }); } catch (e) { console.warn('firstdart intro', e); } };
      setTimeout(tryClose, 2000); };
    new MutationObserver(() => arm(document.getElementById('s4Intro'))).observe(document.body, { childList: true });
    arm(document.getElementById('s4Intro'));
  }
  if (document.body) watchIntro(); else document.addEventListener('DOMContentLoaded', watchIntro);

  // ---------- 4 match one: no crowd cut over the pull pad ----------
  // tc/bigstage.js plays a 3 s 'crowd' cut (the barman rings the bell) over the camera pane at the start of every career match, once the match screen is up.
  // It sits over the pull pad, and the first press on it only skips the cut: it never reaches the pad ('the tap that skips a cut never starts a throw'). A new
  // player's first press is lost and the pad looks dead. For match one only (S.fastIntro) the cut is closed the moment it is built, before it paints, with
  // the cut's own close(). Later matches keep it.
  // the cut plays its crowd clap (sfxClap / sfxCheer) the instant it is built, before it can be closed. For the cut we are about to close (match one, its element
  // built but not yet shown: 'on' is added a frame later) the sound is skipped; every other call goes through untouched. tc/bigstage.js is not edited.
  // the OPENING cut only: match one (S.fastIntro), no dart thrown yet, match live. Walk-on, win and replay cuts come later (a dart has gone, or the match is over) and are left alone.
  const opening = () => { try { return !!(matchOne() && !S.done && !(S.throwsMade | 0) && !((S.log || []).length)); } catch (e) { return false; } };
  function muteCutSfx() { ['sfxClap', 'sfxCheer'].forEach(n => { const f = window[n]; if (typeof f !== 'function' || f.__fd) return;
      const w = function () { try { const c = document.getElementById('bsCut'); if (c && !c.classList.contains('on') && !c.dataset.fdCut && opening()) return; } catch (e) {} return f.apply(this, arguments); }; w.__fd = 1; try { window[n] = w; } catch (e) {} }); }
  muteCutSfx(); window.TOPS_FD_GUARD = muteCutSfx;   // a later layer that replaces the two helpers (tc/look/40audio_wire.js) puts the guard back on
  function watchCut() {
    const kill = el => { if (!el || !el.isConnected || el.dataset.fdCut) return; if (!opening()) return; el.dataset.fdCut = '1'; el.style.display = 'none';
      try { if (window.TOPS_BIGSTAGE && TOPS_BIGSTAGE.close) TOPS_BIGSTAGE.close('firstdart'); LOG('fd_cut_skip', {}); } catch (e) { console.warn('firstdart cut', e); } };
    new MutationObserver(() => kill(document.getElementById('bsCut'))).observe(document.body, { childList: true });
  }
  if (document.body) watchCut(); else document.addEventListener('DOMContentLoaded', watchCut);

  // ---------- 2 the deferred creator: one chip on the hub after match one ----------
  const CSS = `#fdNudge{position:fixed;right:calc(12px + env(safe-area-inset-right,0px));top:calc(72px + env(safe-area-inset-top,0px));z-index:52;display:flex;visibility:hidden;opacity:0;align-items:stretch;border-radius:999px;background:rgba(18,19,23,.94);border:1px solid rgba(255,255,255,.2);box-shadow:0 8px 22px rgba(0,0,0,.45);font:700 13px/1 Inter,system-ui,sans-serif;color:#fff}
#fdNudge.on{visibility:visible;opacity:1;animation:fdIn .28s ease-out}
#fdNudge button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#fdNudge .go{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 6px 0 14px}
#fdNudge .go svg{width:15px;height:15px;flex:none}
#fdNudge .x{min-width:44px;min-height:44px;font-size:18px;color:#c9ccd2}
#fdNudge .go:focus-visible,#fdNudge .x:focus-visible{outline:2px solid #fff;outline-offset:-3px;border-radius:999px}
@keyframes fdIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media (max-width:380px){#fdNudge{font-size:12px}#fdNudge .go{gap:0;padding-left:12px}#fdNudge .go svg{display:none}}   /* 360 wide: narrow enough to stay clear of the player (bottom-left) */
@media (prefers-reduced-motion:reduce){#fdNudge.on{animation:none}}`;
  let el = null;
  function build() {
    if (el) return el;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'fdNudge'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Name your player');
    el.innerHTML = '<button type="button" class="go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>Name your player</button><button type="button" class="x" aria-label="Dismiss">×</button>';
    document.body.appendChild(el);
    el.querySelector('.go').onclick = () => { try { const hp = $id('hubPop'); if (hp) hp.hidden = true; showCreator(true); retire('open'); } catch (e) { console.warn('firstdart open creator', e); } };   // retired only once the creator has opened: if it throws, the chip stays
    el.querySelector('.x').onclick = () => retire('dismiss');
    return el;
  }
  function retire(why) { lsSet(NK, '0'); LOG('fd_nudge_' + why, {}); clearInterval(iv); iv = 0; if (el) el.classList.remove('on'); }
  const vis = e => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; };
  // placement: on the stage floor, bottom-right, just above the strip that holds Customise (the hotspots, the lamp and the header are all higher up), so it
  // sits bottom-right, where the stage floor is empty (the player stands bottom-left), and never covers Practice, Phone, Card Room or the player at 360 or 390. No strip found: under the header.
  // candidate tops, best first: (1) the empty stage floor below the lowest control along the hub's bottom (Play button, hub window strip, Customise strip);
  // (2) the gap above the Play tonight card; (3) last resort, above the highest control strip. The first one with a clear scene underneath (free()) wins, so the
  // chip overlaps nothing wherever the hub has room, and never sits over a control. The player stands bottom-left; the chip is bottom-right (narrower on small phones, CSS).
  function spots() {
    const cu = document.querySelector('#rbApp [data-hh="renovate"]'), strip = cu && (cu.closest('.s4hh-strip') || cu.parentElement), h = el.offsetHeight || 46, out = [];
    /* 25 Dec: on Your Place (tc/look/40home.js) the only empty picture is the sky over the house, right under the header; below it are rooms, price tags and tonight's card */
    if (document.querySelector('#rbApp .ypl-room')) { const h0 = document.querySelector('#rbApp .rb-hd'), y0 = h0 ? h0.getBoundingClientRect().bottom : 56; out.push(Math.round(y0 + 8), Math.round(y0 + 34)); }
    let top = Infinity, bot = -Infinity; [strip, document.querySelector('#rbApp .hs-prep'), document.querySelector('#rbApp .s4hh-go')].forEach(n => { const r = n && n.getBoundingClientRect(); if (r && r.height > 0) { if (r.top < top) top = r.top; if (r.bottom > bot) bot = r.bottom; } });
    if (bot > -Infinity && bot + 8 + h <= innerHeight - 12) out.push(Math.round(bot + 8));
    const tn = document.querySelector('#rbApp .s4hh-tn'), hd = document.querySelector('#rbApp .rb-hd'), tr = tn && tn.getBoundingClientRect(), hb = hd ? hd.getBoundingClientRect().bottom : 56;
    if (tr && tr.height > 0 && tr.top - h - 8 >= hb + 4) out.push(Math.round(tr.top - h - 8));
    if (top < Infinity && top > h + 80) out.push(Math.round(top - h - 10));
    return out; }
  // the first spot with a clear scene underneath wins; if none is clear the chip still shows, under the header (its default place), because the deferred creator
  // must never be silently lost: it is a small chip the player can dismiss, and it steps aside for the payoff layer and the toast queue (quiet, in tick)
  function place() { const c = spots(); for (const y of c) { el.style.top = y + 'px'; if (free()) return true; } el.style.top = ''; return true; }
  // free(): the first thing under each corner and centre of the chip (ignoring the chip itself) is the hub's own scene, not a hotspot or
  // button: a reward card, level-up, phone sheet or any other layer above the hub (whatever its class) keeps the chip away, so it never competes with them
  const free = () => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.width > 0)) return false;
    return [[.5, .5], [.04, .12], [.96, .12], [.04, .88], [.96, .88], [.25, .5], [.75, .5]].every(([fx, fy]) => { const t = document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy).find(n => !el.contains(n)); return !!t && !!t.closest('.s4hh, #hub') && !t.closest('button, a, [role=button], .s4ld, .s4oh, .s4hh-tn, .ypl-nx, [data-hh]:not(.s4hh-pl):not(.s4hh-stage):not(.s4hh-room)'); }); };
  function tick() {
    try {
      if (lsGet(NK) !== '1') { clearInterval(iv); iv = 0; if (el) el.classList.remove('on'); return; }
      if (typeof save === 'undefined' || !save) return;
      const w0 = lsGet(NW); if (w0 && ownerNow() && w0 !== ownerNow()) { retire('owner'); return; }   // another account's or slot's save is active now
      const named = save.name && !/^you$/i.test(String(save.name).trim());
      if (named) { retire('named'); return; }   // already named (the Look editor, or a signed-in name)
      const quiet = !window.__pyHold && !document.querySelector('.s4py, #s4Toasts > *, #achToasts > *, #s4Moment, .tc-sheet, .tc-poster, .tcpk, .tc-scrim');   // the payoff moment (tc/s4payoff.js) and the toast queue go first; the chip is neither and never joins them
      const base = quiet && (save.matches | 0) >= 1 && vis($id('hub')) && vis($id('rbApp')) && !(typeof S !== 'undefined' && S && !S.done);
      if (base) { build(); if (place()) el.classList.add('on'); else el.classList.remove('on'); } else if (el) el.classList.remove('on');
    } catch (e) {}
  }
  let iv = 0; const watch = () => { if (!iv && lsGet(NK) === '1') iv = setInterval(tick, 700); }; watch();   // on load for a returning page (a reset or reload after match one), and from the skip itself
  // ---------- the hub's portrait redraws must not land under a finger ----------
  // Root cause of a lost first Play tonight tap (CI diagnostics, 360x640: the click hit the scene, the Play button node had been replaced, no s4hh_book event;
  // then every #rbMain rebuild logged with its caller). On a cold hub the avatar-portrait queue (game4.js v3ShotPump, one portrait per 350 ms) fires 'tops-avatars'
  // after each one, and the game's listener (game4.js: document 'tops-avatars') calls showHub() to redraw: that rebuilds #rbMain.innerHTML, replacing every node,
  // Play tonight included. Seven rebuilds in the hub's first 3.5 s in CI. A finger that goes down on the old button comes up on a new one and the click goes
  // nowhere. Stock exposure for any cold player; the creator used to hide it (the hub came seconds after the tap). Fix, in this module only: while a pointer is
  // down (or for 350 ms after it lifts) a 'tops-avatars' event is held back, and delivered once, as a fresh event, when the pointers are clear. A pointer whose
  // pointerup never comes is forgotten after 8 s, and after a window blur or the page being hidden. The redraw still happens, just not between touchstart and
  // touchend. ?firstdart=0: this module does nothing and the game behaves as before.
  // Only while the house hub is the screen in front: with the creator or Look editor (tc/s4cr2.js, tc/s4set2.js wait for the redraw to clear their busy lock),
  // the Locker (rb/rb.js), the new-card sheet (rb/s3.js) or any sheet/overlay up, the event goes straight to the game's own listeners, with no delay at all.
  const ptrs = new Set(); let ptrUp = -1e9, avT = 0;
  const ptrBusy = () => ptrs.size > 0 || performance.now() - ptrUp < 350;
  document.addEventListener('pointerdown', ev => { ptrs.add(ev.pointerId); }, true);
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, ev => { ptrs.delete(ev.pointerId); ptrUp = performance.now(); }, true));
  const dropPtrs = () => { ptrs.clear(); ptrUp = performance.now(); };
  window.addEventListener('blur', dropPtrs); document.addEventListener('visibilitychange', () => { if (document.hidden) dropPtrs(); });
  const shown = e => !!e && !e.hidden && e.getClientRects().length > 0;
  const heroHub = () => { try { return shown($id('hub')) && !shown($id('creator')) && !!document.querySelector('#rbApp .s4hh') && !$id('s3V3New') && !shown($id('rbLkFig'))
    && !document.querySelector('.tc-sheet, .s4hh-sh, .tcpk, .tc-scrim, .tc-poster, #tcWelLater'); } catch (e) { return false; } };
  // CI layout samples (360x640, the hub in its first 2 s) showed the second half of the problem: every one of those redraws flips the hub between two layouts,
  // one without tc/s4hubsettle.js's stakes/prep strip (Play at y 356, a full-width 'change' button under it at 420-464) and one with it (Play at y 399-461), for
  // 100-400 ms each time until hubsettle's 60 ms debounce paints the strip again. A tap in the wrong half hit 'change' (s4hh_change, the phone view) instead of
  // Play. So in the first session, before match one, the redraws are also coalesced: held until 900 ms pass with no new one (at most 5 s), then one redraw.
  let avStart = 0, avLast = 0;
  const firstHub = () => { try { return lsGet(NK) === '1' && (save.matches | 0) === 0; } catch (e) { return false; } };
  document.addEventListener('tops-avatars', ev => {
    if (!heroHub()) return;   // creator, Look, Locker, a sheet or any other screen: immediate, untouched
    const hold = ptrBusy() || firstHub(); if (!hold && !ev.fdRe) return;
    if (ev.fdRe && !ptrBusy()) return;   // our own delivery, pointers clear
    ev.stopImmediatePropagation();   // the game's own listener (registered earlier, bubble phase) never sees this one
    const now = performance.now(); avLast = now; if (avT) return; avStart = now; let n = 0;
    avT = setInterval(() => { const t = performance.now(); n++;
      // delivered when: the hub is no longer the front screen (the creator opened), or the pointers are clear and 900 ms passed with no newer event / 5 s since the first / the first session is over; the 8 s cap forgets a lost pointerup
      if (n > 80 || !heroHub() || (!ptrBusy() && (t - avLast >= 900 || t - avStart >= 5000 || !firstHub()))) { clearInterval(avT); avT = 0; if (n > 80) dropPtrs(); try { const e = new Event('tops-avatars'); e.fdRe = 1; document.dispatchEvent(e); } catch (x) {} } }, 100);
  }, true);
  window.TOPS_FIRSTDART_API = Object.freeze({ fresh, nudgeDue: () => lsGet(NK) === '1', _introLive: introLive });
})();
