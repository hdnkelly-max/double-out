/* S4 older screens, set 4 (Experience wip/s4/redesign/set4, ChatGPT 9.3), built in by Engine behind the S4 test flag (?s4=1).
   1 Shop > Setup & gear and the parts lists. Item 9 (kit is looks only): no stat bars, no performance claims.
     Setup: your dart (the game's render), YOUR SETUP and its name; the looks-only note; four part tiles (Flights / Shafts / Points / Gear,
     what's on under each; the open one outlined); the open part's options with one pill each (EQUIPPED / OWNED / LV n / the price).
     A part's own page (Flights / Shafts / Points): back, a preview of your whole dart with that part fitted, the looks-only line, rows
     (tap = preview), and one red action: BUY & EQUIP · $n (what it leaves in the bank) / EQUIP / nothing for the one you have on.
     Every pick and buy is the game's own option (rb.js's row for that part, which presses the game's own Store), so prices, the bank,
     ownership and the save are the game's. Gear stays as it was: tap to buy. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SVG = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
  const IC = { flight: SVG('<path d="M4 16h11"/><path d="M15 16l9-8 4 8-4 8z"/>'), shaft: SVG('<path d="M5 16h18"/><rect x="22" y="13" width="5" height="6" rx="1"/>'),
    point: SVG('<path d="M3 16h14"/><rect x="17" y="13" width="11" height="6" rx="2"/>'), gear: SVG('<rect x="7" y="5" width="18" height="22" rx="2"/><path d="M11 11h10M11 16h10M11 21h6"/>') };
  const NAMES = { flight: 'Flights', shaft: 'Shafts', point: 'Points', gear: 'Gear' };
  const LOOKS = { flight: 'Every flight throws the same. Pick the shape and colour you like.', shaft: 'Every shaft throws the same. Pick the length and finish you like.', point: 'Every point throws the same. Pick the length and finish you like.' };
  const LISTS = () => ({ shaft: typeof SHAFTS !== 'undefined' ? SHAFTS : [], flight: typeof FSHAPES !== 'undefined' ? FSHAPES : [], point: typeof POINTS !== 'undefined' ? POINTS : [] });
  const PART = { shaft: 'shaft', flight: 'fl', point: 'pt' };   // setupParts() keys
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  let page = null, prev = null, pass = false, lastBuy = '';   // the part page that's open ('shaft' / 'flight' / 'point') and the item being previewed
  const bank = () => { try { return career() ? career().bank : 0; } catch (e) { return 0; } };
  const strip = n => String(n || '').replace(/^(Target|Harrows|Winmau|Red Dragon|Unicorn|Shot|L-Style) /, '');
  // an option row's state, read from rb.js's own row for it
  function optState(o) {
    if (o.dataset.s4st) try { return JSON.parse(o.dataset.s4st); } catch (e) {}
    const ch = o.querySelector('.rb-chip'), buy = o.querySelector('.rb-buyp'), t = (ch ? ch.textContent : '').trim();
    const cur = o.getAttribute('aria-pressed') === 'true' && o.dataset.part, own = /^Owned$/i.test(t), lv = (/Level (\d+)/.exec(t) || [])[1], short = /short/i.test(t);
    const price = buy ? +(buy.textContent.replace(/[^0-9.]/g, '')) : (/(\$[\d,]+)/.exec(t) || [])[1] ? +((/\$([\d,]+)/.exec(t) || [])[1].replace(/,/g, '')) : 0;
    return { cur: !!cur, own, lv: lv ? +lv : 0, short, price, disabled: o.getAttribute('aria-disabled') === 'true' };
  }
  const pill = s => s.cur ? '<span class="s4g-pill w">Equipped</span>' : s.own ? '<span class="s4g-pill">Owned</span>' : s.lv ? `<span class="s4g-pill">Lv ${s.lv}</span>` : s.price ? `<span class="s4g-price${s.short ? ' short' : ''}">${money(s.price)}</span>` : '';
  function dartWith(key, id) {
    try { const b = barrel(), sp = Object.assign({}, setupParts()), it = id && LISTS()[key] && LISTS()[key].find(x => x.id === id); if (it) sp[PART[key]] = it;
      return V.dartShot ? V.dartShot(save.flight, Object.assign(sp, { barrel: b })) : ''; } catch (e) { return ''; }
  }
  function setupShape(sc) {
    const list = sc.querySelector('.rb-stlist'); if (!list || sc.dataset.s4g) return; sc.dataset.s4g = '1'; sc.classList.add('s4g');
    const rows = [...list.querySelectorAll(':scope > .rb-strow')], acc = k => list.querySelector(`.rb-acc[data-acc="${k}"]`);
    const open = (rows.find(r => r.querySelector('.rb-acc[aria-expanded="true"]')) || {}).querySelector ? rows.find(r => r.querySelector('.rb-acc[aria-expanded="true"]')).querySelector('.rb-acc').dataset.acc : '';
    if (!open) { const f = acc('flight'); if (f) { f.click(); return; } }   // a part is always open (Flights first); rb re-renders and this runs again
    // hero: the game's dart render, YOUR SETUP and the dart's name; no stat bars (kit is looks only)
    const card = sc.querySelector('.rb-card'), im = card && card.querySelector('.rb-dart .rb-im'), bg = im ? im.style.backgroundImage : '';
    let nm = ''; try { nm = strip(barrel().n).replace(/ \d+g$/, ''); } catch (e) {}
    if (card && !card.classList.contains('rb-stlist')) { card.classList.add('s4g-gone');
      card.insertAdjacentHTML('afterend', `<div class="s4g-hero"><i class="s4g-dart"></i><div class="s4g-ht"><span class="s4g-k">Your setup</span><b>${esc(nm)}</b></div></div><div class="s4g-note"><span class="s4g-lo">Looks only</span><span>Flights, shafts, points and gear change how your darts look, never how they throw.</span></div>`); const d = sc.querySelector('.s4g-dart'); if (d) d.style.backgroundImage = bg; }
    // tiles: each presses the game's own row toggle; what's on under each
    const tiles = document.createElement('div'); tiles.className = 's4g-tiles';
    tiles.innerHTML = rows.map(r => { const a = r.querySelector('.rb-acc'), k = a.dataset.acc, sub = (a.querySelector('.rb-optx small') || {}).textContent || '', chipT = ((a.querySelector('.rb-chip') || {}).textContent || '').trim();
      const subT = k === 'gear' ? (/new/.test(chipT) ? chipT : sub.replace(/ of \d+ owned/, ' owned')) : strip(sub.split(' · ')[0]);
      return `<button type="button" class="s4g-tile${k === open ? ' on' : ''}" data-s4part="${k}" aria-pressed="${k === open}">${IC[k] || ''}<b>${NAMES[k] || k}</b><small>${esc(subT)}</small></button>`; }).join('');
    tiles.querySelectorAll('[data-s4part]').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; const a = acc(b.dataset.s4part); if (a) a.click(); });
    list.before(tiles);
    // the open part's options: one pill each; a row opens that part's own page (gear keeps tap-to-buy)
    const opts = list.querySelector('.rb-opts'); list.classList.add('s4g-list');
    rows.forEach(r => { const a = r.querySelector('.rb-acc'); if (a) a.classList.add('s4g-gone'); });
    if (opts) opts.querySelectorAll('.rb-opt').forEach(o => { const s = optState(o), ch = o.querySelector('.rb-chip, .rb-buyp'); o.dataset.s4st = JSON.stringify(s); if (ch) ch.outerHTML = pill(s);
      const nb = o.querySelector('.rb-optx b'); if (nb && o.dataset.part && nb.firstChild && nb.firstChild.nodeType === 3) nb.firstChild.textContent = strip(nb.firstChild.textContent);
      const k = o.dataset.part; o.insertAdjacentHTML('afterbegin', `<i class="s4g-ic">${IC[k || 'gear']}</i>`);
      if (k) { o.insertAdjacentHTML('beforeend', '<span class="s4g-chev" aria-hidden="true">›</span>'); const sel = o; const id = o.dataset.pid;
        o.addEventListener('click', ev => { if (pass) return; ev.stopImmediatePropagation(); ev.preventDefault(); page = k; prev = id; partPage(sc); }, true); } });
    // the game's own confirmation line ("Set up. You throw with it…") as a short toast that doesn't move the page
    const msg = sc.querySelector(':scope > [role="status"]');
    if (msg && !msg.dataset.s4t) { msg.dataset.s4t = '1'; msg.classList.add('s4g-toast'); const t = msg.querySelector('.rb-sub');
      if (t && lastBuy && /^Set up\./.test(t.textContent)) t.textContent = `${lastBuy} equipped. Ready for your next match.`; lastBuy = '';
      setTimeout(() => { msg.classList.add('out'); setTimeout(() => msg.remove(), 400); }, 2600); }
    if (page) partPage(sc);
  }
  // a part's own page: drawn over the setup screen's content, from rb.js's own rows (kept, hidden; the action presses one)
  function partPage(sc) {
    const list = sc.querySelector('.rb-stlist'), acc = list && list.querySelector(`.rb-acc[data-acc="${page}"]`);
    if (!list) return; if (acc && acc.getAttribute('aria-expanded') !== 'true') { acc.click(); return; }   // rb shows this part's rows; this runs again
    const rows = [...list.querySelectorAll(`.rb-opt[data-part="${page}"]`)]; if (!rows.length) { page = null; return; }
    const st = rows.map(o => ({ o, id: o.dataset.pid, nm: (o.querySelector('.rb-optx b') || {}).textContent || '', sub: (o.querySelector('.rb-optx small') || {}).textContent || '', s: optState(o) }));
    let p = st.find(x => x.id === prev) || st.find(x => x.s.cur) || st[0]; prev = p.id;
    let pg = sc.querySelector('.s4g-page'); if (!pg) { pg = document.createElement('div'); pg.className = 's4g-page'; sc.appendChild(pg); } sc.classList.add('s4g-paged');
    const img = dartWith(page, p.id), left = bank() - p.s.price, mm = (/(\d+) ?mm/i.exec(p.sub) || [])[1];
    const act = p.s.cur ? '' : p.s.own ? `<button type="button" class="s4g-go" id="s4gGo"><b>Equip</b></button>`
      : p.s.lv ? `<button type="button" class="s4g-go off" disabled><b>Opens at level ${p.s.lv}</b></button>`
      : p.s.short || left < 0 ? `<button type="button" class="s4g-go off" disabled><b>${money(p.s.price)} · ${money(Math.max(0, -left))} short</b></button>`
      : `<button type="button" class="s4g-go" id="s4gGo"><b>Buy &amp; equip · ${money(p.s.price)}</b><small>Leaves ${money(left)} in the bank</small></button>`;
    pg.innerHTML = `<div class="s4g-ph"><button type="button" class="s4g-back" id="s4gBack" aria-label="Back to setup">${SVG('<path d="M19 7l-9 9 9 9"/>')}</button><div><span class="s4g-k">Setup · ${NAMES[page]}</span><h2>${NAMES[page]}</h2></div></div>`
      + `<div class="s4g-prev"><i style="background-image:url(${img})"></i><span>Preview · ${esc(strip(p.nm))}${mm && !/\bmm\b/i.test(p.nm) ? ' · ' + mm + ' mm' : ''}</span></div><div class="s4g-note"><span class="s4g-lo">${window.TOPS_S4KIT ? 'Trade-offs' : 'Looks only'}</span><span>${window.TOPS_S4KIT ? 'Every part gives a little and costs a little. The line under the selected part says which.' : (LOOKS[page] || '')}</span></div>`
      + `<div class="s4g-rows">${st.map(x => `<button type="button" class="s4g-row${x.id === p.id ? ' sel' : ''}" data-pid="${esc(x.id)}" aria-pressed="${x.id === p.id}"><i class="s4g-ic">${IC[page]}</i><span><b>${esc(strip(x.nm))}</b><small>${esc(x.sub)}</small></span>${pill(x.s)}</button>`).join('')}</div>`
      + `<div class="s4g-act">${act}</div>`;
    pg.querySelector('#s4gBack').onclick = () => { page = null; prev = null; sc.classList.remove('s4g-paged'); pg.remove(); };
    pg.querySelectorAll('.s4g-row').forEach(b => b.onclick = () => { prev = b.dataset.pid; partPage(sc); });
    const go = pg.querySelector('#s4gGo'); if (go) go.onclick = () => { const o = list.querySelector(`.rb-opt[data-part="${page}"][data-pid="${CSS.escape(p.id)}"]`); if (o) { pass = true; lastBuy = strip(p.nm); try { o.click(); } finally { pass = false; } } };
  }
  function onMain() {
    const app = $id('rbApp'); if (!app || app.hidden || app.classList.contains('rb-resmode')) return; const sc = app.querySelector('#rbMain .rb-scr'); if (!sc) return;
    if (!sc.querySelector('.rb-stlist')) { page = prev = null; return; }
    try { setupShape(sc); } catch (e) { console.warn('s4 set4 setup', e); }
  }
  function hookMain() { const main = $id('rbMain'); if (!main) return false; new MutationObserver(onMain).observe(main, { childList: true }); onMain(); return true; }
  if (!hookMain()) { const bo = new MutationObserver(() => { if (hookMain()) bo.disconnect(); }); bo.observe(document.body, { childList: true }); }
  /* ---------- 2 Match loading: the fresh page's loading screen before a Circuit match ----------
     The page reloads before every match (ENG-RESET). Just before it goes, this page (rig and save in hand) writes the card: both players'
     own portraits, the event, round, format, what the win pays and the entry already paid, and the level (for the venue art). The new page
     draws it over the game's loader from its first frame; the bar follows the loader's own progress. Practice and other starts: no card. */
  const LK = 'tops_s4load', PLATE = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'];
  const asset = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  function loadCard() {
    const S3 = window.TOPS_S3, E = window.TOPS_CIRCUIT; if (!S3 || !E) return null; const v = S3.view(), L = v && v.live; if (!L) return null;
    const c = career(), lv = v.level.i | 0, e = E.eventOf(L.id), k = S3._circ ? S3._circ() : null;
    let me = '', op = ''; try { me = V.portrait(save.look, save.name || 'You', c.tier | 0, 0) || ''; } catch (x) {}
    try { const ol = typeof oppLookFor === 'function' ? oppLookFor({ oppName: L.opp.name, oppKey: L.opp.name, oppAvg: L.opp.raw }) : null; op = ol ? V.portrait(ol, L.opp.name, lv) || '' : ''; } catch (x) {}
    const avgs = c.tierAvgs || [], form = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length * 10) / 10 : null;
    let prize = 0, pts = 0, paid = 0; try { prize = E.prizeFor(e, 'W') || 0; pts = E.pointsFor(e, 'W') || 0; paid = k && k.live && k.live.paid != null ? k.live.paid : 0; } catch (x) {}
    return { t: Date.now(), lv, ev: L.n, where: L.where, round: L.roundName, legs: L.opp.legs, me: { n: save.name || 'You', a: form, img: me, lv: v.level.n }, op: { n: L.opp.name, a: Math.round(L.opp.avg), img: op }, prize, pts, paid };
  }
  // V.portrait gives '' until a head's rig and hair are in, so the hub warms both heads while a match is booked (only off the match screen,
  // once per opponent) and the card falls back to that warm copy
  const warm = {};
  setInterval(() => { try { const app = $id('rbApp'); if (!app || app.hidden) return; const L = window.TOPS_S3 && TOPS_S3.view().live; if (!L) return;
    if (warm.op && warm.op.n === L.opp.name && warm.op.img && warm.me && warm.me.img) return; if (warm.n !== L.opp.name) { warm.n = L.opp.name; warm.tries = 0; } if (++warm.tries > 15) return; const d = loadCard(); if (d) { if (d.me.img) warm.me = d.me; if (d.op.img) warm.op = d.op; } } catch (e) {} }, 2000);
  window.addEventListener('pagehide', () => { try { const f = JSON.parse(sessionStorage.getItem('tops_reset_go') || 'null'); if (!f || !f.launch || Date.now() - f.t > 15000) return; const d = loadCard(); if (!d) return;
    if (!d.me.img && warm.me) d.me.img = warm.me.img; if (!d.op.img && warm.op && warm.op.n === d.op.n) d.op.img = warm.op.img; sessionStorage.setItem(LK, JSON.stringify(d)); } catch (e) {} });
  (function loadScreen() {
    let d = null; try { d = JSON.parse(sessionStorage.getItem(LK) || 'null'); sessionStorage.removeItem(LK); } catch (e) {}
    const f = window.TOPS_RESETTING, ld = $id('loading'); if (!d || !f || !f.launch || !ld || Date.now() - d.t > 120000) return;
    const head = (p, cls) => `<div class="s4ld-p ${cls}"><span class="s4ld-ring">${p.img ? `<img src="${p.img}" alt="">` : `<em>${esc(String(p.n || '?').split(/\s+/).filter(w => !/^the$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</em>`}</span><b>${esc(p.n)}</b><small>${[p.a != null ? 'Avg ' + p.a : '', cls === 'me' ? p.lv : d.where].filter(Boolean).map(esc).join(' · ')}</small></div>`;
    const cells = [d.prize ? ['Prize', money(d.prize), 'to the winner'] : null, d.pts ? ['Points', '+' + d.pts, 'to the winner'] : null, d.paid ? ['Entry', money(d.paid), 'already paid', 1] : null].filter(Boolean);
    const el = document.createElement('div'); el.id = 's4Ld'; el.className = 's4ld'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="s4ld-bg" style="background-image:url(${asset((window.TOPS_MBP || (u => u))('s3/plates/' + (PLATE[d.lv] || 'pub') + '_walk.webp'))})"></div><div class="s4ld-sh"></div>`
      + `<div class="s4ld-top"><div class="s4ld-vs">${head(d.me, 'me')}<span class="s4ld-x">VS</span>${head(d.op, 'op')}</div></div>`
      + `<div class="s4ld-low"><span class="s4ld-k">Next up · ${esc(d.ev)}${d.round ? ' · ' + esc(d.round) : ''}</span><b class="s4ld-f">${d.legs ? 'Best of ' + d.legs + ' legs' : ''}</b>`
      + (cells.length ? `<div class="s4ld-cells">${cells.map(c => `<div${c[3] ? ' class="dim"' : ''}><small>${c[0]}</small><b>${c[1]}</b><span>${c[2]}</span></div>`).join('')}</div>` : '')
      + `<div class="s4ld-bar"><div class="s4ld-bl"><span>Getting the players ready</span><span id="s4LdPct">0%</span></div><i><em id="s4LdBar"></em></i></div></div>`;
    ld.appendChild(el); ld.classList.add('s4ld-on');
    const tick = setInterval(() => { try { if (!el.isConnected || ld.classList.contains('gone')) { clearInterval(tick); return; } const p = Math.max(0, Math.min(100, +ld.getAttribute('aria-valuenow') || 0));
      $id('s4LdBar').style.width = p + '%'; $id('s4LdPct').textContent = Math.round(p) + '%'; } catch (e) { clearInterval(tick); } }, 150);
  })();

  const SNO = (window.TOPS_LAUNCH && TOPS_LAUNCH.season) || 4;
  /* ---------- 3 Season welcome (the game's #s3Wel, shown once per device) in the Season 4 words and look ---------- */
  function welcomeShape(d) {
    if (!d || d.dataset.s4w) return; d.dataset.s4w = '1'; d.classList.add('s4w');
    const art = d.querySelector('.s3-welart'); if (art) art.style.backgroundImage = `url(${asset((window.TOPS_MBP || (u => u))('s3/plates/palace_walk.webp'))})`;
    const box = d.querySelector('.s3-welbox'), go = d.querySelector('#s3WelGo'); if (!box || !go) return;
    const k = box.querySelector('.s3-welk'), h = box.querySelector('h2'), ul = box.querySelector('ul');
    if (k) { k.textContent = 'Season ' + SNO; d.appendChild(k); } if (h) h.innerHTML = 'A new season.<br><em>A new career.</em>';
    if (ul) ul.innerHTML = [['1', 'Everyone starts again at the pub.'], ['7', 'Career levels, from the pub to the Palace.'], ['★', 'Your Seasons 1 to ' + (SNO - 1) + ' records stay on the board.']].map(([b, t]) => `<li><i>${b}</i><span>${t}</span></li>`).join('');
    go.innerHTML = '<b>Start your career</b><small>Season ' + SNO + ' · The Kauri Arms</small>';
  }
  /* ---------- 4 New look card (the game's #s3V3New, once per account) in the Season 4 look ---------- */
  function newLookShape(d) {
    if (!d || d.dataset.s4n || d.id !== 's3V3New') return; const box = d.querySelector('.s3-v3nlbox'); if (!box) return; d.dataset.s4n = '1'; d.classList.add('s4n');
    d.insertAdjacentHTML('afterbegin', `<div class="s4n-art" style="background-image:url(${asset('s3/plates/pub_walk.webp')})"></div><span class="s4n-tag">Season ${SNO}</span>`);
    const h = box.querySelector('h2'), ps = box.querySelectorAll('p'), nm = box.querySelector('.s3-v3nlname');
    if (nm) nm.textContent = 'You'; if (h) h.innerHTML = 'New look.<br><em>Same you.</em>';
    if (ps[0]) ps[0].textContent = 'We’ve rebuilt every player and opponent: new faces, new hair, more personality. Your name and your Seasons 1 to ' + (SNO - 1) + ' records come with you.'; if (ps[1]) ps[1].remove();
    const fig = box.querySelector('.s3-v3nlfig'); if (fig) d.insertBefore(fig, box);
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; try { if (n.id === 's3Wel') welcomeShape(n); else if (n.id === 's3V3New') newLookShape(n); } catch (e) { console.warn('s4 set4 overlay', e); } } })
    .observe(document.body, { childList: true });
  /* a welcome or new-look card made before this file ran (rb/s3.js makes #s3Wel mid-page on a first open) gets its dress too */
  try { const w0 = document.getElementById('s3Wel'); if (w0) welcomeShape(w0); const n0 = document.getElementById('s3V3New'); if (n0) newLookShape(n0); } catch (e) {}

  window.TOPS_S4SET4 = { onMain, page: () => page, loadCard };
})();
