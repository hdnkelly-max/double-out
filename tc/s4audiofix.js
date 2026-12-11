/* TOPS AUDIO FIX (Engine, 11 Dec; backlog 73, 19, 36; audit-audio-11dec). Behind ?audiofix=1. Release flip: set AUDIOFIX_DEFAULT_ON to true (one line).
   ?audiofix=0 forces it off even when the default is on. Off = this file does nothing at all: no listener, no wrapper, no global.
   What a player hears:
   1. Unlock. The audio context is made and resumed on the FIRST tap anywhere (menus, hub, title), not only on the pad or Throw, with a silent
      one-sample buffer started inside the tap (the iOS rule). After an app switch, lock or call the next tap brings it back at once; in a live
      match the game's own "one resume per 4 s" freeze guard stays. navigator.audioSession.type = 'playback' (iOS 16.4+) so the ringer switch on
      silent no longer silences the whole game; back to 'auto' while the page is hidden so nothing plays from a backgrounded tab.
   2. Mute. Sound off now silences every path: the master gain is checked 300 ms after the toggle and forced if the ramp did not land (a suspended
      iOS context never ramps), the card-pack sounds (their own context, they ignored the toggle), the menu music and a line the caller is
      speaking. The setting is also restored from the save when localStorage lost it (save.sound was written but never read).
   3. Dart impact. A bullseye gets its own bright ring and a deep thock on top of the thunk (it reused the generic hit); the dart that wins a
      leg or the match on a double gets the double accent under the fanfare (the winning branch returned before it).
   Every wrapper is try/catch and calls the original first or last as before; nothing here touches the throw, scoring or turn order. */
(function () {
  'use strict';
  const AUDIOFIX_DEFAULT_ON = false;   /* THE one line a release flips */
  const flagOn = () => { try { const q = new URLSearchParams(location.search).get('audiofix'); if (q === '1') return true; if (q === '0') return false; } catch (e) {} return AUDIOFIX_DEFAULT_ON; };
  if (typeof window === 'undefined' || window.TOPS_AUDIOFIX || !flagOn()) return;

  const ST = { gestures: 0, unlocks: 0, resumes: 0, silent: 0, session: null, muteForced: 0, muteChecks: 0, restored: 0, cardMuted: 0, bull: 0, dblWin: 0, errors: 0 };
  const guard = f => function () { try { return f.apply(this, arguments); } catch (e) { ST.errors++; } };
  const AUo = () => { try { return typeof AU !== 'undefined' && AU ? AU : null; } catch (e) { return null; } };
  const inMatch = () => { try { return typeof S !== 'undefined' && !!S && !S.done; } catch (e) { return false; } };
  const heldOff = () => { try { return !!(window.TOPS_muteOn && TOPS_muteOn()); } catch (e) { return false; } };   /* the #20 "no game audio" rig: leave it alone */
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  /* ---- 1. unlock and the iOS audio session ---- */
  const setSession = t => { try { const s = navigator.audioSession; if (s && s.type !== t) { s.type = t; ST.session = t; } } catch (e) {} };
  let lastTry = -1e9, wakeNow = false, silenced = null;
  function watchCtx(c) {
    if (!c || c.__af) return; c.__af = 1;
    try { c.addEventListener('statechange', guard(() => { if (c.state === 'running') applyMute(false); else wakeNow = true; })); } catch (e) {}
  }
  const unlock = guard(function () {
    ST.gestures++; const a = AUo(); if (!a || heldOff()) return;
    setSession('playback');
    if (!a.ctx && typeof audioInit === 'function') audioInit();
    const c = a.ctx; if (!c) return; watchCtx(c);
    if (c.state !== 'running' && c.state !== 'closed') {
      const t = now(), gap = wakeNow ? 0 : (inMatch() ? 4000 : 800);   /* a live match keeps the game's own one-per-4-s guard (FREEZE, iOS 18) */
      if (t - lastTry >= gap) { lastTry = t; wakeNow = false; ST.resumes++; const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
    }
    if (silenced !== c) { silenced = c; try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); ST.silent++; } catch (e) {} }
    ST.unlocks++; applyMute(false);
  });
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', guard(() => {
    if (document.hidden) setSession('auto'); else { setSession('playback'); wakeNow = true; }
  }));
  setSession('playback');

  /* ---- 2. mute ---- */
  function applyMute(force) {
    const a = AUo(); if (!a || !a.master || !a.ctx) return; const v = a.on ? 1 : 0;
    try {
      const gp = a.master.gain;
      if (force || a.ctx.state !== 'running') { if (Math.abs(gp.value - v) > .01) { try { gp.cancelScheduledValues(a.ctx.currentTime); } catch (e) {} gp.setValueAtTime(v, a.ctx.currentTime); gp.value = v; ST.muteForced++; } }
    } catch (e) { ST.errors++; }
  }
  function syncMute() {
    const a = AUo(); if (!a) return;
    applyMute(false);
    setTimeout(guard(() => { ST.muteChecks++; applyMute(true); }), 300);   /* the 50 ms ramp has landed by now; if not, force it */
    try { const cs = window.TopsCards && TopsCards.Sfx; if (cs) { const m = !a.on; if (cs.muted !== m) { cs.muted = m; ST.cardMuted++; } } } catch (e) {}
    if (!a.on) {
      try { const m = window.TOPS_MUSIC_API; if (m && m.state && !m.state().paused) m._el().pause(); } catch (e) {}
      try { if (typeof speechSynthesis !== 'undefined' && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) {}
    }
  }
  try { if (typeof persistAudio === 'function') { const _p = persistAudio; persistAudio = function () { const r = _p.apply(this, arguments); try { syncMute(); } catch (e) { ST.errors++; } return r; }; } } catch (e) {}
  try { const cs = window.TopsCards && TopsCards.Sfx; if (cs && typeof cs.play === 'function') { const _pl = cs.play; cs.play = function () { const a = AUo(); if (a && !a.on) return; return _pl.apply(this, arguments); }; } } catch (e) {}
  /* the saved setting wins back when localStorage lost the audio key (cleared storage, a new device after a cloud load) */
  const restore = guard(() => {
    const a = AUo(); if (!a || localStorage.getItem('doubleout_audio') != null || typeof save === 'undefined' || !save) return;
    let ch = false; if (typeof save.sound === 'boolean' && a.on !== save.sound) { a.on = save.sound; ch = true; } if (typeof save.caller === 'boolean' && a.caller !== save.caller) { a.caller = save.caller; ch = true; }
    if (!ch) return; ST.restored++;
    ['btnSound:on', 'btnCaller:caller'].forEach(p => { const [id, k] = p.split(':'), e = document.getElementById(id); if (e) e.setAttribute('aria-pressed', a[k]); });
    try { if (typeof syncTitleAudio === 'function') syncTitleAudio(); } catch (e) {} try { if (typeof syncHubAudio === 'function') syncHubAudio(); } catch (e) {}
    syncMute();
  });
  restore(); setTimeout(restore, 1500);

  /* ---- 3. dart impact ---- */
  const AF = { last: null };
  try { if (typeof land === 'function' && typeof scoreAt === 'function') { const _l = land; land = function (x, y, far) { try { AF.last = (typeof S !== 'undefined' && S && !S.bull) ? scoreAt(x, y) : null; } catch (e) { AF.last = null; } try { return _l.apply(this, arguments); } finally { AF.last = null; } }; } } catch (e) {}
  try {
    if (typeof sfxDartHit === 'function') {
      const _s = sfxDartHit;
      sfxDartHit = function (kind, far) {
        const r = _s.apply(this, arguments);
        try {
          const h = AF.last, a = AUo();
          if (kind === 'hit' && h && h.label === 'BULL' && a && a.ctx && typeof LOOK !== 'undefined' && LOOK.tone) {
            const v = far ? .45 : 1; LOOK.tone(1320, 1320, .24, .07 * v, 'sine', .012); LOOK.tone(1980, 1980, .16, .03 * v, 'sine', .012); if (typeof thump === 'function') thump(68, .14, .22 * v); ST.bull++;
          }
        } catch (e) { ST.errors++; }
        return r;
      };
    }
  } catch (e) {}
  try {
    if (typeof LOOK !== 'undefined' && LOOK.sfx) ['gameShot', 'matchWin'].forEach(k => {
      const o = LOOK.sfx[k]; if (typeof o !== 'function') return;
      LOOK.sfx[k] = function () { try { const h = AF.last; if (h && h.dbl && h.v > 0 && h.m !== 3 && typeof LOOK.sfx.double === 'function') { LOOK.sfx.double(); ST.dblWin++; } } catch (e) { ST.errors++; } return o.apply(this, arguments); };
    });
  } catch (e) {}

  window.TOPS_AUDIOFIX = { stats: ST, unlock, syncMute, applyMute, state: () => ({ session: ST.session, silenced: !!silenced, wakeNow }) };
})();
