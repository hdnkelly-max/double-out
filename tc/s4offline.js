/* TOPS S4 OFFLINE AND RECONNECT (Builder, 14 Dec; backlog 49). ON by default. Kill switch: ?offline=0 (held in sessionStorage tops_offline for that tab
   session only, like tc/s4objhub.js; never localStorage; ?offline=1 turns it back on). Flag off: this file installs nothing (no listener, no timer, no CSS).
   WHAT THE PLAYER SEES (signed in only; a guest has nothing to sync and sees nothing; never during a match, never over the "cloud save on hold" bar):
     - the network drops: after 1.5 s (a flicker says nothing) a small top pill, "Offline. Saved on this phone. Syncs when you are back.", for 5 s.
       Play carries on: matches, the hub and the shop never needed the network, and every change is already on the phone (save.unsent marks it).
     - the network returns with unsent progress: "Back online. Syncing your progress", then "Synced" for 2.5 s. Nothing pending: "Back online" for 2 s.
     - the cloud still can't be reached (online but the call fails, e.g. a captive portal): after the second failed try, once per episode,
       "Can't sync yet. Saved on this phone. Will keep trying." Retries back off (10 s, 30 s, 90 s, then every 5 min); a new online event starts again at once.
   WHAT THIS FILE DOES NOT DO: it never writes the save, never builds a save, never calls push directly. Its only action is TOPS_S4SAVE.pull(), the
   same call the game already makes when the player comes back to the app: it reads the server row first, judges it (older, diverged, ahead), keeps
   the device career when this phone has unsent changes, and pushes with the layer's own compare-and-set on the base version. So nothing is lost
   (unsent stays set until the server confirms), nothing is duplicated (one cycle at a time here, one push in flight in the layer, the layer's pn mark
   and base check recognise our own earlier push whose reply was lost), and a conflict (another device ahead) stays the layer's own flow and message.
   A cycle only runs when the layer is ready for this very account and is not behind, paused, stopped or in a conflict, and never while a match is on.
   Before this, a push that failed on the network was only retried by the next edit, so a player who went offline and then just stopped playing
   stayed unsent until the next change. */
(function (root) {
  'use strict';
  const KEY = 'tops_offline', DEFAULT_ON = true;
  const readFlag = (loc, ss) => { try { const q = new URLSearchParams(loc && loc.search || '').get('offline'); if (q === '0' || q === '1') { try { ss && ss.setItem(KEY, q); } catch (e) {} return q === '1'; }
    const v = ss && ss.getItem(KEY); if (v === '0' || v === '1') return v === '1'; } catch (e) {} return DEFAULT_ON; };
  const BACK = [10000, 30000, 90000, 300000], GRACE = 20000, FLICKER = 1500, SETTLE = 1500, WAIT_MAX = 25000, POLL = 400;

  /* env: win (addEventListener), onLine(), now(), after(fn, ms) -> handle, every(fn, ms), s4() -> TOPS_S4SAVE, user() -> NET.user, busy(), say(kind, title, sub, ms), clear(), hold(), log(k, d) */
  function make(env) {
    const T = { online: env.onLine(), ep: 0, shownOff: false, told: false, toldFail: false, fails: 0, nextAt: 0, since: 0, kick: false, cyc: null, runs: 0, capN: 0, stopped: false, base: null };
    const s4 = () => { try { return env.s4() || null; } catch (e) { return null; } };
    // the layer's state when a cycle may touch it; null otherwise
    function eligible() {
      try { const s = s4(); if (!s || typeof s.state !== 'function' || typeof s.pull !== 'function') return null; const u = env.user(); if (!u) return null; const st = s.state();
        if (!st || !st.ready || st.uid !== u.id || !st.who || st.who === 'guest' || st.stopped || st.paused || st.behind || st.pendConflict) return null; return st; } catch (e) { return null; }
    }
    const confN = s => { try { return s.conflicts ? s.conflicts().join('|') : ''; } catch (e) { return ''; } };   // the key list, not its length: the layer trims server copies to the newest 5, so a new copy can leave the count unchanged
    const sleep = ms => new Promise(r => env.after(r, ms));
    async function run(why) {
      if (T.cyc) return T.cyc;
      const st0 = eligible(); const s = s4(); if (!st0 || !st0.unsent || !env.onLine() || env.busy()) return { skipped: true };
      const gen = s.gen ? s.gen() : 0, c0 = confN(s), t0 = env.now(); T.runs++;
      T.cyc = (async () => {
        let ok = false, handled = false, why2 = '';
        try {
          if (T.fails === 0 && (why === 'online' || T.told)) env.say('wait', 'Back online', 'Syncing your progress', 4000);
          await s.pull();
          for (let w = 0; w < WAIT_MAX; w += POLL) { await sleep(w === 0 ? 50 : POLL); const f = s.state(); if (!f.inflight) break; }   // pull may start the push on the next tick; let it end
          const f = s.state(), g2 = s.gen ? s.gen() : 0;
          if (g2 !== gen) { handled = true; why2 = 'gen'; }                                 // another sign-in owns it now
          else if (confN(s) !== c0) { handled = true; why2 = 'conflict'; }                   // the layer kept a copy and said so itself
          else if (f.behind || f.paused || f.stopped || f.pendConflict) { handled = true; why2 = 'state'; }   // the layer's own bar or message covers it
          else ok = !f.unsent;
        } catch (e) { why2 = 'err'; }
        if (ok) { T.fails = 0; T.nextAt = 0; T.since = 0; T.kick = false; if (T.told || why === 'online') env.say('ok', 'Synced', 'Your progress is saved to your account', 2500); T.told = false; T.toldFail = false; }
        else if (handled) { T.fails = 0; T.nextAt = 0; T.kick = false; T.told = false; env.clear(); }
        else { T.fails++; T.nextAt = env.now() + BACK[Math.min(T.fails - 1, BACK.length - 1)];
          if (T.fails >= BACK.length && ++T.capN >= 3) T.stopped = true;   // a push that keeps failing at the slowest step: stop until a new online event or a save
          if (T.fails >= 2 && !T.toldFail && env.onLine()) { T.toldFail = true; T.told = true; env.say('warn', 'Can’t sync yet', 'Saved on this phone. Will keep trying', 5000); } else if (T.told) { /* the wait pill is replaced by the next message or times out */ } }
        env.log('off_sync', { ok: ok ? 1 : 0, h: handled ? 1 : 0, w: why2 || null, n: T.fails, ms: Math.round(env.now() - t0), why });
        T.cyc = null; return { ok, handled };
      })();
      return T.cyc;
    }
    // one look: a match, a guest, a layer that is not ready: nothing happens
    function tick() {
      try {
        const st = eligible();
        if (!env.onLine()) { T.online = false; if (st && !T.shownOff && !env.busy() && !env.hold()) { if (env.say('off', 'Offline', 'Saved on this phone. Syncs when you’re back', 5000) !== false) { T.shownOff = true; T.told = true; } } return; }
        T.online = true;
        if (st && st.base !== T.base) { T.base = st.base; T.since = 0; T.stopped = false; T.capN = 0; }   // a save landed (or another changed it): the clock and the give-up start again
        if (!st || !st.unsent) { T.since = 0; return; }
        if (T.stopped) return;
        if (T.cyc || st.inflight || env.busy()) return;
        const now = env.now(); if (!T.since) T.since = now;
        if (now < T.nextAt) return;
        if (T.kick || now - T.since >= GRACE) run(T.kick ? 'online' : 'watch');   // 20 s of unsent with no push in flight: the normal 2.5 s push did not land
      } catch (e) {}
    }
    function onOffline() { T.online = false; T.ep++; T.shownOff = false; T.fails = 0; T.nextAt = 0; env.after(() => { if (!env.onLine()) tick(); }, FLICKER); }   // a flicker back inside 1.5 s says nothing
    function onOnline() { const was = T.online === false || T.shownOff; T.online = true; T.fails = 0; T.nextAt = 0; T.toldFail = false; T.stopped = false; T.capN = 0;
      env.after(() => { try { if (!env.onLine()) return; const st = eligible();
        if (st && st.unsent) { T.kick = true; T.since = T.since || env.now(); if (!env.busy()) run('online'); }
        else if (T.shownOff && T.told) { T.told = false; env.say('ok', 'Back online', '', 2000); }
        T.shownOff = false; } catch (e) {} }, SETTLE); return was; }
    if (env.win) { env.win.addEventListener('offline', () => { try { onOffline(); } catch (e) {} }); env.win.addEventListener('online', () => { try { onOnline(); } catch (e) {} }); }
    env.every(tick, 5000);
    return { on: true, tick, run, onOffline, onOnline, state: () => ({ online: T.online, ep: T.ep, fails: T.fails, nextAt: T.nextAt, running: !!T.cyc, runs: T.runs, told: T.told, shownOff: T.shownOff }) };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { make, readFlag, BACK, GRACE, FLICKER, SETTLE };
  if (typeof document === 'undefined' || typeof root.addEventListener !== 'function') return;
  if (!readFlag(root.location, root.sessionStorage)) { root.TOPS_OFFLINE = { on: false }; return; }
  if (root.TOPS_OFFLINE) return;   // loaded twice: one set of listeners only

  // ---- the browser side: one small pill, shown only when nothing else owns the screen ----
  let el = null, hideT = 0, watchT = 0;
  // a match (bare S: it is a top-level let in game4.js, never a window property), a match screen, or anything but the hub and the title: no pill
  const hostBusy = () => { try { return (typeof S !== 'undefined' && S && !S.done) || !!(document.body && document.body.classList.contains('lk-match')); } catch (e) { return false; } };
  const holdUp = () => { try { const h = document.getElementById('s4hold'); return !!(h && !h.hidden); } catch (e) { return false; } };   // the "cloud save on hold" bar says its own thing
  const q = sel => { try { return document.querySelector(sel); } catch (e) { return null; } };
  const homeScreen = () => !!(q('#hub:not([hidden])') || q('#title:not([hidden])'));
  const agUp = () => !!document.getElementById('agOff');   // the sign-in banner sits at the same top edge, z 99998
  // under the hub's objective line (first child of .s4hh) when it is on screen, so the pill never covers it
  const topPx = () => { try { const o = q('#rbApp .s4hh > .s4oh'); if (o && o.getClientRects().length) { const r = o.getBoundingClientRect(); if (r.bottom > 0) return Math.round(r.bottom + 6) + 'px'; } } catch (e) {} return 'calc(env(safe-area-inset-top,0px) + 8px)'; };
  const CSS = '#s4off{position:fixed;left:50%;transform:translateX(-50%);z-index:8000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:7px 12px 7px 10px;border-radius:10px;background:rgba(16,24,25,.94);color:#e8efee;border-left:3px solid var(--tk-gold,#F2C14E);font:600 13px/1.25 var(--tk-font-body,system-ui,sans-serif);text-align:left;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4)}' +
    '#s4off[hidden]{display:none}#s4off.ok{border-left-color:var(--tk-green,#47B881)}#s4off.warn{border-left-color:var(--tk-red,#E5584B)}#s4off small{display:block;font-weight:500;font-size:12px;color:#b9c3c1}';
  const ui = {
    say(kind, title, sub, ms) {   // false when nothing was shown, so the caller does not count it as told
      try { if (hostBusy() || holdUp() || agUp() || !homeScreen() || !document.body) return false;
        if (!el) { const sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty); el = document.createElement('div'); el.id = 's4off'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
        el.className = kind === 'ok' || kind === 'warn' ? kind : ''; el.innerHTML = ''; const b = document.createElement('span'); b.textContent = title; el.appendChild(b);
        if (sub) { const s = document.createElement('small'); s.textContent = sub; el.appendChild(s); }
        el.style.top = topPx(); el.hidden = false; clearTimeout(hideT); hideT = setTimeout(ui.clear, ms || 3000);
        clearInterval(watchT); watchT = setInterval(() => { if (hostBusy() || agUp() || holdUp() || !homeScreen()) ui.clear(); }, 300);   // a match, a banner or another screen arriving while it shows: gone
        return true; } catch (e) { return false; }
    },
    clear() { try { clearTimeout(hideT); clearInterval(watchT); if (el) el.hidden = true; } catch (e) {} }
  };
  const real = {
    win: root, onLine: () => root.navigator.onLine !== false, now: () => Date.now(), after: (f, ms) => setTimeout(f, ms), every: (f, ms) => setInterval(f, ms),
    s4: () => root.TOPS_S4SAVE, user: () => { try { return root.NET && root.NET.user; } catch (e) { return null; } }, busy: hostBusy, hold: holdUp,
    say: ui.say, clear: ui.clear, log: (k, d) => { try { root.TOPS_LOG && root.TOPS_LOG.log && root.TOPS_LOG.log(k, d || {}); } catch (e) {} }
  };
  try { root.TOPS_OFFLINE = make(real); } catch (e) { root.TOPS_OFFLINE = { on: false }; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
