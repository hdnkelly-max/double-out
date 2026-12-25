/* S4 older screens, set 1 (Experience wip/s4/redesign/set1, ChatGPT 9.3): Title, Login, Play online, Menu, built in by Engine behind the
   S4 test flag (?s4=1). The look only: every button is the game's own element (moved or restyled), so data, actions and flows are unchanged.
   Title: the Palace walkway with your own figure, logo and tagline, one red button, three art tiles, a footer (lesson, sign in, credits).
   Login: the pub walkway, the headline, three perks, the Google button. Play online: an art band, a name row, Create / Join. Menu: a bottom
   sheet with your profile, the Sound and Caller switches, and four rows; the dev 'Test:' rows only with ?dev=1 or on localhost. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const asset = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const DEV = (() => { try { return /[?&]dev=1/.test(location.search) || /^(localhost|127\.)/.test(location.hostname); } catch (e) { return false; } })();
  const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { sound: SVG('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>'), mute: SVG('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
    mic: SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), micoff: SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>'),
    play: SVG('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'), cloud: SVG('<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18z"/>'),
    star: SVG('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'), home: SVG('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    dev: SVG('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'), devices: SVG('<rect x="3" y="5" width="13" height="10" rx="1.5"/><rect x="17" y="9" width="4" height="10" rx="1"/><path d="M7 19h6"/>'),
    trophy: SVG('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>'), back: SVG('<path d="M15 5l-7 7 7 7"/>') };
  const NT = () => { try { return !!(window.TOPS_NOTOY && TOPS_NOTOY.on()); } catch (e) { return false; } };   /* s4notoy: no toy art (?oldart=1 restores it) */
  const lvName = () => { try { const v = window.TOPS_S3 && TOPS_S3.on && TOPS_S3.on() && TOPS_S3.view(); if (v) return { n: v.level.n, wk: v.week, lv: v.level.i + 1 }; } catch (e) {} return null; };
  const guest = () => { try { return !(window.TOPS_AUTH && TOPS_AUTH.user && TOPS_AUTH.user()) && !(save && (save.uid || (save.cloudUser && save.cloudUser.id))); } catch (e) { return true; } };

  /* ---------- Title ---------- */
  function title() { const t = $id('title'); if (!t) return; t.classList.add('s4r');
    const bg = $id('titleBg'); const LK = !!window.TOPS_LOOK;   /* the look's title stage draws the room and the figure (tc/look/60stage.js): the old plate and still are not fetched */
    if (bg && !LK && bg.dataset.s4 !== '1') { bg.dataset.s4 = '1'; bg.src = asset('s3/town/art/title/title_tunnel.webp'); } if (bg) bg.hidden = LK;
    if (!t.querySelector('.s4r-fade')) { const f = document.createElement('div'); f.className = 's4r-fade'; (bg && bg.nextSibling ? bg.parentNode.insertBefore(f, bg.nextSibling) : t.prepend(f)); }
    // your own figure: the game's own title hero (#tlHero, V.heroShot), placed on the walkway; until it renders the walkway shows alone
    const th = $id('tlHero'); if (th) t.querySelector('.s4r-fade').after(th);
    /* Hayden 6 Dec: the title hero is the current Hayden art (the bearded model the new homes use), not the old rendered figure; the old one stays if the still is missing */
    /* doc 16/17 (6 Dec): Walk-On Hero. A frozen walk-on frame (three-quarter front, dart low in the right hand, breathing only), one per Tripo player: Hayden, David, Lee, Gene each get their own.
       Falls back to the Hayden release still, then to the game's own hero, if a file is missing. Frozen because the baked Tripo rig tears under walking clips. */
    if (th && LK) th.hidden = true; else if (th) { const who = (() => { try { return window.TOPS_TRME ? (window.TOPS_TRME() || 'hayden') : 'hayden'; } catch (e) { return 'hayden'; } })(), hc = asset('s3/town/art/home/home_char_walkon_' + who + '.webp'), hc0 = asset('s3/town/art/home/home_char_release.webp');
      if (th.dataset.hc === hc) { th.src = hc; th.hidden = false; } else { const put = (u, k) => { th.src = u; th.dataset.hc = u; th.dataset.pose = k; th.hidden = false; }, im = new Image(); im.onload = () => { if (im.naturalWidth > 8) put(hc, 'walkon'); }; im.onerror = () => { const i2 = new Image(); i2.onload = () => { if (i2.naturalWidth > 8) put(hc0, 'release'); }; i2.src = hc0; }; im.src = hc; }
      if (!t.querySelector('.tl-pool')) { const pool = document.createElement('div'); pool.className = 'tl-pool'; pool.setAttribute('aria-hidden', 'true'); th.before(pool); } }
    // Sound and Caller: icon buttons that press the game's own (hidden) ones, so the flags and the save are the game's
    if (!t.querySelector('.s4r-top')) { const top = document.createElement('div'); top.className = 's4r-top'; top.innerHTML = '<button type="button" class="s4r-ib" data-k="btnTSound"></button><button type="button" class="s4r-ib" data-k="btnTCaller"></button>';
      top.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const o = $id(b.dataset.k); if (o) o.click(); setTimeout(icons, 0); }); t.appendChild(top); }
    icons();
    // the low block: the one red button, the three tiles, the footer, the version line (the game's own elements, moved once)
    // (every time: other layers put their pieces back in their own places on each showTitle)
    let low = t.querySelector('.s4r-low'); if (!low) { low = document.createElement('div'); low.className = 's4r-low'; low.innerHTML = '<div class="s4r-foot"></div>'; t.appendChild(low); }
    const foot = low.querySelector('.s4r-foot');
    ['btnContinue', 'btnNewCareer', 'mmTiles'].forEach(id => { const e = $id(id); if (e) low.insertBefore(e, foot); });
    ['btnLesson', 'tlAuth', 'btnCredits'].forEach(id => { const e = $id(id); if (e) foot.appendChild(e); });
    const ver = $id('tlVer'); if (ver) { low.appendChild(ver); ver.textContent = ver.textContent.replace(/Season \d+/, 'Season ' + ((window.TOPS_LAUNCH && TOPS_LAUNCH.season) || 4)); }   /* Experience punch list #2: the S4 build says Season 4 */
    const L = lvName();
    const sub = (id, s) => { const b = $id(id); if (!b) return; let sm = b.querySelector('small.s4r-sub'); if (!sm) { sm = document.createElement('small'); sm.className = 's4r-sub'; b.appendChild(sm); } sm.textContent = s; };
    sub('btnNewCareer', 'Start at the Kauri Arms'); if (L) sub('btnContinue', `${L.n} · Week ${L.wk}`);
    const les = $id('btnLesson'); if (les && !les.dataset.s4) { les.dataset.s4 = '1'; les.textContent = 'How to throw ›'; }
    const tiles = { mmMate: ['Play a mate', 'Online, 2 to 5'], mmRun: ['The Run', 'Three lives, a card each win'], mmThrow: ['Practice', 'Practice and drills'] };
    for (const id in tiles) { const b = $id(id); if (!b) continue; b.classList.add('s4r-tile', 's4r-' + id); const bb = b.querySelector('b'), sm = b.querySelector('small'); if (bb) bb.textContent = tiles[id][0]; if (sm) sm.textContent = tiles[id][1];
      if (id === 'mmRun' && !NT() && !b.querySelector('.s4r-fan')) b.insertAdjacentHTML('afterbegin', `<span class="s4r-fan" aria-hidden="true">${['crowd', 'gang', 'heckle'].map(k => `<i style="background-image:url(${asset('s3/assets/ui/card_' + k + '.webp')})"></i>`).join('')}</span>`); }
    /* doc 18: the footer splits the account line (who you are) from the links (How to throw, Sign out with a confirm tap, Credits) */
    try { const au = $id('tlAuth'), u = typeof save !== 'undefined' && save.cloudUser; if (au && u && au.querySelector('#tlOut')) { au.innerHTML = 'Signed in as <b>' + String(u.name || 'you').replace(/[<&]/g, '') + '</b>'; }
      let so = foot.querySelector('.s4r-so'); if (u && !so) { so = document.createElement('button'); so.type = 'button'; so.className = 'tl-link s4r-so'; so.textContent = 'Sign out'; let tm = 0;
        so.onclick = () => { if (so.dataset.arm) { clearTimeout(tm); delete so.dataset.arm; try { netSignOut(); } catch (e) {} return; } so.dataset.arm = '1'; so.textContent = 'Tap to confirm'; tm = setTimeout(() => { delete so.dataset.arm; so.textContent = 'Sign out'; }, 3500); };
        const cr = $id('btnCredits'); foot.insertBefore(so, cr || null); } if (!u && so) so.remove(); } catch (e) {}
    const a = $id('tlAuth'); if (a) { const g = guest(), inl = $id('tlIn'); a.classList.toggle('s4r-guest', g);
      if (g && inl && a.contains(inl) && a.textContent.trim() !== 'Guest · sign in to save') { [...a.childNodes].forEach(n => { if (n !== inl) n.remove(); }); a.prepend('Guest · '); inl.textContent = 'sign in to save'; } }
  }
  function icons() { const t = $id('title'); if (!t) return; t.querySelectorAll('.s4r-ib').forEach(b => { const o = $id(b.dataset.k), on = !o || o.getAttribute('aria-pressed') !== 'false', snd = b.dataset.k === 'btnTSound';
    b.innerHTML = snd ? (on ? IC.sound : IC.mute) : (on ? IC.mic : IC.micoff); b.setAttribute('aria-label', (snd ? 'Sound ' : 'Caller ') + (on ? 'on' : 'off')); b.classList.toggle('off', !on); }); }
  // the mode tiles are made by an older layer on its own 700 ms tick after the title shows (later on a slow phone): when they turn up
  // outside the low block, shape again (only while the title is up)
  setInterval(() => { try { const t = $id('title'), mt = $id('mmTiles'); if (t && !t.hidden && mt && t.classList.contains('s4r') && !mt.closest('.s4r-low')) title(); } catch (e) {} }, 500);
  /* Experience punch list #4: v10 adds the mode tiles on its own 700 ms tick, so they used to sit at the top over the logo for up to a second
     (and the big button jumped when they moved). Catch them the moment they land, before the next paint. */
  try { const chk = () => { try { const t = $id('title'), mt = $id('mmTiles'); if (t && !t.hidden && mt && t.classList.contains('s4r') && !mt.closest('.s4r-low')) title(); } catch (e) {} };
    const t0 = $id('title'); if (t0) new MutationObserver(chk).observe(t0, { childList: true, subtree: true }); } catch (e) {}
  if (typeof showTitle === 'function') { const _st = showTitle; showTitle = function () { const r = _st.apply(this, arguments); try { title(); } catch (e) { console.warn('s4 set1 title', e); } return r; }; }

  /* ---------- Login ---------- */
  function login() { const l = $id('login'); if (!l || l.classList.contains('s4r')) return; l.classList.add('s4r');
    const bg = $id('loginBg'); if (bg && !window.TOPS_LOOK) { bg.src = asset('s3/plates/pub_walk.webp'); bg.hidden = false; }
    const k = l.querySelector('.lgn-kick'); if (k) k.outerHTML = '<h2 class="s4r-h">Start at the local.<br>Aim for the Palace.</h2><p class="s4r-p">Build your darts career. Take it anywhere.</p>';
    const g = $id('btnGoogle'); if (g && !g.querySelector('.s4r-g,img,svg')) g.insertAdjacentHTML('afterbegin', '<span class="s4r-g" aria-hidden="true"></span>');
    const st = l.querySelector('.lgn-stack'); if (st && !l.querySelector('.s4r-perks')) st.insertAdjacentHTML('beforebegin', `<div class="s4r-perks"><div>${IC.cloud}<span>Saves to the cloud</span></div><div>${IC.devices}<span>Any device</span></div><div>${IC.trophy}<span>Records with your mates</span></div></div>`);
    l.querySelectorAll('.lgn-help').forEach((p, i) => { if (i === 0) p.remove(); else p.textContent = 'Sign in to save your career.'; }); }
  /* the boot path can show #login with the original showLogin before this file has wrapped it: dress it whenever it becomes visible */
  try { const l0 = $id('login'); if (l0) new MutationObserver(() => { try { if (!l0.hidden) login(); } catch (e) {} }).observe(l0, { attributes: true, attributeFilter: ['hidden'] }); if (l0 && !l0.hidden) login(); } catch (e) {}
  if (typeof showLogin === 'function') { const _sl = showLogin; showLogin = function () { const r = _sl.apply(this, arguments); try { login(); } catch (e) { console.warn('s4 set1 login', e); } return r; }; }

  /* ---------- Play online ---------- */
  function online() { const f = $id('friends'); if (!f) return; f.classList.add('s4r');
    const head = f.querySelector('.mp-head'); if (head && !head.querySelector('.s4r-band')) { head.insertAdjacentHTML('afterbegin', `<div class="s4r-band" style="background-image:url(${asset(NT() ? TOPS_NOTOY.PLATE.band : 's3/assets/ui/th_local.webp')})"></div><div class="s4r-ttl"><span class="s4r-k">Live online · 2 to 5 players</span><h1>Play online</h1><p>Invite mates. Everyone plays a pro, not their career player, so it’s fair.</p></div>`);
      const bk = $id('btnFriendsBack'); if (bk) { bk.innerHTML = IC.back; bk.setAttribute('aria-label', 'Back'); } }
    // the fairness line lives in the band now: not twice
    f.querySelectorAll('.mp-grid p, .mp-grid .mp-note').forEach(e => { if (/plays a pro, not their career player/.test(e.textContent) && !e.closest('.s4r-ttl')) e.hidden = true; }); }
  if (typeof openMultiplayer === 'function') { const _om = openMultiplayer; openMultiplayer = function () { const r = _om.apply(this, arguments); try { online(); } catch (e) { console.warn('s4 set1 online', e); } return r; }; }

  /* ---------- Menu (the ☰ in the menus' header): rb.js makes #rbMenuSheet on each tap; this dresses it as a bottom sheet ---------- */
  function sheet() { const d = $id('rbMenuSheet'); if (!d || d.dataset.s4) return; d.dataset.s4 = '1'; d.classList.add('s4r-sheet');
    const own = [...d.querySelectorAll('button[data-m]')], test = [...d.children].filter(e => !e.matches('button[data-m]')); const look = own.find(b => b.dataset.m === 'look'), main = own.find(b => b.dataset.m === 'title');
    const L = lvName(); let av = ''; try { av = V.portrait(save.look, save.name, typeof tierOf === 'function' ? tierOf() : 0, 0) || ''; } catch (e) {}
    const sw = k => { const o = $id(k), on = !o || o.getAttribute('aria-pressed') !== 'false'; return { on, k }; }, s1 = sw('btnTSound'), s2 = sw('btnTCaller');
    const row = (a, ic, b, sm) => `<button type="button" class="s4r-row" data-s4m="${a}"><span class="ic">${ic}</span><span class="tx"><b>${b}</b><small>${sm}</small></span><span class="ch">›</span></button>`;
    const wrap = document.createElement('div'); wrap.className = 's4r-in';
    wrap.innerHTML = `<i class="s4r-grab" aria-hidden="true"></i><div class="s4r-prof">${av ? `<img alt="" src="${av}">` : '<span class="av"></span>'}<div><b>${esc(save.name || 'You')}</b><small>${L ? `Tour ${L.lv} of 7 · Week ${L.wk}` : ''}</small></div></div>
      <div class="s4r-sw">${[[s1, IC.sound, 'Sound'], [s2, IC.mic, 'Caller']].map(([s, ic, n]) => `<button type="button" class="s4r-tg" data-s4k="${s.k}" role="switch" aria-checked="${s.on}">${ic}<b>${n}</b><small>${s.on ? 'On' : 'Off'}</small><i></i></button>`).join('')}</div>
      <div class="s4r-rows">${row('lesson', IC.play, 'How to throw', 'Replay the 1-minute lesson')}${guest() ? row('google', IC.cloud, 'Sign in with Google', 'Save your career to the cloud') : ''}${row('credits', IC.star, 'Credits', 'Who made TOPS')}</div>`;
    d.prepend(wrap);
    if (look) { look.className = 's4r-edit'; look.textContent = 'Edit look'; wrap.querySelector('.s4r-prof').appendChild(look); }
    if (main) { main.className = 's4r-row'; main.innerHTML = `<span class="ic">${IC.home}</span><span class="tx"><b>Main menu</b><small>Back to the title screen</small></span><span class="ch">›</span>`; wrap.querySelector('.s4r-rows').appendChild(main); }
    /* Experience punch list #3: the Test switches stay reachable in the home-screen app (Overseer 21:10, game4 q20), but folded away in one
       closed 'For testers' row at the bottom; empty leftovers (the dashed row) go. */
    const tz = test.filter(e => e !== wrap && (e.textContent || '').trim()); test.forEach(e => { if (e !== wrap && tz.indexOf(e) < 0) e.hidden = true; });
    if (tz.length) { const det = document.createElement('details'); det.className = 's4r-dev'; det.innerHTML = `<summary><span>For testers</span><small>${tz.length} switch${tz.length === 1 ? '' : 'es'}</small><i aria-hidden="true">⌄</i></summary><div class="s4r-devin"></div>`;
      const box = det.querySelector('.s4r-devin'); tz.forEach(e => { e.classList.add('s4r-devb'); box.appendChild(e); }); d.appendChild(det); if (DEV) det.open = false; }
    d.addEventListener('click', e => { const t = e.target.closest('[data-s4k],[data-s4m]'); if (!t) return; e.stopPropagation();
      if (t.dataset.s4k) { const o = $id(t.dataset.s4k); if (o) o.click(); const on = !o || o.getAttribute('aria-pressed') !== 'false'; t.setAttribute('aria-checked', on); t.querySelector('small').textContent = on ? 'On' : 'Off'; return; }
      const go = { lesson: 'btnLesson', credits: 'btnCredits', google: 'tlIn' }[t.dataset.s4m]; d.remove(); const b = $id(go); if (b) b.click(); else if (t.dataset.s4m === 'google') { const g = $id('btnGoogle'); if (g) g.click(); } }); }
  /* LAUNCH (Producer 1 Dec, Hayden stuck on the sheet): a way out. A visible X top-right, a tap on the dimmed area above, a swipe down on the
     handle, Escape and the browser's Back all close it; opening it adds one history step that closing by any other way takes back. */
  function exits(d) { const host = d.parentNode; if (!host || d.dataset.s4x) return; d.dataset.s4x = '1';
    const scrim = document.createElement('div'); scrim.id = 's4rScrim'; scrim.setAttribute('aria-hidden', 'true'); host.insertBefore(scrim, d);
    const x = document.createElement('button'); x.type = 'button'; x.className = 's4r-x'; x.setAttribute('aria-label', 'Close menu'); x.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; d.prepend(x);
    const hz = document.createElement('div'); hz.className = 's4r-hz'; d.prepend(hz);
    let pushed = false, popping = false; try { history.pushState({ s4sheet: 1 }, ''); pushed = true; } catch (e) {}
    const shut = () => { if (d.isConnected) d.remove(); };
    const done = () => { document.removeEventListener('keydown', key, true); window.removeEventListener('popstate', pop); scrim.remove(); if (pushed && !popping) { pushed = false; try { if (history.state && history.state.s4sheet) history.back(); } catch (e) {} } };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); shut(); } };
    const pop = () => { popping = true; pushed = false; shut(); };
    document.addEventListener('keydown', key, true); window.addEventListener('popstate', pop);
    new MutationObserver((m, o) => { if (!d.isConnected) { o.disconnect(); done(); } }).observe(host, { childList: true });
    scrim.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); shut(); }, true); x.addEventListener('click', e => { e.stopPropagation(); shut(); });
    let y0 = null, dy = 0, t0 = 0;
    const begin = (y, ts) => { y0 = y; dy = 0; t0 = ts; d.style.transition = 'none'; }, move = y => { if (y0 == null) return; dy = Math.max(0, y - y0); d.style.transform = 'translateY(' + dy + 'px)'; };
    const end = ts => { if (y0 == null) return; const fast = dy / Math.max(1, ts - t0) > .5; y0 = null; d.style.transition = 'transform .18s ease'; if (dy > 70 || (fast && dy > 24)) { d.style.transform = 'translateY(110%)'; setTimeout(shut, 160); } else { d.style.transform = ''; } };
    /* touch events with preventDefault (the sheet scrolls, and iOS can cancel a pointer drag into a scroll); the mouse uses pointer events */
    hz.addEventListener('touchstart', e => { if (e.touches.length === 1) begin(e.touches[0].clientY, e.timeStamp); }, { passive: true });
    hz.addEventListener('touchmove', e => { if (y0 == null) return; if (e.cancelable) e.preventDefault(); move(e.touches[0].clientY); }, { passive: false });
    hz.addEventListener('touchend', e => end(e.timeStamp)); hz.addEventListener('touchcancel', e => end(e.timeStamp));
    hz.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; begin(e.clientY, e.timeStamp); try { hz.setPointerCapture(e.pointerId); } catch (x) {} });
    hz.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') move(e.clientY); });
    hz.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') end(e.timeStamp); });
 }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#rbMenu')) setTimeout(() => { try { sheet(); const d = $id('rbMenuSheet'); if (d) exits(d); } catch (x) { console.warn('s4 set1 menu', x); } }, 0); }, true);
  // a page that opens on one of these screens
  setTimeout(() => { try { const t = $id('title'); if (t && !t.hidden) title(); const l = $id('login'); if (l && !l.hidden) login(); } catch (e) {} }, 0);
  window.TOPS_S4SET1 = { title, login, online, sheet };
})();
