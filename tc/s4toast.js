/* S4 MICRO TOAST (Experience, exp-rw-toast; reward hierarchy slice 4, claude/experience/reward-hierarchy-draft-8dec.md). Behind ?s4=1.
   Micro tier of Director doc 26: a corner toast, 0.6 to 0.9 s, never blocks input, never joins the celebration queue, max two on screen.
   Your own 100+ visit that is not a checkout (the 180 and checkouts are Engine's Medium moments in s4max.js, left alone).
   TOPS_TOAST.show(label, value) is the one entry point so level rewards (cash, flight) can use it later.
   Visual only: wraps achVisit after it has run; scores, saves and throws untouched. Reduced motion: no slide, same text. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search); return q.get('s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  const MAX = 2, MS = 1500;
  let host = null;
  const ensure = () => {
    if (host && host.isConnected) return host;
    host = document.createElement('div'); host.id = 's4Toasts'; host.setAttribute('aria-live', 'polite'); host.style.pointerEvents = 'none';
    document.body.appendChild(host); return host;
  };
  /* ?rwdir=1: the toast asks the reward director (doc 143 step 1) and runs for the Micro tier's own length (0.6 to 0.9 s), on Director's micro_toast art */
  const draw = (label, value, ms, evictFn) => {
    const h = ensure();
    while (h.children.length >= MAX) h.firstChild.remove();
    const t = document.createElement('div'); t.className = 's4tt' + (ms < MS ? ' rwd' : '');
    const l = document.createElement('span'); l.className = 'l'; l.textContent = String(label || '');
    const v = document.createElement('b'); v.className = 'v'; v.textContent = value == null ? '' : String(value);
    t.append(l, v); h.appendChild(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 220); };
    setTimeout(kill, ms); if (evictFn) evictFn(() => { try { t.remove(); } catch (e) {} });
    return t;
  };
  const show = (label, value) => {
    try { const D = window.TOPS_RWDIR; if (D && D.live()) { const hd = D.request({ kind: 'visit100' }); if (hd.live) { let el = null; hd.onStart((m) => { el = draw(label, value, Math.max(600, Math.min(900, m.durationMs)), (f) => hd.onEvict(f)); setTimeout(() => hd.end(), Math.max(600, Math.min(900, m.durationMs))); }); return el; } } } catch (e) {}
    const h = ensure();
    while (h.children.length >= MAX) h.firstChild.remove();
    const t = document.createElement('div'); t.className = 's4tt';
    const l = document.createElement('span'); l.className = 'l'; l.textContent = String(label || '');
    const v = document.createElement('b'); v.className = 'v'; v.textContent = value == null ? '' : String(value);
    t.append(l, v); h.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, MS);
    return t;
  };
  window.TOPS_TOAST = { show };
  if (typeof achVisit !== 'function') return;
  const _av = achVisit;
  window.achVisit = achVisit = function (tc, R, vs0) {
    const r = _av.apply(this, arguments);
    try {
      if (typeof S !== 'undefined' && S && !S.drill && !S.practice && tc === 0 && R && !R.bust && !R.won) {
        const me = S.p[0], tot = R.tot | 0;
        if (me && !me.ai && !me.remote && tot >= 100 && tot < 180) show(tot >= 140 ? 'Heavy visit' : 'Ton visit', tot);
      }
    } catch (e) {}
    return r;
  };
})();
