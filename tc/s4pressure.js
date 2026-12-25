/* TOPS checkout pressure (Feel and Juice, backlog 20). DEFAULT ON, kill switch ?pressure=0 (kept for the tab in sessionStorage; ?pressure=1 turns it back on).
   Off = src: the module installs nothing (no style, no element, no wrap, no timer) and every other module behaves exactly as before.
   Presentation only: no scoring, aim, scatter, turn order, AI, timer that touches play, or save is read for writing. It reads S and the game's own route() / oneDart(). Nothing is stored.
   LEVEL 0..3 (pure, see level()): it needs YOUR turn in a live two-player match (not practice, drills, bull-up, double-in before you are in, a computer turn, a remote seat) and a finish in reach
   with the darts you have left this visit. reach 1 = a route exists in the darts left, reach 2 = one dart on a double or the bull. stakes 0 = routine leg, 1 = the leg wins the match
   (match darts), 2 = deciding leg (both sides one leg from the match).
        stakes:   routine   match darts   deciding
     reach 1         1           1            2
     reach 2         1           2            3
   What the player sees: the screen corners tighten under a dark vignette (the board centre, the pad and the score panel stay clear: the gradient is clear to 66% of the way out).
     L1 a light, steady tightening. L2 a slow pulse and a quiet low heartbeat (lub-dub every 1.7 s). L3 a faster pulse (1.15 s), a deeper vignette with a faint warm edge, a slightly louder heartbeat.
     The release: when the level drops to 0 the vignette fades out over 0.6 s, and after a miss that leaves the leg running (level 2 or 3 before the dart) one soft exhale of crowd noise.
     A win, a bust or a deciding banner brings its own moment: this module hides under .s4py / .s4max / #decBanner and adds no sound of its own to a win.
   Sound follows the game's own setting (AU.on, AU.ctx); the heartbeat never plays when sound is off. prefers-reduced-motion: no pulse and no fade, a steady vignette.
   Timers: no setInterval, no animation frame loop. Two chains of setTimeout that each end the moment the level is 0 (or the tab hides); the CSS pulse is a CSS animation. */
(function (root) {
  'use strict';
  const BEAT_MS = [0, 0, 1700, 1150], GUARD_MS = 700, REL_MS = 600;
  /* LEVEL[reach][stakes]: reach 0 = no finish in reach */
  const LEVEL = [[0, 0, 0], [1, 1, 2], [1, 2, 3]];

  /* pure: the finish in reach. score, darts left this visit; route(s,d) is the game's (null when none), one(s) = oneDart */
  function oneDartLocal(s) { return s === 50 || (s >= 2 && s <= 40 && s % 2 === 0); }
  function reachOf(score, left, route, one) {
    if (!(score >= 2 && score <= 170) || !(left >= 1)) return 0;
    if ((one || oneDartLocal)(score)) return 2;
    try { return route && route(score, left) ? 1 : 0; } catch (e) { return 0; }
  }
  /* pure: stakes of the leg being played. 0 routine, 1 this leg wins the match, 2 deciding leg */
  function stakesOf(s, me) {
    try {
      const z = s.s4 && s.s4.sets, need = z ? z.legs : Math.ceil((s.bestOf || 1) / 2), i = s.p.indexOf(me), op = s.p[1 - i];
      const meWins = (me.legs | 0) === need - 1 && (!z || z.won[i] === z.toWin - 1);
      if (!meWins) return 0;
      const opWins = (op.legs | 0) === need - 1 && (!z || z.won[1 - i] === z.toWin - 1);
      return opWins && (need >= 2 || (z && z.toWin > 1)) ? 2 : 1;
    } catch (e) { return 0; }
  }
  /* pure: match state -> { level 0..3, reach, stakes }. s = the game's S (read only); o = { route, oneDart } for tests */
  function level(s, o) {
    const none = { level: 0, reach: 0, stakes: 0 };
    try {
      o = o || {};
      if (!s || s.done || s.practice || s.drill || s.bull || s.mateTurn || !s.p || s.p.length !== 2) return none;
      const me = s.p[s.cur]; if (!me || me.ai || (s.online && s.cur !== 0)) return none;
      if (s.din && !me.opened) return none;
      const left = 4 - (s.dart | 0), vis = Array.isArray(s.visit) ? s.visit : [];
      if (left < 1 || left > 3 || vis.length >= 3 || (vis.length && vis[vis.length - 1].bust)) return none;
      const reach = reachOf(me.score, left, o.route || (typeof route === 'function' ? route : null), o.oneDart || (typeof oneDart === 'function' ? (x => !!oneDart(x)) : null));
      if (!reach) return none;
      const stakes = stakesOf(s, me);
      return { level: LEVEL[reach][stakes], reach, stakes };
    } catch (e) { return none; }
  }
  /* call the original first and unchanged (this, arguments, return value, exception all pass through); our hook runs after, only inside try/catch, and cannot stop the original */
  function wrapAfter(orig, pre, post) {
    return function () {
      let p = 0; try { p = pre ? pre() : 0; } catch (e) {}
      let r, err = null, threw = false;
      try { r = orig.apply(this, arguments); } catch (e) { threw = true; err = e; }
      try { post(p, threw); } catch (e) {}
      if (threw) throw err; return r;
    };
  }
  const API = { wrapAfter, level, reachOf, stakesOf, LEVEL, BEAT_MS, GUARD_MS, REL_MS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (typeof window === 'undefined' || !root.document) return;
  if (root.TOPS_PRESSURE) return;

  const readFlag = () => { try { const q = new URLSearchParams(location.search).get('pressure'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_pressure', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_pressure'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return true; };
  if (!readFlag()) { root.TOPS_PRESSURE = { on: false }; return; }

  const CSS = '#s4pr{position:fixed;inset:0;z-index:30;pointer-events:none;contain:strict;will-change:opacity;opacity:0;transition:opacity .45s ease-out;background:radial-gradient(ellipse at 50% 42%,rgba(6,8,12,0) 66%,rgba(6,8,12,var(--pa,.2)) 100%)}'
    + '#s4pr.pr-on{opacity:1}#s4pr.pr-rel{transition:opacity ' + REL_MS + 'ms ease-in}'
    + '#s4pr.pr-1{--pa:.2}#s4pr.pr-2{--pa:.32}'
    + '#s4pr.pr-3{--pa:.44;background:radial-gradient(ellipse at 50% 42%,rgba(6,8,12,0) 66%,rgba(6,8,12,var(--pa)) 100%),radial-gradient(ellipse at 50% 42%,rgba(255,90,70,0) 70%,rgba(255,90,70,.1) 100%)}'
    + '#s4pr.pr-on.pr-2{animation:prBeat2 ' + BEAT_MS[2] + 'ms ease-in-out infinite}#s4pr.pr-on.pr-3{animation:prBeat3 ' + BEAT_MS[3] + 'ms ease-in-out infinite}'
    + '@keyframes prBeat2{0%,100%{opacity:.78}14%{opacity:1}28%{opacity:.82}42%{opacity:.98}70%{opacity:.78}}'
    + '@keyframes prBeat3{0%,100%{opacity:.7}12%{opacity:1}26%{opacity:.76}40%{opacity:1}72%{opacity:.7}}'
    + '@media (prefers-reduced-motion:reduce){#s4pr,#s4pr.pr-rel{transition:none}#s4pr.pr-on.pr-2,#s4pr.pr-on.pr-3{animation:none;opacity:.85}}';

  let styled = false, el = null, cur = 0, guardT = 0, beatT = 0, tok = 0;   /* tok: bumped on every turn, match end, screen change and hide; a timer from an older tok does nothing */
  const sNow = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };
  const css = () => { if (styled) return; styled = true; const st = document.createElement('style'); st.id = 'prCss'; st.textContent = CSS; document.head.appendChild(st); };
  const cueUp = () => { const b = document.getElementById('bustCue'); return !!b && !b.hidden && b.getClientRects().length > 0; };
  const busyUi = () => { try { return !!document.querySelector('.s4py,.s4max,#decBanner') || cueUp() || document.hidden; } catch (e) { return false; } };
  function node() { if (!el) { css(); el = document.createElement('div'); el.id = 's4pr'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); } return el; }
  function stopChains() { tok++; clearTimeout(guardT); clearTimeout(beatT); guardT = 0; beatT = 0; }
  function sfxOk() { try { return typeof AU !== 'undefined' && !!AU.ctx && !!AU.master && AU.on !== false; } catch (e) { return false; } }
  function lub(lv) { try { if (!sfxOk() || typeof thump !== 'function') return; const g = lv >= 3 ? .2 : .13; thump(56, .12, g, 0); thump(48, .14, g * .7, .17); } catch (e) {} }
  function exhale() { try { if (!sfxOk() || typeof sfxSwell !== 'function') return; const lv = (sNow() && sNow().tier && sNow().tier.crowd) || .5; sfxSwell(lv * .16, .9, 420, .9, .12); } catch (e) {} }
  function beat(k) {
    if (k !== tok) return; beatT = 0; if (cur < 2 || busyUi()) { if (cur >= 2) beatT = setTimeout(() => beat(k), 400); return; }
    lub(cur); beatT = setTimeout(() => beat(k), BEAT_MS[cur]);
  }
  function guard(k) {
    if (k !== tok) return; guardT = 0; if (cur < 1) return; sync(false); if (cur >= 1 && k === tok && !guardT) guardT = setTimeout(() => guard(k), GUARD_MS);   /* sync has already started the next one: a second doubles them every time */
  }
  /* apply the state to the screen. fromLand = a dart just landed (so a drop to 0 is a release) */
  function sync(fromLand, prev) {
    const s = sNow(), L = level(s).level, was = prev == null ? cur : prev;
    if (L === 0) {
      cur = 0; stopChains();
      if (el) { if (fromLand && was >= 1) el.classList.add('pr-rel'); el.classList.remove('pr-on'); }
      if (fromLand && was >= 2) { try { const me = s && s.p && s.p[s.cur]; if (me && me.score > 0 && !s.done) exhale(); } catch (e) {} }
      return;
    }
    const e = node(); e.className = 'pr-' + L + (busyUi() ? '' : ' pr-on');
    const was2 = cur; cur = L;
    const k = tok;
    if (!guardT) guardT = setTimeout(() => guard(k), GUARD_MS);
    if (L >= 2 && !beatT && was2 < 2) beatT = setTimeout(() => beat(k), 500);   /* the first beat half a second in: the turn's own sounds come first */
  }
  function hide() { cur = 0; stopChains(); if (el) el.classList.remove('pr-on'); }
  function install() {
    if (typeof document === 'undefined') return;
    if (typeof startTurn === 'function') startTurn = wrapAfter(startTurn, null, () => { cur = 0; stopChains(); sync(false); });
    if (typeof land === 'function') land = wrapAfter(land, () => cur, (p, threw) => { if (!threw) sync(true, p); });
    if (typeof endMatch === 'function') endMatch = wrapAfter(endMatch, null, hide);
    if (typeof showScreen === 'function') showScreen = wrapAfter(showScreen, null, hide);
    try { document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); else sync(false); }); addEventListener('pagehide', hide); } catch (e) {}
    try { const q = document.getElementById('btnQuit'); if (q) q.addEventListener('click', hide, true); } catch (e) {}
  }
  install();
  root.TOPS_PRESSURE = { on: true, level: () => level(sNow()), cur: () => cur, el: () => el, sync, hide };
})(typeof window !== 'undefined' ? window : this);
