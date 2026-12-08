/* TOPS Experience (doc 141): "Keep your career safe". A guest's career lives only on this phone, so after their first finished night the hub
   offers a sign in, once, quiet and never in the way: not over a match, walk-on, result or level-up; Not now (or a tap outside) always works.
   Shown after night 1, then after the next finished night, then 3 nights later, then never again (save.guestNudge {n, last}). A one-line pill
   sits on the hub while the career is a guest one. Never for a signed-in player. Sign in calls the title's own login card. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const guest = () => { try { return !(window.TOPS_AUTH && TOPS_AUTH.user && TOPS_AUTH.user()) && !(save && (save.uid || (save.cloudUser && save.cloudUser.id))); } catch (e) { return false; } };
  const SN = () => window.TOPS_SAVENUDGE;   /* Career's model (tc/s4savenudge.js, spec 141): 3, +3, +10 matches then stop, max 3 cards */
  const matches = () => { try { const c = career(); return ((c && c.wins) || 0) + ((c && c.losses) || 0); } catch (e) { return 0; } };
  const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const ctx = () => { let nightOver = false, cid = null; try { const c = career(); nightOver = !(c && c.circuit && c.circuit.live); cid = c && (c.created || c.cid || c.id) ? String(c.created || c.cid || c.id).replace(/[^A-Za-z0-9_:.-]/g, '').slice(0, 40) || null : null; } catch (e) {}
    const r = $('result'), t = $('title'), up = vis($('rbApp')) && vis($('c3Go')) && !(r && !r.hidden) && !(t && !t.hidden);
    const over = !!($('s4Lvl') || $('s4intro') || $('s4Keep') || document.querySelector('.s4rs.on,#login:not([hidden]),.tc-sheet:not(.out),#s4tcw,#s4tc'));   /* any open Cards sheet (welcome, intro, picks) counts: the pill and card never stack on it */
    return { guest: guest(), nightOver, matches: matches(), cid, screen: up ? 'hub' : 'other', inMatch: /\blk-match\b/.test(document.body.className), overlay: over }; };
  const st = () => { try { return SN().restore(save.guestNudge); } catch (e) { return null; } };
  const put = (ev) => { try { save.guestNudge = SN().record(save.guestNudge, Object.assign({ matches: matches() }, ev)); persist(); } catch (e) {} };
  const decide = () => { try { return SN() ? SN().decide(save.guestNudge, ctx()) : { card: false, pill: false }; } catch (e) { return { card: false, pill: false }; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  let stable = 0;
  function close(ev) { const el = $('s4Keep'); if (!el) return; el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 220); if (ev) put(ev); }
  function signIn() { try { if (typeof showLogin === 'function') showLogin(); else { const b = $('tlIn') || $('btnGoogle'); b && b.click(); } } catch (e) {} }
  function card() {
    put({ type: 'shown', cid: ctx().cid });   /* recorded the moment it appears, so a reload or crash can't bring it back early */
    const again = (st() || {}).n >= 2;
    const el = document.createElement('div'); el.id = 's4Keep'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Keep your career safe');
    el.innerHTML = '<div class="kc"><h3>Keep your career safe</h3><p>Your career only lives on this phone right now. Sign in and it saves to your account, so a phone change or a cleared browser can’t lose it.</p><button type="button" class="kp">Sign in to save</button><button type="button" class="kn">Not now</button>' + (again ? '<button type="button" class="kd">Don\u2019t remind me again</button>' : '') + '</div>';
    el.addEventListener('click', (ev) => { if (ev.target === el) { LOG('keep_nudge', { a: 'outside' }); close({ type: 'notNow' }); } });
    el.querySelector('.kn').onclick = () => { LOG('keep_nudge', { a: 'not_now' }); close({ type: 'notNow' }); };
    const kd = el.querySelector('.kd'); if (kd) kd.onclick = () => { LOG('keep_nudge', { a: 'dont_ask' }); close({ type: 'dontAsk' }); };
    el.querySelector('.kp').onclick = () => { LOG('keep_nudge', { a: 'sign_in' }); close({ type: 'signInTapped' }); signIn(); };
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); LOG('keep_nudge', { a: 'shown', m: matches() });
  }
  function pill(on) {
    let p = $('s4KeepPill');
    if (!on) { if (p) p.classList.remove('on'); return; }
    if (!p) { p = document.createElement('button'); p.id = 's4KeepPill'; p.type = 'button'; p.innerHTML = 'Career not backed up.<b>Sign in to save it</b>'; p.onclick = () => { LOG('keep_pill', {}); signIn(); }; document.body.appendChild(p); }
    const hb = [...document.querySelectorAll('#rbApp button')].find((b) => /^home$/i.test((b.textContent || '').trim())), tb = hb && hb.parentElement, top = tb ? tb.getBoundingClientRect().top : innerHeight - 70;
    const short = innerHeight < 700, hd = short && (document.getElementById('rbBank') || document.getElementById('rbMe')), hb2 = hd ? Math.round(hd.getBoundingClientRect().bottom) : 0;
    p.classList.toggle('sm', !!short);   /* short phones: a one-line text pill in the empty strip under the header, clear of View Circuit and the room hotspots */
    if (short && hb2 > 0) { p.style.bottom = 'auto'; p.style.top = (hb2 + 2) + 'px'; p.classList.add('on'); return; }
    p.style.top = 'auto'; p.style.bottom = Math.max(8, Math.round(innerHeight - top + 4)) + 'px'; p.classList.add('on');   /* rides just above the tab bar, clear of the room hotspots */
  }
  setInterval(() => { try {
    const d = decide();
    pill(d.pill);
    if (!d.card) { stable = 0; return; }
    stable++;
    if (stable >= 2 && !$('s4Keep')) card();   /* the hub has to stay up 2 s first */
  } catch (e) {} }, 1000);
  window.TOPS_KEEP = { decide, ctx, guest, card, close, matches };
})();
