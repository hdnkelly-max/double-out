/* TOPS S4 PAYOFF (backlog 12 the 180 celebration, backlog 13 the winning double). DEFAULT ON, kill switch ?payoff=0 (remembered for the tab; ?payoff=1 turns it back on).
   Off = src: the module installs nothing (no wrapper, no style, no element).
   What already exists and is left alone: tc/s4max.js draws the 180 slam (0.85 s routine, 1.6 s first or back-to-back) and the 100+ checkout moment; the old LOOK ladder
   calls the line, lifts the crowd and plays the game-shot sound; v10's CHECKOUT card shows a smaller out. The gap was after the slam (a 180 was over in under a second,
   with nothing readable after it) and on the ordinary winning double (no impact beat at all).
   180 (your own, not a drill): the slam stays; from 0.4 s a ribbon under the header carries the caller's line with an equaliser, the room's edges glow in two waves, and a
   second crowd swell plays. The whole moment is 2.6 s from the dart. It sits under the header, clear of the HR chip and the camera frame, and takes no taps.
   Winning double (yours): the whole 3D view (board and camera pane) punches 4 % for 240 ms, a hit flash, a low thud with a crack and a bright ping, and a stamp "DOUBLE 20"
   for 1.25 s. A 100+ leg-out already has the big checkout moment: it gets the punch and the thud only (no second banner).
   Presentation only: it never touches the throw (660 ms), release, flight, scoring, turn order or leg-end timing. endLeg() is NOT wrapped (r2): the stamp and punch run
   alongside it. Every element and timer is tied to the match it started in: it is removed when that match is quit, ends (S.done), the menu opens, the tab hides, or the
   next match starts, and a stale callback does nothing to a later match (checked against the S object captured when it was scheduled).
   Notices: toasts (achievements) that unlock with the moment wait until it has gone (then show in order); tc/s4queue.js treats the moment as a full-screen one.
   Wraps achVisit AFTER tc/s4max.js (it runs after s4max's own wrapper) and achToast. Every wrapper is try/catch and falls through. */
(function () {
  'use strict';
  if (window.TOPS_PAYOFF) return;
  const readFlag = () => { try { const q = new URLSearchParams(location.search).get('payoff'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_payoff', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_payoff'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return true; };
  const on = readFlag() && !!window.TOPS_S4FLAG && typeof achVisit === 'function' && !!window.TOPS_S4MAX;
  if (!on) { window.TOPS_PAYOFF = { on: false }; return; }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LOGIT = (k, d) => { try { window.LOG && LOG(k, d); } catch (e) {} };
  const TAIL = 2600, STAMP = 1000;
  let live = null, liveUntil = 0, reserve = false, lastAt = 0;
  const TQ = [];

  function geoTop() { try { const g = TOPS_S4MAX.geo(); return g && g.top ? g.top : 48; } catch (e) { return 48; } }
  function flush() { reserve = false; if (live && live.isConnected) return; live = null; const q = TQ.splice(0); q.forEach(([f, ctx, a], i) => setTimeout(() => { try { f.apply(ctx, a); } catch (e) {} }, 200 + i * 350)); }
  /* every way out of a moment hands the held notices back to the game's own toast path (_at) exactly once: flush() empties TQ in one splice, and a moment that is being
     replaced by the next one keeps them (keep = true) so they wait for that one instead of drawing under it */
  function kill(d, keep) { try { if (!d) return; clearInterval(d._iv); d.remove(); } catch (e) {} if (live === d) live = null; if (!keep) { clearPunch(); flush(); } }
  function end(d) { if (live === d) { try { d.classList.add('py-out'); } catch (e) {} setTimeout(() => kill(d), 170); } }
  /* one test for 'this moment's match is no longer the one on screen' (used by the watcher and by every delayed sound) */
  const gone = snap => { try { return !S || S !== snap || S.done || document.hidden || !!(document.getElementById('hudTr') && document.getElementById('hudTr').classList.contains('open')); } catch (e) { return true; } };
  const stale = d => !d.isConnected || gone(d._S);
  let punchId = 0;
  function clearPunch() { try { punchId++; const sc = document.getElementById('scene'); if (sc) sc.classList.remove('py-punch'); } catch (e) {} }
  function mount(cls, html, ms) {
    try { if (live) kill(live, true);
      const d = document.createElement('div'); d.className = 's4py ' + cls; d.setAttribute('aria-hidden', 'true'); d.style.setProperty('--py-top', geoTop() + 'px'); d.innerHTML = html; d._S = S; document.body.appendChild(d); live = d; liveUntil = performance.now() + ms;
      /* every exit path: the match is quit / over / replaced, the menu opens, the tab hides, or the timer runs out (a watcher, so a throttled timer can't leave it up) */
      d._iv = setInterval(() => { if (stale(d)) kill(d); else if (!window.__pyHold && performance.now() > liveUntil) end(d); }, 120);
      return d; } catch (e) { flush(); return null; } }
  try { const drop = () => { if (live) kill(live); }; document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); }); addEventListener('pagehide', drop); } catch (e) {}

  // audio helpers (the game's own, so mute and the audio context are respected)
  const thud = () => { try { if (typeof thump === 'function') { thump(46, .22, .6); thump(92, .1, .3, .02); } if (typeof noiseBurst === 'function') noiseBurst({ dur: .06, freq: 2600, q: .7, gain: .2 }); } catch (e) {} };

  function p180() {
    const t = performance.now(); if (t - lastAt < 800) return; lastAt = t;
    const d = mount('py-180', '<i class="py-edge"></i><div class="py-rib"><span class="py-eq"><i></i><i></i><i></i><i></i><i></i></span><b>ONE HUNDRED AND EIGHTY!</b></div>', TAIL);
    if (!d) return;
    // crowd lift: a second swell and a second cheer as the ribbon lands (the first came with the slam)
    const snap = S; setTimeout(() => { try { if (gone(snap)) return; const lv = (S.tier && S.tier.crowd) || .5; if (typeof sfxSwell === 'function') sfxSwell(lv * .55, 1.7, 760, .8, 0); if (typeof V !== 'undefined' && V.cheer) V.cheer(.7); } catch (e) {} }, 900);
    LOGIT('s4_payoff', { k: '180' });
  }
  const dblName = l => { l = String(l || '').toUpperCase(); if (l === 'BULL' || l === '50' || l === 'DBULL') return 'BULLSEYE'; const m = /^D(\d+)$/.exec(l); return m ? 'DOUBLE ' + m[1] : 'DOUBLE'; };
  function pWin(vs0, labels, match) {
    const t = performance.now(); if (t - lastAt < 800) return; lastAt = t;
    const big = !!document.querySelector('.s4max.s4co');   // s4max's own 100+ checkout moment is on screen: punch and thud only, no second banner
    try { if (!still()) { const sc = document.getElementById('scene'); if (sc) { const id = ++punchId; sc.classList.remove('py-punch'); void sc.offsetWidth; sc.classList.add('py-punch'); const off = () => { if (id === punchId) sc.classList.remove('py-punch'); }; sc.addEventListener('animationend', off, { once: true }); setTimeout(off, 400); } } } catch (e) {}
    thud();
    const snapS = S; if (!big) setTimeout(() => { try { if (gone(snapS)) return; if (typeof sfxPerfect === 'function') sfxPerfect(9); } catch (e) {} }, 90);
    try { if (typeof V !== 'undefined' && V.lookReact) V.lookReact(900); } catch (e) {}
    if (!big) { const l = (labels && labels.length) ? labels[labels.length - 1] : '';
      mount('py-win', `<i class="py-hit"></i><div class="py-dbl${match ? ' mt' : ''}"><small>${match ? 'GAME SHOT · THE MATCH' : 'GAME SHOT'}</small><b>${dblName(l)}</b>${window.TOPS_LOOK && vs0 > 1 ? `<em>${vs0 | 0} checkout</em>` : ''}</div>`, STAMP); }
    else mount('py-win py-quiet', '<i class="py-hit"></i>', 380);
    LOGIT('s4_payoff', { k: 'win', big, match: !!match });
  }

  // wrappers
  /* achVisit runs after the game has counted the winning leg (landCore's me.legs++), so a match win is legs >= need */
  const matchWinNow = me => { try { if (S.sets || S.setsTo) return false; const need = Math.ceil((S.bestOf || 1) / 2); return (me.legs || 0) >= need; } catch (e) { return false; } };
  const _av = achVisit;
  window.achVisit = achVisit = function (tc, R, vs0) {
    let kind = null, me = null;
    try { me = S && S.p && S.p[tc]; const mine = !!me && tc === 0 && !me.ai && !me.remote && !(S && S.drill);
      if (mine && R && !R.bust) { if (R.tot === 180) kind = '180'; else if (R.won) kind = 'win'; } } catch (e) {}
    const match = kind === 'win' ? matchWinNow(me) : false;
    if (kind) reserve = true;
    let r; try { r = _av.apply(this, arguments); } catch (e) { reserve = false; flush(); throw e; }
    try { if (kind === '180') p180(); else if (kind === 'win') pWin(vs0 | 0, R.labels, match); } catch (e) {}
    if (!live) flush();
    return r;
  };
  if (typeof achToast === 'function') { const _at = achToast; window.achToast = achToast = function () { try { if (!window.__pyHold && (reserve || (live && live.isConnected)) && !(live && performance.now() > liveUntil + 400)) { TQ.push([_at, this, arguments]); return; } } catch (e) {} return _at.apply(this, arguments); }; }
  window.TOPS_PAYOFF = { on: true, isMatch: matchWinNow, p180, win: (vs0, labels, match, force) => { if (force) lastAt = 0; pWin(vs0 | 0, labels, !!match); }, live: () => !!(live && live.isConnected), TAIL, STAMP };
})();
