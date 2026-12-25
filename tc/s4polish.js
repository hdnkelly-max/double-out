/* S4 polish (Experience builds, exp-s4-polish): the design-QA punch list fixes that sit on top of Engine's screens, behind ?s4=1.
   Looks only: no data, flow or handler changes. Everything here is additive CSS or text on the game's own elements.
   Town door cards (Tūī Downs, inside #s4Town's shadow root):
     #5  Bebas for card titles and tile titles (the S4 type), Inter subs
     #6  the dairy gets a header (its own facade from the town art) and loses the redundant OK
     #7  a lone tile spans the row instead of leaving a dead half (Kauri Arms, dairy, RSA)
     #8  the home card says when there's more below (fade + More), ladder labels readable
     #12 the locked RSA reads as a goal, not an error: 'Members only. Reach the Club and you're in.' + a points bar
     #16 TAB tiles stop wrapping at 360 (follows from #5) */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const asset = u => { try { return typeof window.TOPS_ASSET === 'function' ? window.TOPS_ASSET(u) : u; } catch (e) { return u; } };
  const DAIRY = '__S4P_DAIRY__';   /* build.js inlines tc/polish/v_dairy.jpg (the dairy facade from Director's town art) */

  const TOWN_CSS = `
  .vart .nm{font:400 40px/.9 'Bebas Neue','Barlow Condensed',Impact,sans-serif!important;font-style:normal!important;letter-spacing:.02em;text-shadow:0 2px 14px rgba(0,0,0,.55)}
  .hint2 .nm{font:400 38px/.9 'Bebas Neue','Barlow Condensed',Impact,sans-serif!important;font-style:normal!important;letter-spacing:.02em}
  .hsec h4{font:400 26px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif!important;letter-spacing:.04em}
  .act b{font:400 21px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif!important;letter-spacing:.04em}
  .act.main b{font-size:25px!important}
  .act small{font:600 11.5px/1.3 Inter,system-ui,sans-serif!important}
  .act br{display:none}
  .act > span:not(.ai){display:flex;flex-direction:column;gap:3px;min-width:0}
  .act.s4p-wide{grid-column:1/-1;flex-direction:row;align-items:center;min-height:64px;gap:12px}
  .act.s4p-wide::after{content:'›';margin-left:auto;font:400 22px/1 Inter,system-ui,sans-serif;color:#8f8d88}
  .vb > button.gh.s4p-ok{display:none}
  .vart.s4p-dairy{background-position:center 30%}
  .hl span{font-size:10.5px!important;line-height:1.1}
  .hl small{font-size:10.5px!important}
  #card.s4p-more::after{content:'More  ↓';position:sticky;bottom:10px;display:block;width:max-content;margin:-32px auto 0;padding:9px 15px;border-radius:999px;
    font:800 11px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#14151a;pointer-events:none;
    background:#f4f1ea;box-shadow:0 0 0 6px rgba(20,21,26,.55),0 8px 22px rgba(0,0,0,.6)}
  .s4p-lock{display:flex;flex-direction:column;gap:8px}
  .s4p-lock b{font:400 24px/1 'Bebas Neue','Barlow Condensed',Impact,sans-serif;letter-spacing:.04em;color:#f4f1ea}
  .s4p-lock p{margin:0;font:600 14px/1.35 Inter,system-ui,sans-serif;color:#dcd9d2}
  .s4p-bar{height:6px;border-radius:3px;background:#2a2c33;overflow:hidden}.s4p-bar i{display:block;height:100%;background:#e1262d;border-radius:3px}
  .s4p-barl{display:flex;justify-content:space-between;font:700 11px/1 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#a9a7a2}
  .s4p-barl span:last-child{color:#f4f1ea}
  `;

  function shapeCard(card) {
    if (!card || !card.firstElementChild) return;
    // #7: a lone tile spans the row
    card.querySelectorAll('.acts').forEach(a => { const t = [...a.children].filter(x => x.classList.contains('act') && !x.classList.contains('main')); t.forEach(x => x.classList.toggle('s4p-wide', t.length === 1)); });
    // #6: an OK under a card that already has its ✕
    if (card.querySelector('.x[data-a="close"]')) card.querySelectorAll('.vb > button.gh[data-a="close"]').forEach(b => { if (/^\s*ok\s*$/i.test(b.textContent)) b.classList.add('s4p-ok'); });
    // #6: the dairy header
    const vl = card.querySelector('.vb > .vl');
    if (vl && /^The dairy\./.test(vl.textContent) && !card.querySelector('.vart')) {
      const vb = card.querySelector('.vb'); vb.style.paddingTop = ''; vb.insertAdjacentHTML('beforebegin', `<div class="vart s4p-dairy" style="background-image:url(${DAIRY})"><span class="ch g">Open</span><span class="nm">The dairy</span></div>`);
      vl.textContent = 'Pies, Lotto, cold Coke.'; }
    // #12: the locked RSA as a goal
    if (vl && !vl.dataset.s4p) { const m = /members only\. You need (\w+) level: (\d+) of (\d+) pts/i.exec(vl.textContent);
      if (m) { vl.dataset.s4p = '1'; const pts = +m[2], need = +m[3], pc = Math.max(0, Math.min(100, need ? pts / need * 100 : 0));
        const box = document.createElement('div'); box.className = 's4p-lock';
        box.innerHTML = `<b>Members only</b><p>Reach the ${m[1]} and you're in.</p><div class="s4p-barl"><span>Kauri points</span><span>${pts} / ${need}</span></div><div class="s4p-bar"><i style="width:${pc.toFixed(1)}%"></i></div>`;
        vl.replaceWith(box); } }
    more(card);
  }
  // #8: a card taller than the screen says so until you reach the bottom
  function more(card) { const on = card.scrollHeight > card.clientHeight + 12 && card.scrollTop + card.clientHeight < card.scrollHeight - 12; card.classList.toggle('s4p-more', on); }

  let root = null;
  function attach(r) {
    if (!r || r === root) return; root = r;
    const st = document.createElement('style'); st.id = 's4pStyle'; st.textContent = TOWN_CSS; r.appendChild(st);
    const go = () => { const c = r.querySelector('#card'); if (c) { try { shapeCard(c); } catch (e) { console.warn('s4 polish card', e); } } };
    new MutationObserver(go).observe(r, { childList: true, subtree: true });
    r.addEventListener('scroll', e => { if (e.target && e.target.id === 'card') more(e.target); }, true);
    go();
  }
  setInterval(() => { try { const t = document.getElementById('s4Town'); if (t && t.shadowRoot && !t.shadowRoot.getElementById('s4pStyle')) { root = null; attach(t.shadowRoot); } } catch (e) {} }, 400);


  /* #9 + first open (Producer 30 Nov): the signed-out sign-in in the Season 4 system, light on words. The pub art holds (the game's
     showLogin puts the old splash back each time), a SEASON 4 tag, the logo, the hook, the Google button, one line. Inside an app's
     own browser (Instagram, Facebook, Messenger, the Google app, TikTok…) Google refuses to sign in, so the button is replaced by an
     'Open in Safari' card with the steps and Copy link; anywhere else, if a tap leaves us here for 7 s, the same hint appears. */
  const UA = navigator.userAgent || '';
  const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const inApp = () => { try { if (/[?&]inapp=1/.test(location.search)) return true;
      if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Twitter|Pinterest|GSA\/|; wv\)/.test(UA)) return true;
      if (IOS && !/Safari\//.test(UA) && !navigator.standalone && !/CriOS|FxiOS|EdgiOS/.test(UA)) return true; } catch (e) {} return false; };
  const browserName = () => /Android/.test(UA) ? 'Chrome' : 'Safari';
  function hintHTML(why) { const b = browserName();
    return `<div class="s4p-iab" role="status"><b>Open in ${b} to sign in</b><p>${why === 'slow' ? 'Still here? ' : ''}Google doesn't allow sign-in inside other apps' browsers.</p>
      <ol><li>Tap <span class="k">•••</span> or <span class="k">⇪</span> in this app</li><li>Choose <span class="k">Open in ${b}</span></li></ol>
      <button type="button" class="s4p-copy">Copy game link</button></div>`; }
  function showHint(l, why) { if (l.querySelector('.s4p-iab')) return; const st = l.querySelector('.lgn-stack'); if (!st) return; st.insertAdjacentHTML('afterbegin', hintHTML(why)); if (why === 'iab') l.classList.add('s4p-iabon');
    const c = l.querySelector('.s4p-copy'); if (c) c.onclick = () => { const u = location.origin + location.pathname + '?s4=1'; const done = () => { c.textContent = 'Copied. Paste it into Safari.'; c.classList.add('ok'); };
      try { navigator.clipboard.writeText(u).then(done, () => { prompt('Copy this link', u); }); } catch (e) { try { prompt('Copy this link', u); } catch (x) {} } };
    const s = document.getElementById('loginStatus'); if (s) s.textContent = ''; }
  function loginFix() { const l = document.getElementById('login'); if (!l || l.hidden || !l.classList.contains('s4r')) return;
    const bg = document.getElementById('loginBg'), want = 's3/plates/pub_walk.webp'; if (window.TOPS_LOOK) { if (bg && bg.hasAttribute('src')) { bg.removeAttribute('src'); bg.hidden = true; } }   /* the look's stage is the picture */ else if (bg && (bg.getAttribute('src') || '').indexOf(want) < 0) { bg.src = asset2(want); bg.hidden = false; }
    if (!l.dataset.s4p) { l.dataset.s4p = '1'; l.classList.add('s4p-lgn');
      const w = l.querySelector('.lgn-wrap'); if (w && !l.querySelector('.s4p-tag')) l.insertAdjacentHTML('afterbegin', '<span class="s4p-tag">Season ' + ((window.TOPS_LAUNCH && TOPS_LAUNCH.season) || 4) + '</span>');
      const p = l.querySelector('.s4r-p'); if (p) p.remove(); const pk = l.querySelector('.s4r-perks'); if (pk) pk.remove(); const v = l.querySelector('.lgn-venue'); if (v) v.hidden = true;
      const h = l.querySelector('.s4r-h'); if (h && !h.querySelector('em')) h.innerHTML = 'Start at the local.<br><em>Aim for the Palace.</em>';
      const g = document.getElementById('btnGoogle'); if (g) { if (inApp()) showHint(l, 'iab');
        g.addEventListener('click', () => { if (inApp()) return; clearTimeout(l._s4pT); l._s4pT = setTimeout(() => { if (!l.hidden && document.visibilityState === 'visible') showHint(l, 'slow'); }, 7000); }, true); } }
    l.querySelectorAll('.lgn-help').forEach(x => { if (!x.hidden && x.textContent !== 'Your career saves to the cloud and follows you to any device.') x.textContent = 'Your career saves to the cloud and follows you to any device.'; });
    const st = document.getElementById('loginStatus'); if (st && /Opening Google/.test(st.textContent) && inApp()) { st.textContent = ''; showHint(l, 'iab'); } }
  // back from a cancelled Google sign-in (the page comes back from the browser's cache): a usable screen, not 'Opening Google…'
  addEventListener('pageshow', e => { try { const l = document.getElementById('login'), st = document.getElementById('loginStatus'); if (l) clearTimeout(l._s4pT); if (st && /Opening Google/.test(st.textContent)) st.textContent = ''; } catch (x) {} });
  // the old splash comes back on every showLogin: put the pub art straight back, before it can paint
  try { const lb = document.getElementById('loginBg'); if (lb) new MutationObserver(() => { try { loginFix(); } catch (e) {} }).observe(lb, { attributes: true, attributeFilter: ['src'] });
    const l1 = document.getElementById('login'); if (l1) new MutationObserver(() => { try { loginFix(); } catch (e) {} }).observe(l1, { attributes: true, attributeFilter: ['hidden', 'class'] }); } catch (e) {}
  const asset2 = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };

  /* #10 Play online: the name as one row (YOUR NAME · HAYDEN · Edit), Create with its line inside, 'or', JOIN A MATE with Join inside the code field.
     The game's own #onName / #onCodeIn / #btnOnHost / #btnOnJoin stay the controls; only their dress and order change. */
  function onlineFix() { const f = document.getElementById('friends'); if (!f || f.hidden || !f.classList.contains('s4r') || f.dataset.s4p) return;
    const box = document.getElementById('onBox'), nm = document.getElementById('onName'), host = document.getElementById('btnOnHost'), code = document.getElementById('onCodeIn'), join = document.getElementById('btnOnJoin');
    if (!box || !nm || !host || !code || !join) return; f.dataset.s4p = '1';
    const lab = nm.closest('label'); if (lab) { lab.classList.add('s4p-namel');
      const row = document.createElement('div'); row.className = 's4p-name'; row.innerHTML = '<span class="k">Your name</span><b></b><button type="button" class="e">Edit</button>';
      lab.parentNode.insertBefore(row, lab); const b = row.querySelector('b'), sync = () => { b.textContent = (nm.value || '').trim() || 'Add your name'; row.classList.toggle('none', !(nm.value || '').trim()); };
      sync(); nm.addEventListener('input', sync); nm.addEventListener('change', sync);
      const edit = on => { lab.classList.toggle('on', on); row.hidden = on; if (on) setTimeout(() => { try { nm.focus(); nm.select(); } catch (e) {} }, 30); };
      row.querySelector('.e').onclick = () => edit(true); b.onclick = () => edit(true); nm.addEventListener('blur', () => { sync(); edit(false); }); nm.addEventListener('keydown', e => { if (e.key === 'Enter') nm.blur(); });
      if (!(nm.value || '').trim()) edit(true); }
    if (!host.querySelector('small')) { host.innerHTML = `<b>${host.textContent.trim() || 'Create a room'}</b><small>You set the rules, then share the invite link</small>`; host.classList.add('s4p-host'); }
    const note = box.querySelector('#onEntry .mp-note'); if (note) note.hidden = true;
    const or = box.querySelector('#onEntry .mp-or'); if (or) { or.classList.add('s4p-or'); or.innerHTML = '<span>or</span>'; or.insertAdjacentHTML('afterend', '<h3 class="s4p-jh">Join a mate</h3>'); }
    const jn = code.closest('.on-join'); if (jn) jn.classList.add('s4p-join'); code.placeholder = 'Room code';
  }

  /* #14 Creator: SPIN (a random look) beside the name, as designed. It presses the creator's own chips (a base, then a skin, hair colour and
     hair style from what that base offers), so the look goes through the creator's normal path; build, darts and game are left alone. */
  function spinFix() { const c = document.getElementById('creator'); if (!c || c.hidden || !c.classList.contains('s4cr')) return; const nm = c.querySelector('.s4cr-nm'); if (!nm || nm.querySelector('.s4p-spin')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 's4p-spin'; b.setAttribute('aria-label', 'Spin a random look');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span>Spin</span>'; nm.appendChild(b);
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const pick = f => { const o = [...c.querySelectorAll(`button[data-f="${f}"]`)].filter(x => x.offsetParent && !x.disabled); if (o.length) o[Math.floor(Math.random() * o.length)].click(); };
      pick('base'); setTimeout(() => { ['skin', 'hairC', 'hair'].forEach(pick); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }, 60); }); }
  setInterval(() => { try { loginFix(); onlineFix(); spinFix(); } catch (e) {} }, 250);
  if (typeof openMultiplayer === 'function') { const _om = openMultiplayer; openMultiplayer = function () { const r = _om.apply(this, arguments); try { onlineFix(); } catch (e) {} return r; }; }
  if (typeof showLogin === 'function') { const _sl = showLogin; showLogin = function () { const r = _sl.apply(this, arguments); try { loginFix(); } catch (e) {} return r; }; }


  /* Best leg on the Circuit tab: offline it used to drop the whole table for 'Can't load the table right now'. Keep the last table this device
     saw and show it with when it's from; with nothing saved, the game's own line stays. Data unchanged: the same rows Career's view returned. */
  (function bestLegCache() { const B = window.TOPS_BESTLEG; if (!B || typeof B.table !== 'function' || B._s4p) return; const K = 'tops_s4p_bestleg', t0 = B.table.bind(B);
    B.table = async function () { try { const r = await t0(); try { localStorage.setItem(K, JSON.stringify({ at: Date.now(), rows: r })); } catch (e) {} window.__s4pBlStale = 0; return r; }
      catch (e) { let c = null; try { c = JSON.parse(localStorage.getItem(K) || 'null'); } catch (x) {} if (c && Array.isArray(c.rows) && c.rows.length) { window.__s4pBlStale = c.at; return c.rows; } throw e; } };
    B._s4p = 1;
    setInterval(() => { try { const el = document.getElementById('s3Bl'); if (!el || !window.__s4pBlStale || el.querySelector('.s4p-stale')) return; const d = new Date(window.__s4pBlStale);
      const when = d.toDateString() === new Date().toDateString() ? 'today ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
      el.insertAdjacentHTML('beforeend', `<small class="s4p-stale">Offline · the table as of ${when}</small>`); } catch (e) {} }, 500); })();

  window.TOPS_S4POLISH = { shapeCard, inApp, v: 1 };
})();
