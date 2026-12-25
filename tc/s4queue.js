/* S4 NOTICE QUEUE (backlog 60, reward queue discipline). DEFAULT ON, kill switch ?queue=0 (remembered for the tab; ?queue=1 turns it back on).
   Off = src: the module installs nothing (no observer, no timer).
   The result chain already runs money, NEW BEST, RIVAL BEATEN and the level card one after another (each waits for the one before). What was not in a
   queue: the corner notices that fire at the same moment as those and as each other. A trophy ("Title won"), an achievement or tier toast, a 100+ visit
   toast and a sponsor note each have their own host and timer, so after a match two of them could show together, and any of them could draw on top of the
   level card, a sponsor parcel, a promotion sheet, a message chat or the "keep your career safe" card.
   This module is one lane for those notices: ONE on screen at a time, a short gap (350 ms) after each, and while a full-screen moment is up they wait
   behind it. Nothing is dropped: a held notice is shown, in the order it arrived, once the lane and the screen are clear (a safety cap of 45 s per notice
   so a stuck overlay can never hide one for good). Notices never block a tap, so nothing here delays the player getting back to the hub.
   Presentation order only: it moves DOM nodes that other code has already drawn. It reads no save and writes none; money, XP, trophies and rewards are untouched.
   A held notice is re-drawn from a copy of its markup, so its own fade timers can't cut the second showing short.
   Not touched: the level card, prize count-up, NEW BEST and RIVAL BEATEN (already chained), and the ?rwdir=1 reward director (when that is on, this stays out of its way). */
(function (root) {
  'use strict';
  const QUEUE_DEFAULT_ON = true;   // <<< the one line a release flips. ?queue=1 / ?queue=0 in the page still override it for a test
  const GAP = 350, MAXHOLD = 45000, TICK = 120;
  // kind -> how long it stays (ms) and how long it fades after
  const KINDS = { ach: { life: 2800, fade: 400, cls: 'ach-t' }, tt: { life: 1500, fade: 220, cls: 's4tt' }, note: { life: 4200, fade: 0, cls: 's4sp-note' } };
  const kindOf = n => n && n.classList ? (n.classList.contains('ach-t') ? 'ach' : n.classList.contains('s4tt') ? 'tt' : n.classList.contains('s4sp-note') ? 'note' : null) : null;

  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('queue'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_queue', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_queue'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return QUEUE_DEFAULT_ON; };
  const rwdirOn = () => { try { return new URLSearchParams(root.location.search).get('rwdir') === '1'; } catch (e) { return false; } };
  if (typeof document === 'undefined' || !readFlag() || rwdirOn()) { root.TOPS_QUEUE = { on: false }; return; }

  const now = () => (root.performance && performance.now) ? performance.now() : Date.now();
  const $ = id => document.getElementById(id);
  const vis = e => !!(e && e.getClientRects && e.getClientRects().length);
  // a full-screen moment is up: notices wait behind it
  const majorUp = () => {
    try {
      if (['s4Lvl', 's4spParcel', 's4spSheet', 's4spReveal', 's4Keep'].some(i => vis($(i)))) return true;   /* a card that is mounted but hidden (display none or hidden) holds nothing back */
      if (root.TOPS_SPINE_UI && TOPS_SPINE_UI.titleNight && TOPS_SPINE_UI.titleNight()) return true;   /* the World title: nothing slides over the page, the level, the cards or the reel */
      if (vis($('s5c'))) return true;   /* S5: the career reel, a season wrap or a rival card */
      if (vis(document.querySelector('.s5promo')) || vis(document.querySelector('.s4m-maj'))) return true;
      if (vis(document.querySelector('.s4py'))) return true;   /* the 180 tail / winning-double stamp (tc/s4payoff.js) is a full-screen moment: notices wait behind it */
      const m = $('msg'); if (m && !m.hidden) return true;
      if (root.TOPS_S4CASH && TOPS_S4CASH.active()) return true;
      if (root.TOPS_S4BEST && TOPS_S4BEST.active()) return true;
      if (root.TOPS_S4RIVAL && TOPS_S4RIVAL.active()) return true;
    } catch (e) {}
    return false;
  };
  const q = [];   // held notices: { k, n, parent, t0 }
  let cur = null, iv = null, passed = 0, held = 0;   // cur: { n, end } the notice the lane is showing
  const laneBusy = () => !!(cur && cur.n.isConnected && now() < cur.end + GAP);
  const hostFor = (k, p) => {
    if (p && p.isConnected) return p;
    if (k === 'note') return document.body;
    const id = k === 'ach' ? 'achToasts' : 's4Toasts'; let h = $(id);
    if (!h) { h = document.createElement('div'); h.id = id; if (k === 'ach') h.className = 'ach-toasts'; else { h.setAttribute('aria-live', 'polite'); h.style.pointerEvents = 'none'; } document.body.appendChild(h); }
    return h;
  };
  function show(item) {
    const K = KINDS[item.k], c = item.n.cloneNode(true); c.classList.remove('out'); c.dataset.qd = '1';
    hostFor(item.k, item.parent).appendChild(c);
    cur = { n: c, end: now() + K.life + K.fade }; passed++;
    if (item.k === 'ach' || item.k === 'tt') setTimeout(() => { c.classList.add('out'); setTimeout(() => c.remove(), K.fade); }, K.life); else setTimeout(() => c.remove(), K.life);
  }
  function tick() {
    if (!q.length) { clearInterval(iv); iv = null; return; }
    if (laneBusy()) return;
    const it = q[0]; if (majorUp() && now() - it.t0 < MAXHOLD) return;
    q.shift(); show(it);
  }
  function hold(n, k) { const p = n.parentNode; n.remove(); q.push({ k, n, parent: p, t0: now() }); held++; if (!iv) iv = setInterval(tick, TICK); }
  function seen(n) {
    const k = kindOf(n); if (!k || !n.isConnected || n.dataset.qd) return;
    if (k === 'ach' && root.TOPS_MOM && /title won/i.test(n.textContent || '')) return;   /* the moments module turns this toast into its own trophy moment: leave it to that */
    if (q.length || laneBusy() || majorUp()) { hold(n, k); return; }
    cur = { n, end: now() + KINDS[k].life + KINDS[k].fade }; passed++;
  }
  const start = () => {
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) seen(n); }))).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  root.TOPS_QUEUE = { on: true, GAP, pending: () => q.length, stats: () => ({ passed, held, pending: q.length }), majorUp, kindOf };
})(typeof window !== 'undefined' ? window : this);
