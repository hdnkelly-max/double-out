/* TOPS Experience (doc 141): "Keep your career safe". A guest's career lives only on this phone, so after their first finished night the hub
   offers a sign in, once, quiet and never in the way: not over a match, walk-on, result or level-up; Not now (or a tap outside) always works.
   Shown after night 1, then after the next finished night, then 3 nights later, then never again (save.guestNudge {n, last}). A one-line pill
   sits on the hub while the career is a guest one. Never for a signed-in player. Sign in calls the title's own login card. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const guest = () => { try { return !(window.TOPS_AUTH && TOPS_AUTH.user && TOPS_AUTH.user()) && !(save && (save.uid || (save.cloudUser && save.cloudUser.id))); } catch (e) { return false; } };
  const nights = () => { try { const c = career(); return c && c.circuit && c.circuit.history ? c.circuit.history.length : 0; } catch (e) { return 0; } };
  const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const hubUp = () => { const a = $('rbApp'), go = $('c3Go'), r = $('result'), t = $('title'); return !!(vis(a) && vis(go) && !(r && !r.hidden) && !(t && !t.hidden) && !$('s4Lvl') && !$('s4intro') && !document.querySelector('.s4rs.on,#s4Keep,#login:not([hidden])') && !/\blk-match\b/.test(document.body.className)); };
  const nudge = () => { try { const g = save.guestNudge; return g && typeof g === 'object' ? g : { n: 0, last: 0 }; } catch (e) { return { n: 0, last: 0 }; } };
  const due = () => { const g = nudge(), len = nights(); if (g.n >= 3 || len < 1) return false; return g.n === 0 ? true : len >= (g.last || 0) + (g.n === 1 ? 1 : 3); };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  let stable = 0;
  function close(shown) { const el = $('s4Keep'); if (!el) return; el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 220); if (shown) { try { const g = nudge(); save.guestNudge = { n: g.n + 1, last: nights() }; persist(); } catch (e) {} } }
  function signIn() { try { if (typeof showLogin === 'function') showLogin(); else { const b = $('tlIn') || $('btnGoogle'); b && b.click(); } } catch (e) {} }
  function card() {
    const el = document.createElement('div'); el.id = 's4Keep'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Keep your career safe');
    el.innerHTML = '<div class="kc"><h3>Keep your career safe</h3><p>Your career only lives on this phone right now. Sign in and it saves to your account, so a phone change or a cleared browser can’t lose it.</p><button type="button" class="kp">Sign in to save</button><button type="button" class="kn">Not now</button></div>';
    el.addEventListener('click', (ev) => { if (ev.target === el) { LOG('keep_nudge', { a: 'outside', n: nights() }); close(true); } });
    el.querySelector('.kn').onclick = () => { LOG('keep_nudge', { a: 'not_now', n: nights() }); close(true); };
    el.querySelector('.kp').onclick = () => { LOG('keep_nudge', { a: 'sign_in', n: nights() }); close(true); signIn(); };
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); LOG('keep_nudge', { a: 'shown', n: nights() });
  }
  function pill(on) {
    let p = $('s4KeepPill');
    if (!on) { if (p) p.classList.remove('on'); return; }
    if (!p) { p = document.createElement('button'); p.id = 's4KeepPill'; p.type = 'button'; p.innerHTML = 'Career not backed up.<b>Sign in to save it</b>'; p.onclick = () => { LOG('keep_pill', {}); signIn(); }; document.body.appendChild(p); }
    const hb = [...document.querySelectorAll('#rbApp button')].find((b) => /^home$/i.test((b.textContent || '').trim())), tb = hb && hb.parentElement, top = tb ? tb.getBoundingClientRect().top : innerHeight - 70;
    p.style.top = 'auto'; p.style.bottom = Math.max(8, Math.round(innerHeight - top + 4)) + 'px'; p.classList.add('on');   /* rides just above the tab bar, clear of the room hotspots */
  }
  setInterval(() => { try {
    const up = hubUp(), g = guest() && nights() >= 1;
    pill(g && up && innerHeight >= 700);   /* on a short phone it would sit on View Circuit: the card alone carries it there */
    if (!g) { stable = 0; return; }
    stable = up ? stable + 1 : 0;
    if (stable >= 2 && due() && !$('s4Keep')) card();   /* the hub has to stay up 2 s first */
  } catch (e) {} }, 1000);
  window.TOPS_KEEP = { due, nights, guest, card, close, nudge };
})();
