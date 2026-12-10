/* TOPS Experience (doc 141): "Keep your career safe". A guest's career lives only on this phone, so after their first finished night the hub
   offers a sign in, once, quiet and never in the way: not over a match, walk-on, result or level-up; Not now (or a tap outside) always works.
   Shown after night 1, then after the next finished night, then 3 nights later, then never again (save.guestNudge {n, last}). A one-line pill
   sits on the hub while the career is a guest one. Never for a signed-in player. Sign in calls the title's own login card. */
(function () {
  'use strict';
  /* OFF BY DEFAULT (Producer 10 Dec): the live phone stays exactly as it is until this is turned on. ?s4keep=1 (or localStorage tops_s4_keep=1, or window.TOPS_S4KEEP_ON) turns it on, ?s4keep=0 turns it off again. */
  const ON = (() => { try { const q = new URLSearchParams(location.search).get('s4keep'); if (q === '1' || q === '0') localStorage.setItem('tops_s4_keep', q); return window.TOPS_S4KEEP_ON === true || localStorage.getItem('tops_s4_keep') === '1'; } catch (e) { return window.TOPS_S4KEEP_ON === true; } })();
  if (!ON) return;
  try { document.documentElement.classList.add('s4keep-on'); } catch (e) {}
  const $ = (id) => document.getElementById(id);
  const guest = () => { try { return !(window.TOPS_AUTH && TOPS_AUTH.user && TOPS_AUTH.user()) && !(save && (save.uid || (save.cloudUser && save.cloudUser.id))); } catch (e) { return false; } };
  const SN = () => window.TOPS_SAVENUDGE;   /* Career's model (tc/s4savenudge.js, spec 141): 3, +3, +10 matches then stop, max 3 cards */
  const matches = () => { try { const c = career(); return ((c && c.wins) || 0) + ((c && c.losses) || 0); } catch (e) { return 0; } };
  const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const OVERLAYS = '#s4Lvl,#s4Intro,#s4intro,#s4Keep,#s4Rw,#s4mom,#s4hold,#s4tcw,#s4tc,.s4rs.on,#login:not([hidden]),.tc-sheet:not(.out),.s4pk,.s4ro,#s3V3New,[role="dialog"]:not(#s4Keep)';
  /* known overlays by selector, plus any full-width fixed layer a later screen adds (a toast strip is not one: it is short and ignores taps) */
  function blocking() { try {
    if (document.querySelector(OVERLAYS) || vis($('msg'))) return true;   /* #msg: the phone-message screen (the guest-kept note, Jonno's questions) */
    for (const e of document.body.children) { if (!e.id || e.id === 'rbApp' || e.id === 's4Keep' || e.id === 's4KeepPill' || e.tagName === 'CANVAS' || e.tagName === 'SCRIPT') continue;
      const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05 || cs.pointerEvents === 'none') continue;
      const r = e.getBoundingClientRect(); if (r.width >= innerWidth * .85 && r.height >= innerHeight * .5 && +cs.zIndex >= 50) return true; }
  } catch (e) {} return false; }
  const ctx = () => { let nightOver = false, cid = null; try { const c = career(); nightOver = !(c && c.circuit && c.circuit.live); cid = c && (c.created || c.cid || c.id) ? String(c.created || c.cid || c.id).replace(/[^A-Za-z0-9_:.-]/g, '').slice(0, 40) || null : null; } catch (e) {}
    const r = $('result'), t = $('title'), up = vis($('rbApp')) && vis($('c3Go')) && !(r && !r.hidden) && !(t && !t.hidden);
    const over = blocking();   /* any open overlay counts: the pill and card never stack on it (Cards sheets, level-up, rewards, rollover and guest-kept notice, purchase confirms, the partner picker, rank screens, login) */
    return { guest: guest(), nightOver, matches: matches(), cid, screen: up ? 'hub' : 'other', inMatch: /\blk-match\b/.test(document.body.className), overlay: over }; };
  const st = () => { try { return SN().restore(save.guestNudge); } catch (e) { return null; } };
  const put = (ev) => { try { save.guestNudge = SN().record(save.guestNudge, Object.assign({ matches: matches() }, ev)); persist(); } catch (e) {} };
  const decide = () => { try { return SN() ? SN().decide(save.guestNudge, ctx()) : { card: false, pill: false }; } catch (e) { return { card: false, pill: false }; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  let stable = 0;
  function close(ev) { const el = $('s4Keep'); if (!el) return; el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 220); if (ev) put(ev); }
  function signIn() { try { if (typeof showLogin === 'function') showLogin(); else { const b = $('tlIn') || $('btnGoogle'); b && b.click(); } } catch (e) {} }
  function card() {
    if (!decide().card || $('s4Keep')) { stable = 0; return; }   /* recheck right before showing: the 2 s wait can end on a booking, a purchase, a sign-in or another overlay */
    put({ type: 'shown', cid: ctx().cid });   /* recorded the moment it appears, so a reload or crash can't bring it back early */
    const el = document.createElement('div'); el.id = 's4Keep'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Keep your career safe');
    el.innerHTML = '<div class="kc"><h3>Keep your career safe</h3><p>Your career only lives on this phone right now. Sign in and it saves to your account, so a phone change or a cleared browser can’t lose it.</p><button type="button" class="kp">Sign in to save</button><button type="button" class="kn">Not now</button>' + (true ? '<button type="button" class="kd">Don\u2019t remind me again</button>' : '') + '</div>';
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
    p.classList.toggle('sm', !!short);   /* short phones: a one-line text pill, muted */
    /* the pill's whole tap area (its own height plus the invisible padding) must touch no other control: header, room hotspots, Book, Throw, View Circuit, tabs.
       Candidates in order; the first one with a free tap area wins; none free = no pill this tick (the card at its match thresholds still shows). */
    const pad = short ? 8 : 4, h = short ? 28 : 36, hit = h + 2 * pad, ctl = [...document.querySelectorAll('#rbApp button, #rbApp .s4hh-hit, #rbApp a')].filter((x) => x.offsetParent !== null && x.id !== 's4KeepPill').map((x) => x.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0);
    const free = (t) => ctl.every((q) => !(q.top < t + hit && q.bottom > t));   // tap-area top t (CSS px from the top), full width of the pill is treated as the row
    const cands = [];
    const tabTop = Math.round(top);
    // 1 the free gap just above the tab bar, centred between the lowest control above it and the tab bar
    const above = ctl.filter((q) => q.bottom <= tabTop + 1).reduce((m, q) => Math.max(m, q.bottom), 0);
    if (tabTop - above >= hit) cands.push(Math.round((above + tabTop - hit) / 2));
    // 2 the strip under the header (short phones)
    if (short && hb2 > 0) cands.push(hb2 + 2 - pad);
    // 3 on tall phones the original spot, hugging the tab bar
    if (!short) cands.push(tabTop - hit - 2);
    const t = cands.find(free);
    if (t == null) { p.classList.remove('on'); return; }
    p.style.bottom = 'auto'; p.style.top = (t + pad) + 'px'; p.classList.add('on');
  }
  setInterval(() => { try {
    const d = decide();
    pill(d.pill);
    if (!d.card) { stable = 0; return; }
    stable++;
    if (stable >= 2 && !$('s4Keep')) card();   /* the hub has to stay up 2 s first */
  } catch (e) {} }, 1000);
  /* a resize or a turn of the phone moves the header, room and tab bar: place the pill again on the new layout (after the layout settles) */
  let rz = 0; const relayout = () => { clearTimeout(rz); rz = setTimeout(() => { try { pill(decide().pill); } catch (e) {} }, 250); };
  window.addEventListener('resize', relayout); window.addEventListener('orientationchange', relayout);
  window.TOPS_KEEP = { decide, ctx, guest, card, close, matches };
})();
