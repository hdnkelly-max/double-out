/* TOPS S4 OFFLINE AND RECONNECT (Builder, 14 Dec; backlog 49). ON by default. Kill switch: ?offline=0 (held in sessionStorage tops_offline for that tab
   session only, like tc/s4objhub.js; never localStorage; ?offline=1 turns it back on). Flag off: this file installs nothing (no listener, no timer, no CSS).
   WHAT THE PLAYER SEES (signed in only; a guest has nothing to sync and sees nothing; never during a match, never over the "cloud save on hold" bar):
     - the network drops: after 1.5 s (a flicker says nothing) a small top pill, "Offline. Saved on this phone. Syncs when you are back.", for 5 s.
       Play carries on: matches, the hub and the shop never needed the network, and every change is already on the phone (save.unsent marks it).
     - the network returns with unsent progress: "Back online. Syncing your progress", then "Synced" for 2.5 s. Nothing pending: "Back online" for 2 s.
     - the cloud still can't be reached (online but the call fails, e.g. a captive portal): after the second failed try, once per episode,
       "Can't sync yet. Saved on this phone. Will keep trying." Retries back off (10 s, 30 s, 90 s, then every 5 min); a new online event starts again at once.
   "Synced" is only ever said on a POSITIVE acknowledgement from the save layer, read from TOPS_S4SAVE: this cycle ended with unsent false AND the confirmed
   base number moved forward (push() sets base to the server's new version only when the server answered ok) AND the save content is the same as before the
   cycle (a server copy adopted over this phone changes the content, so a conflict whose local copy could not be written never reads as synced) AND no new
   conflict copy, no sign-in change and no layer state (behind, paused, stopped, conflict). Anything less says nothing, or "Back online / Saved on this phone".
   The pill never sits on the hub header and tab bar, the objective line or any bar fixed to the top or bottom edge: its place is measured (see place()).
   The "told" mark (the player was told about this episode) ends only when the closing line was really shown, or the layer took the episode over; a pill
   suppressed by a match or the cloud-hold bar leaves the closing line owed, shown at the next quiet look, dropped after 2 minutes.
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
  const BACK = [10000, 30000, 90000, 300000], GRACE = 20000, FLICKER = 1500, SETTLE = 1500, WAIT_MAX = 25000, POLL = 400, OWE_MAX = 120000;

  /* env: win (addEventListener), onLine(), now(), after(fn, ms) -> handle, every(fn, ms), s4() -> TOPS_S4SAVE, user() -> NET.user, busy(), say(kind, title, sub, ms) (false = nothing shown), clear(), hold(), fp() -> fingerprint of the save content (null = unknown), log(k, d) */
  function make(env) {
    const T = { online: env.onLine(), ep: 0, shownOff: false, told: false, owe: null, toldFail: false, fails: 0, nextAt: 0, since: 0, kick: false, cyc: null, runs: 0, capN: 0, stopped: false, base: null };
    const s4 = () => { try { return env.s4() || null; } catch (e) { return null; } };
    // the layer's state when a cycle may touch it; null otherwise
    function eligible() {
      try { const s = s4(); if (!s || typeof s.state !== 'function' || typeof s.pull !== 'function') return null; const u = env.user(); if (!u) return null; const st = s.state();
        if (!st || !st.ready || st.uid !== u.id || !st.who || st.who === 'guest' || st.stopped || st.paused || st.behind || st.pendConflict) return null; return st; } catch (e) { return null; }
    }
    const confN = s => { try { return s.conflicts ? s.conflicts().join('|') : ''; } catch (e) { return ''; } };   // the key list, not its length: the layer trims server copies to the newest 5, so a new copy can leave the count unchanged
    const fpr = () => { try { return env.fp ? env.fp() : null; } catch (e) { return null; } };
    // the closing line of an episode. 'told' ends only when it was really shown; a suppressed pill leaves it owed (tick shows it at the next quiet look)
    function close(kind, at, prev) {
      const m = kind === 'ok' ? ['ok', 'Synced', 'Your progress is saved to your account', 2500] : kind === 'phone' ? ['', 'Back online', 'Saved on this phone', 2500] : ['ok', 'Back online', '', 2000];
      if (env.say(m[0], m[1], m[2], m[3]) !== false) { T.owe = null; T.told = false; return true; }
      let cs = null; try { cs = s4() && s4().state(); } catch (e) {}
      T.owe = prev || { kind, at: at || env.now(), base: cs ? cs.base : null, fp: fpr(), uid: cs ? cs.uid : null };   // bound to the account it was owed to return false;
    }
    const sleep = ms => new Promise(r => env.after(r, ms));
    async function run(why) {
      if (T.cyc) return T.cyc;
      const st0 = eligible(); const s = s4(); if (!st0 || !st0.unsent || !env.onLine() || env.busy()) return { skipped: true };
      const gen = s.gen ? s.gen() : 0, c0 = confN(s), t0 = env.now(), base0 = st0.base, fp0 = fpr(); T.runs++;
      T.cyc = (async () => {
        let out = 'fail', why2 = '';   // out: ack (the layer confirmed), handled (the layer owns it), progress (a save landed, more is pending), unknown (nothing pending, nothing confirmed), fail
        try {
          if (T.fails === 0 && (why === 'online' || T.told)) env.say('wait', 'Back online', 'Syncing your progress', 4000);
          await s.pull();
          for (let w = 0; w < WAIT_MAX; w += POLL) { await sleep(w === 0 ? 50 : POLL); const f = s.state(); if (!f.inflight) break; }   // pull may start the push on the next tick; let it end
          const f = s.state(), g2 = s.gen ? s.gen() : 0;
          const adv = typeof f.base === 'number' && (typeof base0 !== 'number' || f.base > base0);   // the confirmed version moved: only a server ok does that
          if (g2 !== gen || !f.ready || f.uid !== st0.uid) { out = 'handled'; why2 = 'gen'; }   // another sign-in owns it now
          else if (confN(s) !== c0) { out = 'handled'; why2 = 'conflict'; }                      // the layer kept a copy and said so itself
          else if (f.behind || f.paused || f.stopped || f.pendConflict) { out = 'handled'; why2 = 'state'; }   // the layer's own bar or message covers it
          else if (f.unsent) { if (adv) { out = 'progress'; why2 = 'more'; } }                  // a newer edit is pending: not synced, not a failure
          else if (adv && fp0 != null && fpr() === fp0) out = 'ack';                             // unsent cleared, the server confirmed, our own content went up
          else if (adv && fp0 != null) { out = 'handled'; why2 = 'content'; }                    // the base moved but the content changed: the server copy replaced this phone's (a conflict), the layer says so itself
          else { out = 'unknown'; why2 = 'noack'; }                                              // unsent cleared with no confirmation we can see: never "Synced"
        } catch (e) { why2 = 'err'; }
        const ok = out === 'ack', handled = out === 'handled';
        if (ok) { T.fails = 0; T.nextAt = 0; T.since = 0; T.kick = false; T.toldFail = false; if (T.told || why === 'online') close('ok'); }
        else if (handled) { T.fails = 0; T.nextAt = 0; T.kick = false; T.told = false; T.owe = null; env.clear(); }
        else if (out === 'progress') { T.owe = null; T.fails = 0; T.nextAt = 0; T.since = 0; T.kick = false; }
        else if (out === 'unknown') { T.owe = null; T.fails = 0; T.nextAt = 0; T.since = 0; T.kick = false; T.toldFail = false; if (T.told || why === 'online') close('phone'); }
        else { T.owe = null; T.fails++; T.nextAt = env.now() + BACK[Math.min(T.fails - 1, BACK.length - 1)];
          if (T.fails >= BACK.length && ++T.capN >= 3) T.stopped = true;   // a push that keeps failing at the slowest step: stop until a new online event or a save
          if (T.fails >= 2 && !T.toldFail && env.onLine()) { if (env.say('warn', 'Can’t sync yet', 'Saved on this phone. Will keep trying', 5000) !== false) { T.toldFail = true; T.told = true; } } }   // told only when it was really shown
        env.log('off_sync', { ok: ok ? 1 : 0, h: handled ? 1 : 0, w: why2 || null, n: T.fails, ms: Math.round(env.now() - t0), why });
        T.cyc = null; return { ok, handled, out };
      })();
      return T.cyc;
    }
    // one look: a match, a guest, a layer that is not ready: nothing happens
    function tick() {
      try {
        const st = eligible();
        if (!env.onLine()) { T.online = false; if (st && !T.shownOff && !env.busy() && !env.hold()) { if (env.say('off', 'Offline', 'Saved on this phone. Syncs when you’re back', 5000) !== false) { T.shownOff = true; T.told = true; } } return; }
        T.online = true;
        if (T.owe) {   // still owed only while it is still true: eligible, nothing unsent, and for "Synced" the same confirmed base and content as when it was owed
          const o = T.owe, valid = st && o.uid != null && st.uid === o.uid && !st.unsent && (o.kind !== 'ok' || (o.fp != null && st.base === o.base && fpr() === o.fp));
          if (env.now() - o.at > OWE_MAX || !valid) { T.owe = null; T.told = false; } else if (!env.busy() && !env.hold() && !T.cyc) close(o.kind, o.at, o); }
        else if (T.told && st && !st.unsent && !T.cyc && !T.shownOff) close('back');   // told "can't sync yet", then the layer's own push landed: say so plainly, no claim
        if (st && st.base !== T.base) { T.base = st.base; T.since = 0; T.stopped = false; T.capN = 0; }   // a save landed (or another changed it): the clock and the give-up start again
        if (!st || !st.unsent) { T.since = 0; return; }
        if (T.stopped) return;
        if (T.cyc || st.inflight || env.busy()) return;
        const now = env.now(); if (!T.since) T.since = now;
        if (now < T.nextAt) return;
        if (T.kick || now - T.since >= GRACE) run(T.kick ? 'online' : 'watch');   // 20 s of unsent with no push in flight: the normal 2.5 s push did not land
      } catch (e) {}
    }
    function onOffline() { T.online = false; T.owe = null; T.ep++; T.shownOff = false; T.fails = 0; T.nextAt = 0; env.after(() => { if (!env.onLine()) tick(); }, FLICKER); }   // a flicker back inside 1.5 s says nothing
    function onOnline() { const was = T.online === false || T.shownOff; T.online = true; T.fails = 0; T.nextAt = 0; T.toldFail = false; T.stopped = false; T.capN = 0;
      env.after(() => { try { if (!env.onLine()) return; const st = eligible();
        if (st && st.unsent) { T.kick = true; T.since = T.since || env.now(); if (!env.busy()) run('online'); }
        else if (T.told && !T.owe) close('back');
        T.shownOff = false; } catch (e) {} }, SETTLE); return was; }
    if (env.win) { env.win.addEventListener('offline', () => { try { onOffline(); } catch (e) {} }); env.win.addEventListener('online', () => { try { onOnline(); } catch (e) {} }); }
    env.every(tick, 5000);
    return { on: true, tick, run, onOffline, onOnline, state: () => ({ online: T.online, ep: T.ep, fails: T.fails, nextAt: T.nextAt, running: !!T.cyc, runs: T.runs, told: T.told, owe: T.owe ? T.owe.kind : null, shownOff: T.shownOff }) };
  }

  /* Where the pill goes (pure, so a test can run it): the topmost spot in the safe area where a w x h pill touches none of the obstacles (rects {l,t,r,b}: the hub
     header with its tab bar, the objective line, any bar fixed to the top or bottom edge), with a 4 px margin; candidates are the top, just under each obstacle and
     just above each obstacle. null = no clear spot: nothing is shown (and so nothing counts as told). */
  function place(o) {
    const M = 4, G = 6, lo = (o.top || 0) + 8, hi = o.vh - (o.bottom || 0) - 8 - o.h, x0 = (o.vw - o.w) / 2, x1 = x0 + o.w, obs = o.obs || [];
    const hit = y => obs.some(r => r.r > x0 - M && r.l < x1 + M && r.b > y - M && r.t < y + o.h + M);
    const c = [lo]; obs.forEach(r => { c.push(r.b + G); c.push(r.t - G - o.h); });
    c.sort((a, b) => a - b);
    for (const y of c) if (y >= lo - 0.5 && y <= hi + 0.5 && !hit(y)) return Math.round(y);
    return null;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { make, place, readFlag, BACK, GRACE, FLICKER, SETTLE };
  if (typeof document === 'undefined' || typeof root.addEventListener !== 'function') return;
  if (!readFlag(root.location, root.sessionStorage)) { root.TOPS_OFFLINE = { on: false }; return; }
  if (root.TOPS_OFFLINE) return;   // loaded twice: one set of listeners only

  // ---- the browser side: one small pill, shown only when nothing else owns the screen ----
  let el = null, hideT = 0, watchT = 0, noSpot = 0;   // noSpot: when the last look found no clear place (no new measuring for 30 s)
  // a match (bare S: it is a top-level let in game4.js, never a window property), a match screen, or anything but the hub and the title: no pill
  const hostBusy = () => { try { return (typeof S !== 'undefined' && S && !S.done) || !!(document.body && document.body.classList.contains('lk-match')); } catch (e) { return false; } };
  const holdUp = () => { try { const h = document.getElementById('s4hold'); return !!(h && !h.hidden); } catch (e) { return false; } };   // the "cloud save on hold" bar says its own thing
  const q = sel => { try { return document.querySelector(sel); } catch (e) { return null; } };
  const homeScreen = () => !!(q('#hub:not([hidden])') || q('#title:not([hidden])'));
  const agUp = () => !!document.getElementById('agOff');   // the sign-in banner sits at the same top edge, z 99998
  const rectOf = e => { try { if (!e || e === el || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return r.width >= 1 && r.height >= 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; } catch (e2) { return null; } };
  const vp = () => ({ w: root.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 0, h: root.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0 });
  // the safe-area insets in px (a hidden probe: env() can only be read through a style)
  const insets = () => { try { const p = document.createElement('div'); p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.appendChild(p);
    const cs = root.getComputedStyle(p), r = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 }; if (p.parentNode) p.parentNode.removeChild(p); return r; } catch (e) { return { top: 0, bottom: 0 }; } };
  // everything the pill must stay off: the hub header (tab bar inside), the objective line, any nav or tab bar, and bars pinned to the top or bottom edge
  const obstacles = () => { const out = [], seen = [], v = vp(), add = e => { if (!e || seen.indexOf(e) >= 0) return; seen.push(e); const r = rectOf(e); if (r && r.b - r.t <= v.h * 0.5) out.push(r); };
    try { ['#hub .hx-head', '#hubTabs', '#rbApp .s4hh > .s4oh', '#s4hold'].forEach(sel => add(q(sel)));
      ['nav', '[role="tablist"]', '[role="navigation"]'].forEach(sel => Array.prototype.forEach.call(document.querySelectorAll(sel), add));
      [document.body, q('#hub'), q('#rbApp')].forEach(par => { if (par && par.children) Array.prototype.forEach.call(par.children, e => { try { const pos = root.getComputedStyle(e).position; if (pos !== 'fixed' && pos !== 'sticky') return; const r = rectOf(e); if (r && (r.t <= 1 || r.b >= v.h - 1)) add(e); } catch (e2) {} }); }); } catch (e) {}
    return out; };
  let geo = null;   // insets once per pill; obstacles at show and at most once more while it is up (not every tick)
  const put = fresh => { try { const sz = el.getBoundingClientRect(), v = vp(); if (fresh || !geo) geo = { ins: insets(), obs: obstacles(), n: 0 }; else if (geo.n < 1 && ++geo.n) geo.obs = obstacles();
    const y = place({ w: sz.width || 300, h: sz.height || 44, vw: v.w, vh: v.h, top: geo.ins.top, bottom: geo.ins.bottom, obs: geo.obs });
    if (y == null) return false; el.style.top = y + 'px'; return true; } catch (e) { return false; } };
  const CSS = '#s4off{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:8000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:7px 12px 7px 10px;border-radius:10px;background:rgba(16,24,25,.94);color:#e8efee;border-left:3px solid var(--tk-gold,#F2C14E);font:600 13px/1.25 var(--tk-font-body,system-ui,sans-serif);text-align:left;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4)}' +
    '#s4off[hidden]{display:none}#s4off.ok{border-left-color:var(--tk-green,#47B881)}#s4off.warn{border-left-color:var(--tk-red,#E5584B)}#s4off small{display:block;font-weight:500;font-size:12px;color:#b9c3c1}';
  const ui = {
    say(kind, title, sub, ms) {   // false when nothing was shown, so the caller does not count it as told
      try { if (hostBusy() || holdUp() || agUp() || !homeScreen() || !document.body) return false;
        if (noSpot && Date.now() - noSpot < 30000) return false;
        if (!el) { const sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty); el = document.createElement('div'); el.id = 's4off'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
        el.className = kind === 'ok' || kind === 'warn' ? kind : ''; el.innerHTML = ''; const b = document.createElement('span'); b.textContent = title; el.appendChild(b);
        if (sub) { const s = document.createElement('small'); s.textContent = sub; el.appendChild(s); }
        el.style.visibility = 'hidden'; el.hidden = false; const fits = put(true); el.style.visibility = ''; if (!fits) { el.hidden = true; noSpot = Date.now(); return false; } noSpot = 0;   // measured, then placed clear of the header, tab bar and any edge bar; no clear spot: not shown
        clearTimeout(hideT); hideT = setTimeout(ui.clear, ms || 3000);
        clearInterval(watchT); watchT = setInterval(() => { if (hostBusy() || agUp() || holdUp() || !homeScreen()) ui.clear(); else if (!put()) el.hidden = true; else el.hidden = false; }, 300);   // a match, a banner or another screen arriving while it shows: gone
        return true; } catch (e) { return false; }
    },
    clear() { try { clearTimeout(hideT); clearInterval(watchT); if (el) el.hidden = true; } catch (e) {} }
  };
  const real = {
    win: root, onLine: () => root.navigator.onLine !== false, now: () => Date.now(), after: (f, ms) => setTimeout(f, ms), every: (f, ms) => setInterval(f, ms),
    s4: () => root.TOPS_S4SAVE, user: () => { try { return root.NET && root.NET.user; } catch (e) { return null; } }, busy: hostBusy, hold: holdUp,
    say: ui.say, clear: ui.clear, fp: () => { try { const h = root.TOPS_S4SAVE && root.TOPS_S4SAVE._hash; return typeof h === 'function' && typeof save !== 'undefined' && save ? h(save) : null; } catch (e) { return null; } }, log: (k, d) => { try { root.TOPS_LOG && root.TOPS_LOG.log && root.TOPS_LOG.log(k, d || {}); } catch (e) {} }
  };
  try { root.TOPS_OFFLINE = make(real); } catch (e) { root.TOPS_OFFLINE = { on: false }; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
