/* TOPS S4 CHECKOUT + BED TAG (backlog 41 checkout assistance, backlog 40 scoring bed clarity). DEFAULT ON, kill switch ?checkout=0 (remembered for the tab; ?checkout=1 turns it back on).
   Off = src: the module installs nothing (no timer, no style, no element).
   What already exists and is left alone: the #outshot chips ("Out: T20 . T20 . D12" or "Set up: ..."), the #routes rail of alternative finishes, the visit chips, the landed label.
   The gap: nothing says in words which bed the aim cursor is on (the board shows a dot on a crowded wire), and nothing says what that dart would do to the score.
   What the player sees: on your own turn, while aiming (not busy, no intro, menu shut, no moment up), a small pill under the header :
     "TREBLE 20 . LEAVES 60"   "DOUBLE 16 . FINISHES"   "SINGLE 5 . BUST"   "BULL"   "OUTER BULL"   "OFF THE BOARD"
   The right half only shows with 170 or less left (the finish zone, where the routes rail shows) and never on bull-up, drills or double-in before you are in.
   Presentation only. It READS S.aim, S.p, S.score through the game's own pure helpers scoreAt() and applyDart(); it writes nothing but its own element and never touches throw, release,
   flight, aim, scoring maths, turn order or save/auth. Every read is try/catch. Hidden while .s4py / .s4max moments are up so it never stacks with the payoff overlay. */
(function () {
  'use strict';
  if (window.TOPS_CHECKOUT) return;
  const readFlag = () => { try { const q = new URLSearchParams(location.search).get('checkout'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_checkout', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_checkout'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return true; };
  const on = readFlag() && !!window.TOPS_S4FLAG && typeof scoreAt === 'function' && typeof applyDart === 'function';
  if (!on) { window.TOPS_CHECKOUT = { on: false }; return; }
  let el = null, lastTxt = '', lastCls = '', lastTop = -1;
  const WORD = h => { if (h.label === 'BULL') return 'BULL'; if (h.label === '25') return 'OUTER BULL'; if (h.label === 'MISS') return 'OFF THE BOARD'; return (h.m === 3 ? 'TREBLE ' : h.m === 2 ? 'DOUBLE ' : 'SINGLE ') + h.n; };
  function compute() {
    try {
      if (typeof S === 'undefined' || !S || S.done || S.busy || S.bull || S.drill || S.mateTurn || !S.aim || !S.p) return null;
      const me = S.p[S.cur]; if (!me || me.ai || (S.online && S.cur !== 0)) return null;
      const dg = id => document.getElementById(id);
      if (dg('intro') && dg('intro').classList.contains('show')) return null;
      if (dg('hudTr') && dg('hudTr').classList.contains('open')) return null;
      if (document.hidden || document.querySelector('.s4py,.s4max')) return null;
      const h = scoreAt(S.aim.x, S.aim.y); let txt = WORD(h), cls = h.label === 'MISS' ? 'ck-x' : h.m === 3 ? 'ck-t' : (h.m === 2 ? 'ck-d' : 'ck-s');
      const fin = me.score >= 2 && me.score <= 170 && !(S.din && !me.opened);
      if (fin && h.label !== 'MISS') { const r = applyDart(me.score, h); txt += r.won ? ' · FINISHES' : r.bust ? ' · BUST' : ' · LEAVES ' + r.score; if (r.won) cls += ' ck-w'; else if (r.bust) cls += ' ck-b'; }
      return { txt, cls };
    } catch (e) { return null; }
  }
  /* the strip under the header (the same one the payoff overlay uses). The routes rail sits mid-screen just above the camera frame, so the pill stays well clear of it */
  function topNow() { let t = 48; try { const g = window.TOPS_S4MAX && TOPS_S4MAX.geo && TOPS_S4MAX.geo(); if (g && g.top) t = g.top; } catch (e) {} return Math.round(t + 6); }
  function tick() {
    const c = compute();
    if (!c) { if (el) { el.classList.remove('ck-on'); lastTxt = ''; } return; }
    if (!el) { el = document.createElement('div'); el.id = 's4ck'; el.className = 's4ck'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    if (c.txt !== lastTxt || c.cls !== lastCls) { if (window.TOPS_LOOK) { const k = c.txt.split(' · '); el.textContent = ''; const b = document.createElement('b'); b.textContent = k[0]; el.appendChild(b); if (k[1]) { const i = document.createElement('i'), m = document.createElement('small'); i.textContent = ' · '; m.textContent = k[1]; el.append(i, m); } } else el.textContent = c.txt; el.className = 's4ck ck-on ' + c.cls; lastTxt = c.txt; lastCls = c.cls; } else if (!el.classList.contains('ck-on')) el.classList.add('ck-on');
    const t = topNow(); if (t !== lastTop) { el.style.top = t + 'px'; lastTop = t; }
  }
  setInterval(tick, 140);
  /* 25 Dec: a phone short of time can hold a timer back, and the old words then stood over a new score or a dart in the air. The words now also follow the game's own redraw
     (every score, turn and dart), and go the moment a dart leaves the hand ('tops:feel' throw). Reads only, as before */
  try { if (typeof updateUI === 'function') { const _u = updateUI; updateUI = function () { const r = _u.apply(this, arguments); try { tick(); } catch (e) {} return r; }; } } catch (e) {}
  window.addEventListener('tops:feel', e => { try { if (e.detail && e.detail.kind === 'throw' && el) { el.classList.remove('ck-on'); lastTxt = ''; } } catch (x) {} });
  window.TOPS_CHECKOUT = { on: true, compute, tick };
})();
