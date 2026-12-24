// TOPS rebrand (EXP-REBRAND) · the new menu set, behind one switch.
// ?rebrand=1 turns it on for this device (remembered), ?rebrand=0 turns it off. Off = this file installs nothing.
// Rule: the new screens only PRESENT the game. Every action calls the game's own function or button
// (Walk on → the hub's #c3Go / playNext path, money match → moneyMatch()), so the match lifecycle, money and saves stay the game's.
(function () {
  // Launch model (Overseer 22:02, Hayden 21:58): the new look is ON for everyone. RB_KILL = true turns it off for everyone (rollback = a one-line release).
  // ?rebrand=0 / ?rebrand=1 still set this device for debugging (remembered).
  const RB_KILL = false;
  const ON = (() => { if (RB_KILL) return false; try { const q = new URLSearchParams(location.search); if (q.has('rebrand')) localStorage.setItem('tops_rebrand', q.get('rebrand') === '0' ? '0' : '1'); return localStorage.getItem('tops_rebrand') !== '0'; } catch (e) { return true; } })();
  window.TOPS_REBRAND = ON;
  const setRB = on => { try { localStorage.setItem('tops_rebrand', on ? '1' : '0'); } catch (e) {} try { location.reload(); } catch (e) {} };
  window.TOPS_RB_SET = setRB;
  if (!ON) return;
  try { document.documentElement.classList.add('rb-on'); } catch (e) {}
  const $id = id => document.getElementById(id), qa = (s, r) => [...(r || document).querySelectorAll(s)];
  const IMG = 'assets/rb/';
  const s3img = v => { try { return typeof window.TOPS_S3_IMG === 'function' ? TOPS_S3_IMG(v) : v; } catch (e) { return v; } };   // the Season 3 picture switch for styles set from script (Chromium skips the prototype setter patch)   // review build: images on main under assets/rb (Shipping copies them from exp-rebrand-assets)
  const IC = {
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 6l6 8H6z"/></svg>'
  };
  // opponents with a generated photo (one consistent set); everyone else gets the tier's empty venue and their face in the head-to-head
  /* Director #41: the generated Big Mal photo was a different man from the 3D Big Mal he plays; no opponent photos now. The Tonight hero is the opponent's own
     render (V.heroShot of his look: named build + beard come with his name) over the tier's empty venue, and his face is his own portrait. A render that
     needs the hair library waits for it (never a beardless Big Mal); until then, the empty venue. */
  const OPP_PHOTO = {};
  const hairReady = () => { try { return Array.isArray(((V._qa && V._qa.gfx && V._qa.gfx()) || {}).hair); } catch (e) { return false; } };
  const oppLookRb = n => { const L = oppLookFor(n); try { if (V.hairFor && V.hairFor(L, n.oppName)) { if (hairReady()) return Object.assign({}, L, { _rbHair: 1 }); window.__avPending = 1; return null; } } catch (e) {} return L; };   // the game caches renders by look, not by whether the hair library was in: a look that needs it gets its own key once it's in (null = not yet)
  // Tonight hero (roll-out 1, Hayden 09:05): the tier's generated scene, the opponent seen from behind (no face, so it fits any named
  // opponent), a woman's version for women opponents. The 3D figure stays for the walk-on and the match.
  const FEM_NAMES = ['lisa tane', 'pania walters', 'maia tuhoe', 'ngaire pou'];   // women's names the game draws on men's models (game4 NAMED_VAR noBeard)
  const FEM_MODELS = ['megan', 'elizabeth'];   // game4 CHAR_F: the women's character models
  const isFemModel = (L, nm) => { try { return !!(typeof V !== 'undefined' && V.charKey && FEM_MODELS.includes(V.charKey(L, nm))); } catch (e) { return false; } };   // the game's own charKey(), not a copy of its rule
  const oppFem = n => { try { const nm = String(n.oppName || ''); if (FEM_NAMES.includes(nm.toLowerCase())) return true; return isFemModel(oppLookFor(n), nm); } catch (e) { return false; } };
  const oppHeroBg = (n, tier) => { const t = Math.max(0, Math.min(6, +tier || 0)), scene = `url(${IMG}venue_t${t}.jpg) 60% 40%/cover no-repeat`;
    return `url(${IMG}tn_t${t}${n && oppFem(n) ? 'f' : ''}.jpg) 74% 38%/cover no-repeat,${scene}`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // #18 (Director/Overseer 23:50): never caption a stock photo with the player's name. Player heroes use his OWN render (V.heroShot of save.look)
  // over a people-free venue still; the header avatar is his own portrait.
  const sceneImg = tier => { const u = `${IMG}venue_t${Math.max(0, Math.min(6, tier | 0))}.jpg`; return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; };   /* S3: the Vinyl venue, swapped at the source as well as by the page-wide switch */
  /* ---------- components (same as the v9.1 prototype) ---------- */
  const chip = (t, c = '') => `<span class="rb-chip ${c ? 'rb-' + c : ''}">${t}</span>`;
  const meter = (n, fill, o = {}) => { let h = ''; for (let i = 0; i < n; i++) { const c = i < fill ? 'rb-f' : i < fill + (o.ghost || 0) ? 'rb-gh' : ''; h += `<i class="${c}"></i>`; } return `<div class="rb-meter" aria-hidden="true">${h}${o.tick != null ? `<span class="rb-mtk" style="left:calc(${o.tick * 100}% - 1px)"></span>` : ''}</div>`; };
  /* match the mockup (Hayden 06:10): no green rings. The header shows "Lv 14" over a thin XP line; the big variant (Locker, Season, Result) is a
     caps label, the number in condensed type and the same thin line. Green stays only on the thin XP line; the week line is white. */
  const ring = (pct, lv, sz = 64, lab = 'LEVEL') => { const p = Math.round(Math.max(0, Math.min(1, pct)) * 100); return sz < 40 ? `<span class="rb-lvt">Lv ${lv}</span><span class="rb-lvb"><i style="width:${p}%"></i></span>` : `<small>${lab}</small><b>${lv}</b><span class="rb-lvb"><i style="width:${p}%;${lab === 'LEVEL' ? '' : 'background:var(--ink)'}"></i></span>`; };
  const sh = t => `<div class="rb-sh"><h3>${t}</h3></div>`;
  /* ---------- reads from the real save (no writes here) ---------- */
  function model() {
    const c = career(), v = (window.C3 && C3.V3) ? C3.V3() : null; if (!c || !v) return null;
    const t = S3 && c.circuit && window.TOPS_CIRCUIT ? Object.assign({}, TIERS[c.tier], { n: TOPS_CIRCUIT.LEVELS[c.circuit.level].n }) : TIERS[c.tier], sn = c.season, n = c.next || nextOpponent();   /* S3: screens name the Circuit level (Pub, Club, Regional Opens…) */
    const rows = sn && !sn.ko ? seasonPos(sn) : null, yi = rows ? rows.findIndex(r => r.you) : -1;
    const need = C3.lvNeed(v.lv), avgs = c.tierAvgs || [], form = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null;
    return { c, v, t, sn, n, rows, yi, need, pct: v.xp / need, form, bank: c.bank, name: save.name || 'You' };
  }
  /* ---------- shell ---------- */
  const S3 = window.TOPS_S3UI || null;   /* EXP-S3C: with Season 3 on, Circuit and Money replace Tonight and Season (Hayden 07:45) */
  const TABS = S3 ? S3.TABS : [['tonight', 'Tonight'], ['season', 'Season'], ['shop', 'Shop'], ['locker', 'Locker'], ['practice', 'Practice']];
  const OLD = { shop: 'kit', kit: 'kit', locker: 'player', practice: 'practice' };
  const BUILT = { tonight: 1, season: 1, locker: 1, shop: 1, practice: 1, circuit: 1, money: 1, home: 1 };   /* home: S4's house hub (tc/s4house.js) */
  if (S3) S3.attach(() => { try { render(); } catch (e) { console.warn('s3 render', e); } }, (t, l) => { tab = t; if (l) lk = l; render(); try { const m = $id('rbMain') || document.querySelector('#rbApp .rb-scr'); if (m) m.scrollTop = 0; } catch (e) {} });   // until each new screen lands, the tab opens the old one
  let tab = S3 ? 'circuit' : 'tonight', lk = 'load', sel = null, shopMsg = '', cardF = 'all', shopSub = 'darts', setOpen = '', shopF = 'all';
  function ensure() {
    let el = $id('rbApp'); if (el) return el;
    el = document.createElement('div'); el.id = 'rbApp'; el.hidden = true;
    el.innerHTML = `<header class="rb-hd"><span class="rb-wm">TOPS</span><button class="rb-me" type="button" id="rbMe" aria-label="Your level, open Locker"><span class="rb-face" id="rbFace" style="width:30px;height:30px;flex-basis:30px"></span><span class="rb-nm" id="rbName"></span><span class="rb-ring" id="rbRing" style="width:30px;height:30px;flex-basis:30px"></span></button><span class="rb-bank rb-num" id="rbBank"></span><button class="rb-ib" type="button" id="rbMenu" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header><nav class="rb-tabs" id="rbTabs" role="tablist"></nav><main id="rbMain" style="flex:1;display:flex;flex-direction:column;min-height:0"></main>`;
    document.body.appendChild(el);
    const back = document.createElement('button'); back.id = 'rbBack'; back.type = 'button'; back.hidden = true; back.textContent = 'New look ›'; back.onclick = () => open('tonight'); document.body.appendChild(back);
    el.querySelector('#rbMe').onclick = () => { tab = 'locker'; lk = 'load'; render(); };
    el.querySelector('#rbBank').onclick = () => { if (S3 && S3.navClear) S3.navClear(); tab = 'money'; render(); };   /* NAV (8 Dec): Money lives behind the bank balance */
    el.querySelector('#rbMenu').onclick = () => { const m = $id('rbMenuSheet'); if (m) { m.remove(); return; } const d = document.createElement('div'); d.id = 'rbMenuSheet'; d.className = 'rb-msheet'; d.innerHTML = `<button type="button" data-m="look">Edit look</button><button type="button" data-m="title">Main menu</button>`; el.appendChild(d);
      setTimeout(() => { const off = ev => { if (!d.isConnected) { document.removeEventListener('pointerdown', off, true); return; } if (!d.contains(ev.target) && ev.target.id !== 'rbMenu' && !ev.target.closest('#rbMenu')) { d.remove(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
      d.onclick = e => { const kb = e.target.closest && e.target.closest('[data-m]'), k = kb && kb.dataset.m; if (!k) return;   /* a tap on the row's text (a span inside the button) counts: the S4 sheet rebuilt Main menu with spans, so only the edge of the row worked */ d.remove(); if (k === 'title') { close(); try { if (window.TOPS_USERNAV) TOPS_USERNAV(showTitle); else showTitle(); } catch (x) {} }   /* BUG-MENU: the player's own Main menu, not the boot's */ else if (k === 'look') { close(); const b = $id('btnLook'); if (b) b.click(); } }; };
    return el;
  }
  function open(t) { if (resOn) return; const el = ensure(); if (S3 && (t === 'tonight' || t === 'season')) t = S3.home ? 'home' : 'circuit'; tab = t || tab; el.hidden = false; $id('rbBack').hidden = true; render(); }
  function close() { clearInterval(armT); const el = $id('rbApp'); if (el) el.hidden = true; }
  /* live bug (05:45): Setup & gear showed an empty old Store (no dart, no list): switching the hub tab alone doesn't draw it. Press the game's own
     hub tab button, which switches and draws (Store → showShop, Player → showPlayer, Practice → renderPractice); Setup & gear lands on the Setup tab */
  function toOld(t) { close(); const b = $id('rbBack'); if (b) b.hidden = false; const k = OLD[t] || 'play'; try { const bt = document.querySelector(`#hubTabs [data-t="${k}"]`); if (bt) bt.click(); else hubTab(k); if (t === 'kit') showShop('setup', true); } catch (e) { console.warn('rb old tab', e); try { hubTab(k); } catch (e2) {} } }
  const lookApi = { get lk() { return lk; }, get sel() { return sel; }, set sel(v) { sel = v; }, get sub() { return shopSub; }, set sub(v) { shopSub = v; }, get filter() { return shopF; }, set filter(v) { shopF = v; }, get part() { return setOpen; }, set part(v) { setOpen = v; },
    takeMsg() { const m = shopMsg; shopMsg = ''; return m; }, set msg(v) { shopMsg = v; },
    dState: b => dState(b), partState: (k, it) => partState(k, it), partWhy: (k, id) => partWhy(k, id), gameSetup: (k, a, b) => gameSetup(k, a, b), gameShop: (id, k) => gameShop(id, k), buyOnce: () => buyOnce(), buyFree: () => buyFree(), copy: (k, it) => lookS(k, it), nextDart: lv => nextDart(lv),
    shirt: () => myShirt(), figure: t => lkFig(t), measure: (u, f) => lkMeasure(u, f), setupKeys: () => SETUP_KEYS(), gearHidden: () => S4K() ? GEAR_S4_HIDE : [], render: () => render(), look: () => { close(); const b = $id('btnLook'); if (b) b.click(); }, go: (t, l) => { if (S3 && S3.navClear) S3.navClear(); tab = t; if (l) lk = l; render(); const m = document.querySelector('#rbMain .rb-scr'); if (m) m.scrollTop = 0; } };
  if (window.TOPS_LOOK !== false) window.TOPS_LOOK_GO = (t, l) => lookApi.go(t, l);
  function render(keepSheet) {
    if (!keepSheet) { const ms = $id('rbMenuSheet'); if (ms) ms.remove(); }   /* #39: the game's soft portrait refresh keeps an open ☰ sheet */
    const M = model(); if (!M) { close(); return; }
    $id('rbName').textContent = M.name; $id('rbBank').textContent = money(M.bank); $id('rbRing').innerHTML = ring(M.pct, M.v.lv, 30);
    try { const p = V.portrait(save.look, save.name, M.c.tier, 0); if (p) $id('rbFace').style.backgroundImage = `url(${p})`; } catch (e) {}
    $id('rbTabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
    qa('#rbTabs button').forEach(b => b.onclick = () => { const k = b.dataset.t; if (S3 && S3.navClear) S3.navClear(); if (k === 'mate') { try { window.__mateFromHub = 1; close(); const fb = $id('btnFriends'); if (fb) fb.click(); } catch (e) { console.warn('rb mate', e); } return; } if (BUILT[k]) { tab = k; render(); const sc = document.querySelector('#rbMain .rb-scr'); if (sc) sc.scrollTop = 0; } else toOld(k); });
    let html = ''; try { html = S3 && S3.owns(tab) ? S3.view(tab) : tab === 'season' ? season(M) : tab === 'locker' ? locker(M) : tab === 'shop' ? shop(M) : tab === 'practice' ? practice(M) : tonight(M); } catch (e) { console.warn('rb tonight', e); close(); return; }
    /* LOOK (24 Dec): a tc/look module can draw this tab (window.TOPS_LOOK_VIEWS[tab]). It gets the model, the shell's own reads and presses (lookApi) and the older HTML;
       '' or a throw = the older screen. The ids and data attributes are the same, so wire() hooks the new markup exactly as it hooked the old. */
    let lookOn = false; const LV = window.TOPS_LOOK && window.TOPS_LOOK_VIEWS && window.TOPS_LOOK_VIEWS[tab]; if (LV) { try { const h = LV(M, lookApi, html); if (h) { html = h; lookOn = true; } } catch (e) { console.warn('look view ' + tab, e); } }
    $id('rbMain').innerHTML = `<section class="rb-scr${lookOn ? ' lk-scr' : ''}"${lookOn ? ' data-s4h="1" data-s4c3="1" data-s4t3="1" data-s4g="1"' : ''}>${html}</section>`; wire(M); if (lookOn && window.TOPS_LOOK_WIRE) { try { TOPS_LOOK_WIRE(tab, M, lookApi); } catch (e) { console.warn('look wire', e); } } if (S3) { try { S3.wire(); } catch (e) { console.warn('s3 wire', e); } }
  }
  /* ---------- Tonight (live data) ---------- */
  function tonight(M) {
    const { c, t, sn, n, rows, yi } = M;
    const oppPt = (() => { try { const L = n.oppName2 ? oppLookFor(n) : oppLookRb(n); return L ? V.portrait(L, n.oppName2 || n.oppName, c.tier, 0) : ''; } catch (e) { return ''; } })();
    const mePt = (() => { try { return V.portrait(save.look, save.name, c.tier, 0); } catch (e) { return ''; } })();
    const wk = sn ? Math.min(sn.week, sn.len) : 1, kick = sn && !sn.ko ? `${t.n} · week ${wk} of ${sn.len}` : sn && sn.ko ? `${t.n} · round ${wk} of ${sn.len}` : t.n;
    const cost = (c.run || n.intro) ? { fee: 0, trav: 0 } : { fee: FIXPAY[c.tier][2], trav: c.travelCredit > 0 ? 0 : ((typeof TRAVEL !== 'undefined' && TRAVEL[c.tier]) || 0) },   /* same as career3 fixtureCost */ tot = cost.fee + cost.trav, short = tot > c.bank;
    const fp = FIXPAY[c.tier], winTxt = n.intro ? 'a place in the team' : sn && sn.ko ? 'the next round' : `+2 pts · ${money(fp[0] + fp[3])}`;
    const hero = `<div class="rb-hero" style="height:262px"><div class="rb-im" style="background:${oppHeroBg(n, c.tier)}"></div><div class="rb-sh2" style="background:linear-gradient(180deg,rgba(10,12,14,0) 36%,rgba(10,12,14,.7) 64%,rgba(10,12,14,.96) 100%),linear-gradient(90deg,rgba(10,12,14,.55) 0,rgba(10,12,14,0) 48%)"></div><div class="rb-tx"><span class="rb-kick">${esc(kick)}</span><span class="rb-big" style="font-size:40px">vs ${esc(n.oppName)}</span><span class="rb-win">Win: ${esc(winTxt)}</span></div></div>`;
    const me = M.form, op = n.oppAvg, tot2 = (me || op) + op;
    const h2h = `<div class="rb-line">${me != null ? `You ${me} (last ${(c.tierAvgs || []).length})` : (n.intro ? 'Your fill-in night' : 'Your first average comes tonight')} · <span style="white-space:nowrap">${n.oppName2 ? 'Them' : esc(String(n.oppName || '').split(' ')[0])} · avg ${op}</span> · Best of ${n.legs}</div>`;
    const cta = short
      ? `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.cash}</span><div style="flex:1;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${money(tot - c.bank)} short of the ${money(tot)} entry</span><div class="rb-chips">${chip('Entry ' + money(tot))}${chip('You have ' + money(c.bank), 'l')}</div></div></div><div class="rb-bar"><i style="width:${Math.min(100, c.bank / tot * 100)}%"></i></div></div><button class="rb-primary" type="button" id="rbMoney"><b>Play the money match</b><small>Back room · best of 1</small></button>`
      : `<button class="rb-primary" type="button" id="rbGo"><b>Play tonight · ${tot ? money(tot) : 'Free'}</b><small>${tot ? `Leaves ${money(c.bank - tot)}` : 'Free entry'}</small></button>`;
    let season = '';
    if (rows && yi >= 0) { const gap = yi <= 1 ? 0 : rows[1].pts - rows[yi].pts; season = `<button class="rb-link" type="button" id="rbSeason">Week ${wk} of ${sn.len} · ${ord(yi + 1)}${yi <= 1 ? ' · promotion places' : ` · ${gap} pt${gap === 1 ? '' : 's'} off 2nd`} ›</button>`; }
    const used = !!(sn && sn.side), nd = nextDart(M.v.lv);
    const side = n.intro ? '' : `<div class="rb-g2 rb-tiles"><button class="rb-card rb-tile" type="button" id="rbMoneyTile" ${used ? 'disabled' : ''}><span class="rb-t1">Money match${used ? '' : ' · ' + money(MM_PAY[c.tier] || 30)}</span><span class="rb-sub">${used ? 'Used this week' : 'Play a mate in the back room'}</span></button><button class="rb-card rb-tile" type="button" id="rbNext"><span class="rb-t1">Shop</span><span class="rb-sub">${nd ? 'Next dart: ' + esc(nd.b.n.replace(/ \d+g$/, '').replace(/^(Harrows|Red Dragon|Target|Shot|Winmau|Unicorn) /, '')) + ' · Lv ' + nd.lv : 'Next level: ' + (M.v.lv + 1)}</span>${nd ? `<span class="rb-tdart" style="background-image:url(${dartImg(nd.b, 'ds')})"></span>` : ''}</button></div>`;
    return hero + h2h + cta + season + side;
  }
  /* ---------- Season (live data) ---------- */
  function season(M) {
    const { c, t, sn, rows, yi } = M;
    const road = TIERS.map((x, i) => `${i ? '<span class="rb-ln"></span>' : ''}<div class="rb-st ${i < c.tier ? 'rb-done' : i === c.tier ? 'rb-now' : ''}"><i></i><span>${esc(x.n.replace(/ singles| league/i, ''))}</span></div>`).join('');
    const roadCard = `<div class="rb-card">${sh('Road to the Palace')}<div class="rb-road">${road}</div></div>`;
    if (!sn) return `<div class="rb-card"><span class="rb-t2">No season running yet</span><span class="rb-sub">Win your fill-in night and the league season starts.</span></div>` + roadCard;
    const wk = Math.min(sn.week, sn.len), left = Math.max(0, sn.len - wk + (sn.done ? 0 : 1) - 1);
    let head;
    if (sn.ko) head = `<div class="rb-card" style="flex-direction:row;align-items:center;gap:14px"><div class="rb-ring">${ring(wk / sn.len, wk, 64, 'ROUND')}</div><div style="flex:1;display:flex;flex-direction:column;gap:4px"><span class="rb-t1">${esc(t.n)}</span><span class="rb-sub">Round ${wk} of ${sn.len} · lose and you're out</span></div></div>`;
    else { const gap = yi <= 1 ? 0 : rows[1].pts - rows[yi].pts; head = `<div class="rb-card" style="flex-direction:row;align-items:center;gap:14px"><div class="rb-ring">${ring(wk / sn.len, wk, 64, 'WEEK')}</div><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px"><span class="rb-t1">${yi >= 0 ? ord(yi + 1) + ' · ' : ''}${esc(t.n)}</span><span class="rb-sub">${yi <= 1 ? 'In the promotion places' : gap + ' pt' + (gap === 1 ? '' : 's') + ' off 2nd'} · ${left} week${left === 1 ? '' : 's'} left</span><div class="rb-chips">${chip(IC.up + ' Top two go up')}</div></div></div>`; }
    const tbl = rows ? `<div class="rb-card">${sh('Table')}<div class="rb-sub" style="display:grid;grid-template-columns:24px 1fr 28px 34px;gap:8px;font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--ink3)"><span>#</span><span>Player</span><span style="text-align:right">P</span><span style="text-align:right">Pts</span></div><div class="rb-tbl">${rows.map((r, i) => `${i === 2 ? '<div class="rb-cutl"><span>Top two go up</span></div>' : ''}<div class="rb-tr ${r.you ? 'rb-me' : ''}"><span class="rb-p">${i + 1}</span><span>${esc(r.you ? (save.name || 'You') : r.name)}</span><span class="rb-r rb-p">${r.p || 0}</span><span class="rb-r">${r.pts || 0}</span></div>`).join('')}</div></div>` : '';
    const next = sn.fixtures && sn.fixtures[sn.week] ? `<div class="rb-card" style="flex-direction:row;align-items:center;gap:12px"><span class="rb-face" style="background:#2b3135"></span><div style="flex:1;display:flex;flex-direction:column;gap:2px"><small class="rb-kick" style="font-size:11px">After tonight · week ${sn.week + 1}</small><span class="rb-t2">vs ${esc(sn.fixtures[sn.week])}</span></div></div>` : '';
    return head + tbl + roadCard + next;
  }

  /* ---------- Locker (live data; the only write is the game's own TOPS_spend on a + tap) ---------- */
  const DART_PHOTO = { assassin: 1, supergrip: 1, razor: 1, vapor8: 1, zen: 1, asp: 1, littler: 1 };   // generated product shots; the other darts use the game's own render
  function dartImg(b, kind) { if (DART_PHOTO[b.id]) return `${IMG}${kind}_${b.id}.jpg`; try { return V.dartShot(save.flight, Object.assign({ barrel: b }, setupParts())); } catch (e) { return ''; } }
  function nextDart(lv) { const G = window.TOPS_GATE; if (!G) return null; let best = null; BARRELS.forEach(b => { const n = G.LV[b.id]; if (n && !G.EXCL[b.id] && n > lv && !(save.owned || []).includes(b.id) && !(save.v12ent || []).includes(b.id) && (!best || n < best.lv)) best = { lv: n, b }; }); return best; }
  // Locker hero (roll-out 2, Hayden 09:05): a generated locker room with the player from behind, wearing his real shirt colour (recoloured in
  // code), so it always matches the Wearing tile; a woman's version when the player's character is a woman. Not a portrait: the face and hair
  // are the photo's. While the recolour runs (or if it fails) the tier scene shows.
  /* v3 switch-on (Director doc 69): with ?v3=1 the player is the v3 figure, so the Locker hero and reward photos use the v3 look (save.vlook:
     its shirt, else the base's default; Mia or a female build is the woman's photo), not the legacy look (that was the blue shirt). */
  const v3Look = () => { if (!window.TOPS_V3FLAG || !save.vlook || typeof save.vlook !== 'object') return null; const v = save.vlook, B = (window.TOPS_S3_LABLOOKS || {})[v.base] || {};
    const c = v.shirt != null ? v.shirt : B.shirt, hex = c == null ? null : (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : String(c)).toLowerCase();
    return { hex: /^#[0-9a-f]{6}$/.test(hex || '') ? hex : null, fem: v.base === 'mia' || (v.body || B.body) === 'female' }; };
  const meFem = () => { const v = v3Look(); return v ? v.fem : isFemModel(save.look || {}, save.name || ''); };
  const myShirt = () => { const v = v3Look(); return (v && v.hex) || (save.look && save.look.shirt) || '#1c1c1c'; };
  /* Director doc 74 (Producer 22 Nov 07:14): under v3 the Locker hero is the player's OWN figure (V.heroShot of save.look: every creator choice
     and the real shirt colour, so a Mia player sees Mia) at the Kauri Arms locker (lk_plate.jpg: the same locker with the photo's person taken
     out). No recolour, no masks, no fixed man/woman photo. Until the render is ready the tier's venue shows (the plate never shows alone: its
     filled-in patch is where the figure stands), and the card fills in when it is. TOPS_LK74 = 0 brings back the photos. V is a script-level
     const, not on window. */
  const v3Lk = () => !!window.TOPS_V3FLAG && window.TOPS_LK74 !== 0 && typeof V !== 'undefined' && !!V.heroShot;
  /* one render per look: heroShot draws and reads back the figure on every call, and the Locker redraws on every tab change */
  let lkMemo = { k: '', u: '' }; const lkFig = tier => { const k = JSON.stringify([save.look, save.vlook, save.name, tier | 0, save.flight]); if (lkMemo.k === k && lkMemo.u) return lkMemo.u;
    let u = ''; try { u = V.heroShot(save.look, save.name || 'You', tier | 0, save.flight) || ''; } catch (e) { u = ''; } if (u) lkMemo = { k, u }; return u; };
  /* the figure is its own layer over the plate (not a background), so it can sit in the room (ChatGPT 8.0 framing pass, Producer 09:34):
     - headroom by framing, not by shrinking: the render's own highest point (hair, bun, cap; read from its alpha once per look) is placed
       LK_HEAD px below the card top, so every look gets the same headroom at every width;
     - a light falloff painted on the figure only (masked by its own alpha): warm toward the locker lamp, darker low and away from it;
     - a restrained contact shadow and a soft shadow onto the locker (rb/s3.css), under the name's shade so the name always reads. */
  const LK_HEAD = 10, LK_EXTRA = 40;   // px of headroom above the highest point; px the figure runs past the card bottom (waist-up)
  const lkPlate = scene => `radial-gradient(ellipse 24% 26% at 70% 100%,rgba(8,5,3,.62) 0,rgba(8,5,3,.3) 55%,rgba(8,5,3,0) 100%),radial-gradient(ellipse 22% 55% at 76% 40%,rgba(30,17,10,.62) 0,rgba(30,17,10,.35) 55%,rgba(30,17,10,0) 100%),radial-gradient(ellipse 30% 75% at 66% 52%,rgba(14,9,6,.6) 0,rgba(14,9,6,.36) 45%,rgba(14,9,6,0) 100%),url(${s3img(IMG + 'lk_plate.jpg')}) 80% 30%/cover no-repeat,${scene}`;
  const lkTop = {};   // render url -> [highest opaque row / height, width / height]
  const lkMeasure = (u, done) => { if (lkTop[u]) return done(lkTop[u]); const im = new Image(); im.onload = () => { let top = 0, ar = im.width / im.height || .8;
      try { const c = document.createElement('canvas'), w = 120, h = Math.round(120 / ar); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h).data; find: for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { top = y / h; break find; } } catch (e) {}
      lkTop[u] = [top, ar]; done(lkTop[u]); }; im.onerror = () => done([0, .8]); im.src = u; };
  const lkPlace = (w, u, m) => { const card = w.parentNode, H = (card ? card.clientHeight : 170) + LK_EXTRA; w.style.height = H + 'px'; w.style.width = Math.round(H * m[1]) + 'px';
    w.style.top = Math.round(LK_HEAD - m[0] * H) + 'px'; w.querySelector('img').src = u; const sh = w.querySelector('.rb-lkshade'); sh.style.webkitMaskImage = sh.style.maskImage = `url(${u})`;
    const ca = w.querySelector('.rb-lkcast'); if (ca) ca.style.webkitMaskImage = ca.style.maskImage = `url(${u})`; const ri = w.querySelector('.rb-lkrim'); if (ri) ri.style.webkitMaskImage = ri.style.maskImage = `url(${u}),url(${u})`; w.hidden = false; };
  const lkFigTag = () => `<div class="rb-lkfig" id="rbLkFig" hidden><i class="rb-lkcast"></i><img alt=""><i class="rb-lkshade"></i><i class="rb-lkrim"></i></div>`;
  /* Q&D 22 Nov: V.heroShot gives '' while the figure would be the stand-in (S3 rig file not in yet); when the rig lands the game's avatar
     refresh ('tops-avatars') fills a Locker still showing the plain room, however long the file took */
  let lkAgain = null; document.addEventListener('tops-avatars', () => { const w = $id('rbLkFig'); if (lkAgain && w && w.hidden && v3Lk()) lkAgain(); });
  let lkWait = 0; const v3LockerBg = (tier, scene) => { clearTimeout(lkWait); let n = 0;
    const again = () => { const e = $id('rbLkHero'), w = $id('rbLkFig'); if (!e || !w) { if (++n < 24) lkWait = setTimeout(again, 60); return; } const u = lkFig(tier);
      if (u) { lkMeasure(u, m => { if ($id('rbLkFig') !== w) return; e.style.background = lkPlate(scene); lkPlace(w, u, m); e.dataset.lk74 = 1; }); return; } if (++n < 24) lkWait = setTimeout(again, 500); };
    lkAgain = () => { n = 0; clearTimeout(lkWait); again(); }; lkWait = setTimeout(again, 0); return lkFig(tier) && lkTop[lkMemo.u] ? lkPlate(scene) : scene; };
  const lockerHeroBg = tier => { const scene = `url(${sceneImg(tier)}) 50% 40%/cover no-repeat`; const hex = myShirt();
    if (v3Lk()) return v3LockerBg(tier, scene);
    if (window.TOPS_S3FLAG && !(window.TOPS_S3_HAVE || []).includes('assets/rb/lk_m_mask.png')) return `url(${IMG}${meFem() ? 'lk_f' : 'lk_m'}.jpg) 80% 30%/cover no-repeat,${scene}`;   /* S3: recolour only once the Vinyl Locker has its shirt masks (s3-art has them); otherwise the plain redo or placeholder */
    const u = recolour(meFem() ? 'lk_f' : 'lk_m', hex, '', url => { const e = $id('rbLkHero'); if (e && url) e.style.background = s3img(`url(${url}) 80% 30%/cover no-repeat,${scene}`); });   /* EXP-S3-BINDER: Chromium skips the style setter patch, so the switch runs here */
    return u ? `url(${u}) 80% 30%/cover no-repeat,${scene}` : scene; };
  function yourGame(M) {
    const { t } = M;
    let game = '';
    const A = window.TOPS_ST2_API, st = window.TOPS_st && TOPS_st();
    if (A && st && window.TOPS_ST2 && TOPS_ST2()) {
      const kp = A.kitPts(), cap = Math.min(85, A.capNow()), seg10 = x => Math.round(Math.max(0, Math.min(cap, x)) / cap * 10);
      const rows = A.STATS.map(x => { const me = st.v[x.id], k = kp[x.id] || 0, f = seg10(me), g = Math.max(0, seg10(me + k) - f); return `<div class="rb-stt"><span>${esc(x.n)}</span>${meter(10, f, { ghost: g })}<b>${me + k}</b><button class="rb-plus" type="button" data-st="${x.id}" aria-label="Add a point to ${esc(x.n)}" ${st.bank > 0 && me < cap ? '' : 'disabled'}>+</button></div>`; }).join('');
      game = `<div class="rb-card">${sh('Your game')}${st.bank > 0 ? `<div class="rb-chips">${chip(st.bank + ' point' + (st.bank > 1 ? 's' : '') + ' to spend · tap +', 'g')}</div>` : ''}${rows}<div class="rb-mlab"><span><span class="rb-key rb-kf"></span>You</span><span><span class="rb-key rb-kg"></span>From your kit</span><span>Cap ${cap} at ${esc(t.n.replace(/ singles| league/i, ''))}</span></div></div>`;
    }
    return game;
  }
  function locker(M) {
    const { c, v } = M;
    const seg = `<div class="rb-seg" role="tablist">${[['load', 'Loadout'], ['stats', 'Stats'], ['cards', 'Cards'], ['troph', 'Trophies']].map(([a, b]) => `<button type="button" role="tab" aria-selected="${lk === a}" data-lk="${a}">${b}</button>`).join('')}</div>`;
    if (lk === 'stats') return seg + (window.TOPS_MENU2 ? yourGame(M) : '') + stats(M);
    if (lk === 'cards') return seg + cards(M);
    if (lk === 'troph') { const sh = S3 && S3.shelf ? S3.shelf() : null; return seg + (sh || trophies(M)); }   /* EXP-IDLE 3: the Season 3 shelf (behind s3x=1), else the old list */
    const t = M.t, title = v.title || '', nd = nextDart(v.lv);
    const hero = `<div class="rb-hero" style="height:170px"><div class="rb-im" id="rbLkHero" data-base="${v3Lk() ? 'lk74' : meFem() ? 'lk_f' : 'lk_m'}" style="background:${lockerHeroBg(c.tier)}"></div>${v3Lk() ? lkFigTag() : ''}<div class="rb-sh2" style="background:linear-gradient(90deg,rgba(10,12,14,.9) 0,rgba(10,12,14,.25) 62%,rgba(10,12,14,0) 80%)"></div><div class="rb-tx" style="right:42%"><span class="rb-big" style="font-size:32px">${esc(M.name)}</span><span class="rb-sub">${title ? esc(title) + ' · ' : ''}${esc(t.n)}</span></div></div>`;
    const lvl = `<div class="rb-card" style="flex-direction:row;align-items:center;gap:14px"><div class="rb-ring">${ring(M.pct, v.lv)}</div><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${M.need - v.xp} XP to level ${v.lv + 1}</span>${nd ? `<div style="display:flex;align-items:center;gap:8px"><div class="rb-slot rb-dart rb-r8" style="width:84px;flex:0 0 84px"><div class="rb-im" style="background-image:url(${dartImg(nd.b, 'ds')})"></div></div><span class="rb-sub" style="font-size:12.5px">${nd.lv === v.lv + 1 ? 'Next level' : 'Level ' + nd.lv}: ${esc(nd.b.n.replace(/ \d+g$/, ''))} unlocks</span></div>` : ''}</div></div>`;
    const game = window.TOPS_MENU2 ? '' : yourGame(M);   /* menu2: the five throwing bars live on Stats, not Loadout (ChatGPT audit 6 Dec) */
    const b = barrel(), shirt = (save.look && save.look.shirt) || '';
    const kit = `<div class="rb-sh" style="margin-top:2px"><h3>Kit</h3></div><div class="rb-g2"><button class="rb-card" type="button" data-go="shop" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot rb-sq" style="background:var(--dartbg)"><div class="rb-im" style="background-image:url(${dartImg(b, 'ds')});background-size:92% auto"></div><span class="rb-chip rb-ok" style="position:absolute;left:8px;top:8px">Equipped</span></div><div style="padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px"><small class="rb-kick" style="font-size:11px">Darts</small><span class="rb-t2" style="font-size:14px">${esc(b.n)}</span><span class="rb-sub" style="font-size:12.5px">Change in Shop ›</span></div></button><div class="rb-card" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot rb-sq"><div class="rb-im" style="background-image:${shirt ? `linear-gradient(${shirt},${shirt}),` : ''}url(${IMG}shirt.jpg);${shirt ? 'background-blend-mode:color,normal' : ''}"></div><span class="rb-chip rb-ok" style="position:absolute;left:8px;top:8px">Wearing</span></div><div style="padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px"><small class="rb-kick" style="font-size:11px">Shirt</small><span class="rb-t2" style="font-size:14px">Your colours</span><span class="rb-sub" style="font-size:12.5px">New ones every 5 levels</span></div></div></div>`;
    return seg + hero + lvl + game + kit;
  }
  function stats(M) {
    const { c } = M, b = c.best || {}, played = (c.wins || 0) + (c.losses || 0), avg = c.darts ? c.pts / c.darts * 3 : 0, A = c.tierAvgs || [];
    if (!played) return `<div class="rb-card"><span class="rb-t2">Your numbers start here</span><span class="rb-sub">Play your first fixture to record an average, high finish and best visit.</span></div>`;
    const tl = (k, v, s) => `<div class="rb-tl"><small>${k}</small><b class="rb-num">${v}</b><span class="rb-sub">${s}</span></div>`;
    const tiles = `<div class="rb-tile4">${tl('Average', avg.toFixed(1), 'Career · ' + played + ' match' + (played === 1 ? '' : 'es'))}${tl('Record', `${c.wins}–${c.losses}`, (c.streak || 0) + ' in a row now')}${tl('180s', c.t180 || 0, 'Best visit ' + (b.visit || '–'))}${tl('Best leg', b.leg < 99 ? b.leg : '–', b.leg < 99 ? 'darts' : 'not yet')}</div>`;
    let form = '';
    if (A.length >= 2) { const w = 320, h = 80, lo = Math.min(...A, avg) - 5, hi = Math.max(...A, avg) + 5, xs = i => 16 + i * ((w - 32) / (A.length - 1)), ys = x => 4 + h - (x - lo) / (hi - lo) * h;
      form = `<div class="rb-card">${sh('Form · last ' + A.length + ' matches')}<svg viewBox="0 0 ${w} ${h + 8}" style="width:100%;height:auto" role="img" aria-label="Match averages ${A.join(', ')}"><line x1="0" x2="${w}" y1="${ys(avg)}" y2="${ys(avg)}" stroke="#a0a6a3" stroke-dasharray="4 4" opacity=".8"/><polyline fill="none" stroke="#f3f4f2" stroke-width="2.5" stroke-linejoin="round" points="${A.map((x, i) => xs(i) + ',' + ys(x)).join(' ')}"/>${A.map((x, i) => `<circle cx="${xs(i)}" cy="${ys(x)}" r="${i === A.length - 1 ? 5 : 3}" fill="${i === A.length - 1 ? '#d7232d' : '#f3f4f2'}"/><text x="${xs(i)}" y="${ys(x) - 9}" fill="#aeb4b1" font-size="11" text-anchor="middle">${x}</text>`).join('')}</svg><div class="rb-mlab"><span>Oldest</span><span>- - ${avg.toFixed(1)} career</span><span>Last match</span></div></div>`; }
    const rec = (k, v) => `<div class="rb-mlab" style="font-size:14px;color:var(--ink)"><span>${k}</span><b>${v}</b></div>`;
    const recs = `<div class="rb-card" style="gap:8px">${sh('Records')}${rec('Highest checkout', b.hf || '–')}${rec('Best match average', b.avg ? b.avg.toFixed(1) : '–')}${rec('v Deano', `${c.rivalW || 0}–${c.rivalL || 0}`)}</div>`;
    return tiles + form + recs;
  }

  /* ---------- Shop (live data). Buy and Equip press the game's own shop row (rendered off-screen by showShop),
     so price, level gates, sponsor sets, the bank and the save stay entirely the game's (v12 buyBtn → buyBarrel; owned row → equip). ---------- */
  const bPts = b => { const acc = Math.round((5.6 - b.base) / 1.8 * 7); return { sc: acc, fi: acc, rh: Math.round((b.tol - 1) / .15 * 6), ct: Math.round((1.25 - b.sway) / .6 * 7) }; };   // same formula as the game's v09 barrelPts (display only)
  /* S4 (?s4=1) KIT IS LOOKS ONLY (Producer 29 Nov 20:04): every dart, shaft, flight and point throws the same (v09 TOPS_KIT_NEUTRAL), so
     the shop says so plainly and its copy talks about looks, never about spread, window or sway. Gear that only ever sold a stat (the
     coaching session, the practice board) isn't sold. Off: the shop is exactly as before. */
  const S4K = () => !!(window.TOPS_S4FLAG && window.TOPS_KIT_NEUTRAL);
  const LOOK_COPY = {
    assassin: 'Brass starter set. Where everyone begins.', neutron: 'Brass with a ringed grip. Plain and honest.',
    corexl: 'Entry tungsten. The first set that looks the part.', supergrip: 'Micro-grip tungsten in gunmetal.',
    razor: 'Razor-cut grip, 85% tungsten.', vapor8: 'Slim 90% tungsten, black and silver.', zen: 'Kiwi-made 90% tungsten. Clean lines.',
    mvg: 'Michael van Gerwen signature. Onyx coating.', asp: 'Nathan Aspinall signature. Scalloped grip.',
    ga: 'Gary Anderson signature. Straight and smooth.', littler: 'Luke Littler signature. The Nuke’s own.',
    power: 'Phil Taylor signature. Sixteen world titles of heritage.',
    'shaft:short': '35 mm nylon. A short, tidy profile.', 'shaft:med': '41 mm nylon. The default.', 'shaft:long': '48 mm. A long, classic profile.',
    'shaft:carbon': 'Carbon weave in matte black.', 'shaft:spin': 'Rotating top in blue anodised alloy.',
    'flight:standard': 'Standard shape. The default.', 'flight:slim': 'Slim shape. The pros’ look.', 'flight:kite': 'Kite shape. Stands out on stage.', 'flight:pear': 'Pear shape. Between standard and slim.',
    'point:std': 'The default.', 'point:long': 'Longer 41 mm steel.', 'point:black': 'Grip-cut, black finish.', 'point:gold': 'Titanium gold. Shines on stage.',
    'gear:case': 'Pro case with spare shafts. Looks the part on stage.', 'gear:shirt': 'Unlocks shirt patterns and extra colours in the creator.' };
  const KITFX_ON = () => !!window.TOPS_S4KIT;
  const LOOK_LINE0 = 'Looks only. Every dart throws the same: your levels decide your darts, and kit changes how you look on the oche.';
  const lookLine = () => KITFX_ON() ? 'Every part trades something: a little more of one thing, a little less of another. No part is an upgrade, and the fine print is on each part.' : LOOK_LINE0;
  const lookS = (k, it) => S4K() && LOOK_COPY[k] ? LOOK_COPY[k] : (it && it.s) || '';
  const GEAR_S4_HIDE = ['coach', 'board'];   // stat-only gear: not sold in S4 (anything already bought stays in the save, with no effect)
  function dState(b) { const G = window.TOPS_GATE, own = (save.owned || []).includes(b.id), eq = save.barrel === b.id || (!save.barrel && b.id === BARRELS[0].id), g = !own && G ? G.gateBarrel(b) : null; return { own, eq, g, sp: !!(g && g.sp), lockLv: g && g.lv && !g.res ? g.lv : 0, res: !!(g && g.res), cost: price(b.price) }; }
  /* Round 2 #1 (Hayden 06:05): Setup & gear in the new look, inside Shop (no old Store shell, no second bottom nav). Data is the game's own
     (SHAFTS, FSHAPES, POINTS, FLIGHTS, GEAR, kit points); every pick or buy presses the game's own control, rendered off-screen by showShop, so
     prices, the bank, ownership and the save stay the game's. */
  const shopSeg = () => `<div class="rb-seg" role="tablist"><button type="button" role="tab" aria-selected="${shopSub !== 'setup'}" data-sub="darts">Darts</button><button type="button" role="tab" aria-selected="${shopSub === 'setup'}" data-sub="setup">Setup &amp; gear</button></div>`;
  const SETUP_KEYS = () => [['flight', 'Flight shape', typeof FSHAPES !== 'undefined' ? FSHAPES : []], ['shaft', 'Shaft', typeof SHAFTS !== 'undefined' ? SHAFTS : []], ['point', 'Point', typeof POINTS !== 'undefined' ? POINTS : []]];
  const partState = (key, it) => { const own = (save.ownedSetup || []).includes(key + ':' + it.id) || it.price === 0, cur = ((save.setup || {})[key] || (key === 'flight' ? 'standard' : key === 'shaft' ? 'med' : 'std')) === it.id, cost = price(it.price), bank = career() ? career().bank : 0; let gate = null; try { gate = !own && window.TOPS_GATE && TOPS_GATE.gatePart ? TOPS_GATE.gatePart(key, it.id) : null; } catch (e) {} return { own, cur, cost, gate, short: !own && !gate && bank < cost ? cost - bank : 0 }; };  // level gate = the game's own (v12 PART_LV)
  // one purchase per 700 ms across re-renders (ChatGPT P1: the guard must outlive the binding); a refused buy frees it at once
  // why a part buy didn't go through, in plain words (never just "the shop said no"); nothing is ever charged when it fails
  const partWhy = (key, id) => { try { const L = { shaft: SHAFTS, flight: FSHAPES, point: POINTS }[key], it = L && L.find(x => x.id === id); if (!it) return 'That part isn\'t in the Store any more. Nothing was charged.';
      const g = window.TOPS_GATE && TOPS_GATE.gatePart(key, id); if (g && g.lv) return 'Unlocks at level ' + g.lv + '. Nothing was charged.'; if (g && g.sp) return 'That one comes with a sponsor deal. Nothing was charged.';
      const c = career(), p = typeof price === 'function' ? price(it.price) : it.price; if (c && c.bank < p) return 'You need ' + money(p - c.bank) + ' more. Nothing was charged.'; } catch (e) {}
    return 'That didn\'t go through. Nothing was charged. Try it again.'; };
  let buyAt = 0; const buyOnce = () => { const t = Date.now(); if (t < buyAt) return false; buyAt = t + 700; return true; }, buyFree = () => { buyAt = 0; };
  function setup(M) {
    // round 2 #1 as approved (r2 card 1): your setup (dart + the five kit stats as thin bars), then one list (Flights, Shafts, Points, Gear) that opens in place
    const b = barrel(); let img = ''; try { img = V.dartShot(save.flight, Object.assign({ barrel: b }, setupParts())); } catch (e) { img = dartImg(b, 'ds'); }
    const A = window.TOPS_ST2_API, st = window.TOPS_st && TOPS_st(); let bars = '';
    if (A && st && window.TOPS_ST2 && TOPS_ST2()) { const kp = A.kitPts(), cap = Math.min(85, A.capNow()), pc = x => Math.max(0, Math.min(100, x / cap * 100)); bars = `<div class="rb-sbars">${A.STATS.map(x => { const me = st.v[x.id], k = kp[x.id] || 0; return `<div class="rb-sbr"><span>${esc(x.n)}</span><div class="rb-sbar"><i class="rb-f" style="width:${pc(me)}%"></i>${k > 0 ? `<i class="rb-gh" style="width:${pc(me + k) - pc(me)}%"></i>` : ''}</div><b class="rb-num">${me + k}</b></div>`; }).join('')}</div>`; }
    const hero = `<div class="rb-card">${sh('Your setup · ' + esc(b.n))}<div class="rb-slot rb-dart rb-r8" style="aspect-ratio:3.2/1;background:var(--dartbg)"><div class="rb-im" style="background-image:url(${img});background-size:92% auto"></div></div>${S4K() ? `<span class="rb-sub" id="rbLooksOnly">${lookLine()}</span>` : ''}${bars}</div>`;
    const msg = shopMsg ? `<div class="rb-card" role="status" style="padding:10px 14px"><span class="rb-sub">${esc(shopMsg)}</span></div>` : ''; shopMsg = '';
    const thumb = `<span class="rb-slot rb-dart rb-r8 rb-sth" style="background:var(--dartbg)"><span class="rb-im" style="background-image:url(${img});background-size:96% auto"></span></span>`;
    const row = (key, title, sub, right, open, body) => `<div class="rb-strow"><button type="button" class="rb-acc" data-acc="${key}" aria-expanded="${open}">${key === 'gear' ? `<span class="rb-slot rb-r8 rb-sth"><span class="rb-im" style="background-image:url(${IMG}backroom.jpg);background-position:70% 50%"></span></span>` : thumb}<span class="rb-optx"><b>${title}</b><small>${sub}</small></span>${right}<span class="rb-chev" style="transform:rotate(${open ? 90 : 0}deg)">›</span></button>${open ? `<div class="rb-opts">${body}</div>` : ''}</div>`;
    const opt = (key, it) => { const p = partState(key, it); const right = p.cur ? chip('Using', 'ok') : p.own ? chip('Owned', 'ok') : p.gate ? chip(IC.lock + ' Level ' + p.gate.lv + ' · ' + money(p.cost), 'l') : p.short ? chip(money(p.cost) + ' · ' + money(p.short) + ' short', 'l') : `<span class="rb-buyp">${money(p.cost)}</span>`; return `<button type="button" class="rb-opt" data-part="${key}" data-pid="${it.id}" aria-pressed="${p.cur}" ${p.short || p.gate ? 'aria-disabled="true"' : ''}><span class="rb-optx"><b>${esc(it.n)}</b><small>${esc(lookS(key + ':' + it.id, it))}</small></span>${right}</button>`; };
    const owned = (key, list) => list.filter(it => partState(key, it).own || partState(key, it).cur).length;
    const cur = (key, list) => list.find(it => partState(key, it).cur) || list[0];
    const L = Object.fromEntries(SETUP_KEYS().map(([k, , l]) => [k, l]));
    // Flights: colour and shape together
    const flights = (typeof FLIGHTS !== 'undefined' ? FLIGHTS : []).concat((window.C3 && C3.lvFlights ? C3.lvFlights() : []).filter(c => !FLIGHTS.includes(c)));
    const fcur = save.flightCustom ? save.flight : null, fs = cur('flight', L.flight);
    const fBody = `<div class="rb-stsub"><small class="rb-kick">Colour</small><div class="rb-sw" role="group" aria-label="Flight colour"><button type="button" class="rb-swb rb-swset" data-fl="set" aria-pressed="${!fcur}" aria-label="The set's own flights">Set</button>${flights.map(c => `<button type="button" class="rb-swb" data-fl="${esc(c)}" aria-pressed="${fcur === c}" aria-label="${esc(c)}" style="background:${esc(c)}"></button>`).join('')}</div></div><div class="rb-stsub"><small class="rb-kick">Shape</small></div>` + L.flight.map(it => opt('flight', it)).join('');
    const fRow = fs ? row('flight', 'Flights', esc(fs.n.replace(/^(Target|Harrows|Winmau|Red Dragon|Unicorn|Shot|L-Style) /, '')) + ' · ' + (fcur ? 'your colour' : 'set colours'), chip(owned('flight', L.flight) + ' owned'), setOpen === 'flight', fBody) : '';
    // the approved card's chips (Hayden 14:29 "finish chips first"): a part row says what your part gives (its kit points against the default part,
    // the game's own kitPts), gear says how many items you can buy now. Read like the game's kitWith(): the setup is swapped and restored in one call.
    const gives = (key, list, c0) => { try { if (!A || !A.kitPts || !c0) return ''; const def = list.find(x => /\bthe default\b/i.test(x.s || ''));
      if (!def || def.id === c0.id) return '';   // no part says it is the default: show nothing rather than guess a baseline (ChatGPT P2)
      const ss = save.setup, now = A.kitPts(); let base; try { save.setup = Object.assign({}, ss || {}, { [key]: def.id }); base = A.kitPts(); } finally { save.setup = ss; }
      const ds = A.STATS.map(x => ({ d: (now[x.id] || 0) - (base[x.id] || 0), n: x.n.toLowerCase() })).filter(x => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
      const up = ds.find(x => x.d > 0), dn = ds.find(x => x.d < 0), txt = x => (x.d > 0 ? '+' : '\u2212') + Math.abs(x.d) + ' ' + esc(x.n);
      // a trade-off shows both sides so the cost is never hidden (ChatGPT 14:40): "+3 rhythm · −1 control"; all-positive green, all-negative plain
      if (up && dn) return chip(`<span class="rb-up">${txt(up)}</span> · ${txt(dn)}`, 'x');
      return up ? chip(txt(up), 'g') : dn ? chip(txt(dn)) : ''; } catch (e) { return ''; } };
    const pRow = (key, title) => { const c0 = cur(key, L[key]); return c0 ? row(key, title, esc(c0.n.replace(/^(Target|Harrows|Winmau|Red Dragon|Unicorn|Shot|L-Style) /, '')), gives(key, L[key], c0), setOpen === key, L[key].map(it => opt(key, it)).join('')) : ''; };
    const gear = (typeof GEAR !== 'undefined' ? GEAR : []).filter(it => !S4K() || !GEAR_S4_HIDE.includes(it.id)), gBank = career() ? career().bank : 0,
      gCan = it => !!career() && gearCount(it.id) < (it.rep || 1) && gBank >= it.price,   // the game's own buy test (showShop gearList onclick): not maxed, career, bank >= price; no level gate or discount on gear
      gOpen = setOpen === 'gear', gOwned = gear.filter(it => gearCount(it.id) >= (it.rep || 1)).length;
    // the rows use the same gCan as the chip, so a row's buy price and the "N new" chip can never disagree (ChatGPT P2)
    const gBody = gear.map(it => { const cnt = gearCount(it.id), max = it.rep || 1, own = cnt >= max, short = !own && !gCan(it) ? Math.max(0, it.price - gBank) : 0; const right = own ? chip('Owned', 'ok') : short ? chip(money(it.price) + ' · ' + money(short) + ' short', 'l') : `<span class="rb-buyp">${money(it.price)}</span>`; return `<button type="button" class="rb-opt" data-gear="${it.id}" aria-pressed="${own}" ${own || short ? 'aria-disabled="true"' : ''}><span class="rb-optx"><b>${esc(it.n)}${it.rep ? ` <span class="rb-sub">${cnt}/${max}</span>` : ''}</b><small>${esc(lookS('gear:' + it.id, it))}</small></span>${right}</button>`; }).join('');
    const gNew = gear.filter(gCan).length;   // gear you can buy right now, by the same test as the rows' buy price
    const gRow = row('gear', 'Gear', `${gOwned} of ${gear.length} owned`, gNew ? chip(gNew + ' new', 'g') : '', gOpen, gBody);
    return hero + msg + `<div class="rb-card rb-stlist">${fRow}${pRow('shaft', 'Shafts')}${pRow('point', 'Points')}${gRow}</div>`;
  }
  // press the game's own setup control (the off-screen Store's Setup or Gear list), then put the hub back as it was
  function gameSetup(kind, a, b) {
    const before = JSON.stringify([save.setup, save.ownedSetup, save.gear, save.flight, save.flightCustom, career() && career().bank]), prevTab = (typeof hubTab !== 'undefined' && hubTab.cur) || null;
    try { showShop(kind === 'gear' ? 'gear' : 'setup', true); } catch (e) { console.warn('rb setup', e); }
    try {
      if (kind === 'flight') { const w = $id('swFlight2'); const bt = w && (a === 'set' ? w.querySelector('.setfl') : [...w.querySelectorAll('.sw')].find(x => x.getAttribute('aria-label') === a)); if (bt) bt.click(); }
      else if (kind === 'gear') { const i = GEAR.findIndex(x => x.id === a); const row = $id('gearList') && $id('gearList').querySelectorAll(':scope > .opt')[i]; if (row) { const was = JSON.stringify([save.gear, career() && career().bank]); row.click(); if (JSON.stringify([save.gear, career() && career().bank]) === was) { const nx = row.nextElementSibling, go = nx && nx.classList.contains('st2x') && nx.querySelector('.st2go'); if (go) go.click(); } } }
      else { const lists = { shaft: SHAFTS, flight: FSHAPES, point: POINTS }, it = lists[a].find(x => x.id === b);
        // find the game's row: by the id the Store's decorator tags it with (v12 data-v12id "shaft:carbon"), else by its own name with any
        // "New" chip taken out. David's "The shop said no" (Android, 4.3x): a part that had just unlocked carries a "New" chip inside its name
        // (v12 markNew), so the name never matched, nothing was pressed and the buy failed with no charge
        const rows = it && $id('setupList') ? [...$id('setupList').querySelectorAll('.opt')] : [];
        const nameOf = r => { const t = r.querySelector('.t'); if (!t) return ''; const c = t.cloneNode(true); c.querySelectorAll('.v12new').forEach(x => x.remove()); return c.textContent.trim(); };
        const row = it && (rows.find(r => r.dataset.v12id === a + ':' + it.id) || rows.find(r => nameOf(r) === it.n));
        if (row) { const was = JSON.stringify([save.setup, save.ownedSetup]); row.click();
          if (JSON.stringify([save.setup, save.ownedSetup]) === was) { const go = row.nextElementSibling && row.nextElementSibling.querySelector('.st2go'); if (go) go.click(); } } }
    } catch (e) { console.warn('rb setup press', e); }
    try { if (prevTab && hubTab.cur !== prevTab) hubTab(prevTab); } catch (e) {}
    return JSON.stringify([save.setup, save.ownedSetup, save.gear, save.flight, save.flightCustom, career() && career().bank]) !== before;
  }
  function shop(M) {
    const c = M.c, mine = barrel(); if (!sel) sel = mine.id; const b = BARRELS.find(x => x.id === sel) || mine, st = dState(b);
    const seg = shopSeg(); if (shopSub === 'setup') return seg + setup(M);
    const wt = (b.n.match(/(\d+)g$/) || [])[1], name = b.n.replace(/ \d+g$/, '').replace(new RegExp('^' + b.brand + ' '), '');
    const badge = st.eq ? chip('Equipped', 'ok') : st.sp ? chip('Sponsor set', 'w') : st.own ? chip('Owned', 'ok') : st.lockLv ? chip(IC.lock + ' Level ' + st.lockLv, 'l') : '';
    const photo = DART_PHOTO[b.id] ? `${IMG}d_${b.id}.jpg` : dartImg(b, 'ds');
    const hero = `<div class="rb-card" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot" style="aspect-ratio:16/9;background:var(--dartbg)"><div class="rb-im" style="background-image:url(${photo});background-size:${DART_PHOTO[b.id] ? 'cover' : '88% auto'}"></div></div><div style="padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px"><div class="rb-chips">${badge}<span class="rb-kick" style="align-self:center">${esc(b.brand)}</span></div><span class="rb-big" style="font-size:28px">${esc(name)}</span><span class="rb-sub">${esc(lookS(b.id, b))}${wt ? ' · ' + wt + ' g' : ''}</span></div></div>`;
    const A = window.TOPS_ST2_API, names = A ? Object.fromEntries(A.STATS.map(x => [x.id, x.n])) : { sc: 'Scoring', fi: 'Finishing', ct: 'Control', rh: 'Rhythm' };
    const pa = bPts(mine), pb = bPts(b), mx = 10;
    const bars = id => { const a = pa[id], v = pb[id], dv = v - a; return `<div class="rb-cmp"><span>${names[id]}</span><div class="rb-bars"><div class="rb-bar"><i class="rb-prev" style="width:${Math.max(2, (a + 3) / (mx + 3) * 100)}%"></i></div><div class="rb-bar"><i style="width:${Math.max(2, (v + 3) / (mx + 3) * 100)}%"></i></div></div><span class="rb-d ${dv > 0 ? 'rb-up' : dv < 0 ? 'rb-dn' : 'rb-eq'}">${dv > 0 ? '+' : dv < 0 ? '−' : '±'}${Math.abs(dv)}</span></div>`; };
    const cmp = S4K() ? `<div class="rb-card">${sh(st.eq ? 'Equipped now' : 'What it changes')}<span class="rb-sub">${KITFX_ON() ? ((window.TOPS_KITFX && TOPS_KITFX.barrel) || 'Shifts a point or two between stats. No power gain.') : st.eq ? 'This is the dart on your oche. Every dart throws the same: your levels decide your darts.' : 'How you look on the oche. Nothing else: every dart throws the same, and your levels decide your darts.'}</span></div>` : st.eq ? `<div class="rb-card">${sh('Equipped now')}<span class="rb-sub">This is the dart you throw. Pick another to compare.</span></div>` : `<div class="rb-card">${sh('vs your ' + esc(mine.n.replace(/ \d+g$/, '')))}<div class="rb-mlab"><span><span class="rb-key" style="background:#4a5156"></span>Yours</span><span><span class="rb-key rb-kt"></span>This dart</span></div>${['sc', 'fi', 'ct', 'rh'].map(bars).join('')}<span class="rb-sub" style="font-size:12px">Stat points the dart adds on top of yours.</span></div>`;
    let act = '';
    if (st.eq) act = '';
    else if (st.own) act = `<button class="rb-primary" type="button" id="rbEquip"><b>Equip</b><small>${S4K() ? 'On your oche from your next match' : 'Throw with it from your next match'}</small></button>`;
    else if (st.sp) act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.lock}</span><div style="flex:1"><span class="rb-t2">Comes with a sponsor deal</span><div class="rb-sub">Not sold. Sponsors offer their set as you climb.</div></div></div></div>`;
    else if (st.lockLv || st.res) { const lv = M.v.lv, need = st.lockLv || (st.g && st.g.lv) || lv; act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.lock}</span><div style="flex:1;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${st.res ? 'Reserved for you · back at level ' + need : 'Unlocks at level ' + need}</span><div class="rb-chips">${chip('Level ' + need)}${chip(money(st.cost))}</div></div></div><div class="rb-mlab"><span>You · level ${lv}</span><span>${Math.max(0, need - lv)} level${need - lv === 1 ? '' : 's'} to go</span></div>${meter(10, Math.round(Math.min(1, lv / need) * 10))}<button class="rb-link" type="button" data-go="tonight" style="align-self:flex-start;min-height:44px">Play to level up ›</button></div>`; }
    else if (c.bank < st.cost) act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.cash}</span><div style="flex:1;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${money(st.cost - c.bank)} to go</span><div class="rb-chips">${chip('Price ' + money(st.cost))}${chip('You have ' + money(c.bank), 'l')}</div></div></div><div class="rb-bar"><i style="width:${Math.min(100, c.bank / st.cost * 100)}%"></i></div></div>`;
    else act = `<button class="rb-primary" type="button" id="rbBuy"><b>Buy · ${money(st.cost)}</b><small>${money(c.bank)} → ${money(c.bank - st.cost)}</small></button>`;
    const msg = shopMsg ? `<div class="rb-card" role="status" style="padding:10px 14px"><span class="rb-sub">${esc(shopMsg)}</span></div>` : ''; shopMsg = '';
    const M2 = !!window.TOPS_MENU2, kind = x => { const s2 = dState(x); return (s2.own || s2.eq || s2.sp) ? 'yours' : (s2.lockLv || s2.res) ? 'locked' : 'buy'; }, list = M2 && shopF !== 'all' ? BARRELS.filter(x => kind(x) === shopF || x.id === b.id) : BARRELS;
    const th = list.map(x => { const s2 = dState(x), lk = !s2.own && (s2.lockLv || s2.sp || s2.res); return `<button class="rb-th ${lk ? 'rb-lk' : ''}" type="button" data-bid="${x.id}" aria-pressed="${x.id === b.id}" aria-label="${esc(x.n)}"><div class="rb-slot rb-dart rb-r8"><div class="rb-im" style="background-image:url(${dartImg(x, 'ds')})"></div></div><small>${s2.eq ? '<span class="rb-eqok">● Equipped</span>' : s2.own ? '<span class="rb-eqok">✓ Owned</span>' : s2.sp ? 'Sponsor set' : s2.lockLv ? `<span class="rb-lkc">${IC.lock}</span>Level ${s2.lockLv} · ${money(s2.cost)}` : money(s2.cost)}</small></button>`; }).join('');
    const nx = M2 ? BARRELS.filter(x => { const s2 = dState(x); return !s2.own && !s2.sp && s2.lockLv && s2.lockLv > M.v.lv; }).sort((p, q) => dState(p).lockLv - dState(q).lockLv)[0] : null;
    const nxt = nx ? `<button class="s4h-nx" type="button" data-bid="${nx.id}"><span class="k">Next unlock</span><b>${esc(nx.n.replace(/ \d+g$/, '').replace(new RegExp('^' + nx.brand + ' '), ''))}</b><span class="g">Level ${dState(nx).lockLv} · ${dState(nx).lockLv - M.v.lv} to go</span></button>` : '';
    const cnt = k => BARRELS.filter(x => kind(x) === k).length, chips = M2 ? `<div class="s4h-fl" role="tablist" aria-label="Filter darts">${[['all', 'All', BARRELS.length], ['yours', 'Yours', cnt('yours')], ['buy', 'Available', cnt('buy')], ['locked', 'Locked', cnt('locked')]].filter(f => f[0] === 'all' || f[2]).map(f => `<button type="button" role="tab" aria-selected="${shopF === f[0]}" data-sf="${f[0]}">${f[1]} <i>${f[2]}</i></button>`).join('')}</div>` : '';
    return seg + hero + cmp + act + msg + `<div class="rb-card" style="padding:12px 0 12px 12px">${sh('All darts')}${nxt}${chips}<div class="rb-thumbs" id="rbThumbs">${th}</div></div>`;
  }
  // press the game's own shop control for this dart; returns what changed
  function gameShop(id, kind) {
    const before = { bank: career().bank, owned: (save.owned || []).length, eq: save.barrel }, prevTab = (typeof hubTab !== 'undefined' && hubTab.cur) || null;
    try { showShop('barrel', true); } catch (e) { console.warn('rb showShop', e); }
    const row = document.querySelector(`#shopList .opt[data-v12id="${id}"]`);
    if (row) { if (kind === 'buy') { const btn = row.querySelector('.v12buy'); if (btn) btn.click(); } else { row.click(); const go = row.nextElementSibling && row.nextElementSibling.querySelector('.st2go'); if (save.barrel === before.eq && go) go.click(); } }   // with stats on, the row opens the game's detail and its Equip button does the equip
    try { if (hubTab.cur !== prevTab && prevTab) hubTab(prevTab); } catch (e) {}   // the game's buy/equip re-opens its shop screen under ours; put the hub back as it was
    const after = { bank: career().bank, owned: (save.owned || []).length, eq: save.barrel };
    return { ok: !!row && (after.eq !== before.eq || after.owned !== before.owned || after.bank !== before.bank), before, after };
  }

  /* ---------- Cards (live data from TC_API; Open uses the game's own pack opening, cards open the game's binder) ---------- */
  function cards(M) {
    const T = window.TC_API; if (!T || !T.st()) return `<div class="rb-card"><span class="rb-t2">Cards aren't ready yet</span></div>`;
    const t = T.st(), D = T.D, all = D.CARDS.filter(c => !c.exclusive), own = all.filter(c => t.own[c.id]), picks = t.picks.filter(p => p.chosen == null).length;
    const sets = D.SETS.filter(x => !x.exclusive && all.some(c => c.set === x.id));
    const pack = `<div class="rb-card" style="flex-direction:row;gap:12px;align-items:stretch"><div class="rb-slot rb-sq rb-r8" style="width:96px"><div class="rb-im" style="background-image:url(${IMG}pack.jpg)"></div></div><div style="flex:1;display:flex;flex-direction:column;gap:6px;min-width:0"><span class="rb-t1">${picks ? picks + ' pick' + (picks > 1 ? 's' : '') + ' waiting' : 'Nothing to open'}</span><span class="rb-sub">${picks ? 'Choose one card from each' : 'Win matches to earn picks'}</span><div class="rb-mlab"><span>Collected</span><span>${own.length} / ${all.length}</span></div>${meter(10, Math.round(own.length / all.length * 10))}</div></div>${picks ? '<button class="rb-primary" type="button" id="rbOpen"><b>Open</b></button>' : ''}`;
    const chips = `<div class="rb-fchips" role="group" aria-label="Filter cards">${[['all', 'All']].concat(sets.map(x => [x.id, x.name])).map(([id, n]) => `<button type="button" data-cf="${id}" aria-pressed="${cardF === id}">${esc(n)}${id !== 'all' ? ' · ' + all.filter(c => c.set === id && t.own[c.id]).length + '/' + all.filter(c => c.set === id).length : ''}</button>`).join('')}</div>`;
    const L = all.filter(c => cardF === 'all' || c.set === cardF);
    const grid = `<div class="rb-grid">${L.map(c => t.own[c.id] ? (window.TOPS_CARD && TOPS_CARD.has(c.id)) ? `<button type="button" class="rb-cd tk-cell" data-card="${c.id}" aria-label="${esc(c.name)}">${TOPS_CARD.html(c.id)}</button>` : `<button type="button" class="rb-cd" data-card="${c.id}" aria-label="${esc(c.name)}"><div class="rb-im" style="background-image:url(${c.art})"></div><span class="rb-n" style="text-align:left">${esc(c.name)}</span></button>` : `<div class="rb-cd rb-out" aria-label="Not collected yet">${c.no}</div>`).join('')}</div>`;
    const more = `<div class="rb-g2"><button class="rb-row" type="button" id="rbBinder" style="min-height:56px"><span class="rb-tx"><span class="rb-t2">Binder</span><small>Sets · trades</small></span><span class="rb-chev">›</span></button><button class="rb-row" type="button" id="rbLoad" style="min-height:56px"><span class="rb-tx"><span class="rb-t2">Loadout</span><small>What you wear</small></span><span class="rb-chev">›</span></button></div>`;
    return pack + more + chips + grid;
  }

  /* ---------- Result (presentation only). The game's reward overlay (career3 showReward) still runs and pays everything;
     this screen sits over it, reads the match and the save, and its buttons press the overlay's own buttons, so the after-match chain is unchanged. ---------- */
  let pre0 = null, resOn = false;
  const xpTotal = v => { let t = v.xp; for (let L = 1; L < v.lv; L++) t += C3.lvNeed(L); return t; };
  /* ---------- Result (EXP-WIN, Hayden 08:38 + 09:05: generated scenes instead of our 3D models, broadcast type) ---------- */
  const WIMG = t => `${IMG}w_win_t${Math.max(0, Math.min(6, t | 0))}.jpg`;
  const shirtCache = {};
  // a generated image with a light-grey shirt, recoloured to a shirt colour through the alpha mask cut from the same image (base.jpg +
  // base_mask.png), once per base + colour. Returns the image when it's ready, else '' and calls done(url) when it is. Any failure (image,
  // mask, canvas, bad colour) gives `fallback` through the same callback, never a grey or wrong-colour shirt. At most 6 finished images kept.
  // Very dark and very light colours are clamped so the fabric keeps its folds (ChatGPT P2, Locker review 13 Nov).
  function recolour(base, hex, fallback, done) {
    const key = base + hex, e = shirtCache[key]; if (typeof e === 'string') return e;
    if (Array.isArray(e)) { if (done) e.push(done); return ''; }
    const ks = Object.keys(shirtCache).filter(k => typeof shirtCache[k] === 'string'); if (ks.length >= 6) delete shirtCache[ks[0]];
    const wait = shirtCache[key] = done ? [done] : [];
    const finish = url => { if (shirtCache[key] !== wait) return; shirtCache[key] = url; wait.forEach(f => { try { f(url); } catch (x) {} }); };
    const fail = () => finish(fallback);
    const A = new Image(), Mk = new Image(); let n = 0; const go = () => { if (++n < 2) return; let cv = null; try {
      const w = A.naturalWidth, h = A.naturalHeight; if (!w || !h || !/^#[0-9a-f]{6}$/i.test(hex)) return fail();
      cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(Mk, 0, 0, w, h); const m = g.getImageData(0, 0, w, h).data; g.drawImage(A, 0, 0); const im = g.getImageData(0, 0, w, h), d = im.data;
      let r0 = parseInt(hex.slice(1, 3), 16), g0 = parseInt(hex.slice(3, 5), 16), b0 = parseInt(hex.slice(5, 7), 16);
      { const tl = 0.3 * r0 + 0.59 * g0 + 0.11 * b0; if (tl < 44) { const k = 44 - tl; r0 += k; g0 += k; b0 += k; } else if (tl > 205) { const k = 205 / tl; r0 *= k; g0 *= k; b0 *= k; } }
      for (let i = 0; i < d.length; i += 4) { const al = m[i + 3] / 255; if (!al) continue; const lum = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255 * 1.45; d[i] += (Math.min(255, r0 * lum) - d[i]) * al; d[i + 1] += (Math.min(255, g0 * lum) - d[i + 1]) * al; d[i + 2] += (Math.min(255, b0 * lum) - d[i + 2]) * al; }
      g.putImageData(im, 0, 0); const url = cv.toDataURL('image/jpeg', .86); cv.width = cv.height = 0; finish(url); } catch (x) { if (cv) cv.width = cv.height = 0; fail(); } };
    A.onload = Mk.onload = go; A.onerror = Mk.onerror = fail; A.src = `${IMG}${base}.jpg`; Mk.src = `${IMG}${base}_mask.png`;
    return '';
  }
  // a shirt reward in its real colour (EXP-WIN): pending = '' (the card stays dark), failure = the neutral trophy image
  /* Season 3 (Director's audit): there is no Vinyl redo of w_rw_shirt / w_rw_trophy, so the image switch turned them into its dark placeholder
     and a shirt reward showed an almost black square ('Racing green shirt'). With Season 3 on and no redo, the shirt photo is the player's
     Vinyl Locker photo in that colour, and the fallback is the venue, never the placeholder. */
  const s3NoShirt = () => !!window.TOPS_S3FLAG && !(window.TOPS_S3_HAVE || []).includes('assets/rb/w_rw_shirt.jpg');
  const shirtBase = () => s3NoShirt() ? (meFem() ? 'lk_f' : 'lk_m') : 'w_rw_shirt';
  const shirtFb = () => { if (!s3NoShirt()) return `${IMG}w_rw_trophy.jpg`; try { return sceneImg(career().tier); } catch (e) { return sceneImg(0); } };
  const shirtImg = (hex, done) => recolour(shirtBase(), hex, shirtFb(), done);
  // the rewards this match unlocked (levels from+1..to, the game's own rewardAt), and the one to show big: the newest shirt (the game's own
  // button under it offers to wear the newest shirt), else the newest big reward (title), else the last
  function pickUnlock(from, to) { const rs = []; if (window.C3 && C3.rewardAt) for (let L = from + 1; L <= to; L++) { try { const r = C3.rewardAt(L); if (r) rs.push([L, r]); } catch (e) {} }
    return { rs, pick: rs.filter(x => x[1].k === 'shirt').pop() || rs.filter(x => x[1].big).pop() || rs[rs.length - 1] || null }; }
  function result(M) {
    const { c, v } = M, me = S.p[0], op = S.p[1] || {}, won = !!S.won, money0 = !!(S.local || S.after === 'money' || S.intro), avg = x => x && x.darts ? +(x.pts / x.darts * 3).toFixed(1) : 0;
    const a = avg(me), b = avg(op), cash = c.bank - pre0.bank, xp = Math.max(0, xpTotal(v) - pre0.xp), up = pre0 && v.lv > pre0.lv;
    const ov = $id('c3rw'), extra = ov ? ov.querySelectorAll('.c3rw-ach, #c3rwCon span').length : 0, keep = ov && ov.querySelector('#c3rwKeep'), go = ov && ov.querySelector('#c3rwGo');
    const t = TIERS[c.tier] || {}, kick = S.intro ? 'Your fill-in night' : money0 ? (S.local ? 'Local night' : 'Money match · back room') : `${t.n || ''}${M.rows && M.yi >= 0 ? ` · ${won ? 'now' : 'still'} ${ord(M.yi + 1)}` : ''}`;
    /* S3: a Circuit match reports the event and the round (Career's S.s3 / S.s3res), not the old league table */
    const s3m = S3 && S.s3 && window.TOPS_CIRCUIT ? (() => { const E = TOPS_CIRCUIT, e = E.eventOf(S.s3.id), r = S.s3res || {}, nx = r.next && c.circuit && c.circuit.live ? E.nextOpp(c.circuit) : null;
      const rn = window.TOPS_S3_ROUND ? TOPS_S3_ROUND(S.s3.round) : S.s3.round;
      return { kick: `${e ? e.n : ''} · ${rn}`, kickH: `${e ? `<span>${esc(e.n)}&nbsp;·</span> ` : ''}<span class="rbw-nw">${esc(rn)}</span>`, done: !!r.done, line: r.done ? `Event over · ${r.finName || ''}` : nx ? `Through · ${nx.round === 'G' ? 'next group match' : (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(nx.round) : nx.round)} next` : '', sub: r.done ? (r.pts ? '+' + r.pts + ' pts' : '') : nx ? 'Opponent avg ' + nx.avg : '' }; })() : null;
    const heroIm = !won && c.tier === 1 ? `${IMG}w_loss_t1.jpg` : WIMG(c.tier);
    const head = `<div class="rbw-hero${won ? '' : ' rbw-lost'}${!won && c.tier !== 1 ? ' rbw-dim' : ''}"><div class="rb-im" style="background-image:url(${heroIm})"></div><div class="rbw-lt"><span class="rbw-kick">${s3m ? s3m.kickH : esc(kick)}</span><span class="rbw-res">${won ? 'Won' : 'Lost'}</span><div class="rbw-score"><b class="rb-num rb-lockup-n">${me.legs || 0}–${op.legs || 0}</b><span>vs<em>${esc(op.disp || op.name || '')}</em></span></div></div></div>`;
    const co = me.coAtt ? Math.round(me.coHit / me.coAtt * 100) : null;
    const third = me.hf ? ['High out', me.hf] : me.t180 ? ['180s', me.t180] : ['Best visit', me.bestVisit || '–'];
    const best = !won ? '' : a && a > b ? 'avg' : co != null && co >= 40 ? 'co' : '';
    const tile = (k, l, val) => `<div class="rbw-t${best === k ? ' rbw-best' : ''}"><small>${l}${best === k ? ' <i>Best</i>' : ''}</small><b class="rb-num">${val}</b></div>`;
    const tiles = `<div class="rbw-tiles">${tile('avg', 'Average', a || '–')}${tile('co', 'Checkout', co != null ? co + '%' : '–')}${tile('x', third[0], third[1])}</div>`;
    const need = M.need, pNow = Math.min(1, v.xp / need), pPrev = up ? 0 : Math.max(0, Math.min(pNow, (v.xp - xp) / need));
    const s3b = s3m && S3 && S3.resultBlock ? S3.resultBlock(S, c) : null;   /* EXP-IDLE 2 (s3x=1): progress + move-up bar */
    const cashLab = s3b ? s3b.cashLab : s3m ? (s3m.done ? 'Prize money' : 'Prize money · paid at the end') : won || cash <= 0 ? 'Prize' : 'Appearance money';
    const rw = `<div class="rbw-rw${won && cash > 0 ? ' rbw-gold' : ''}"><div class="rbw-cash"><small>${cashLab}</small><b class="rb-num" id="rbRCash">${s3b ? s3b.cashVal : cash < 0 ? '−' + money(-cash) : '+' + money(cash)}</b></div><div class="rbw-xp"><small>Career XP</small><b class="rb-num" id="rbRXp">+${xp} XP</b><div class="rbw-bar"><span>Lv ${v.lv}</span><i><em style="width:${pPrev * 100}%"></em><em class="rbw-gain" style="left:${pPrev * 100}%;width:${(pNow - pPrev) * 100}%"></em></i><span class="rbw-nx">${v.lv + 1}</span></div><em class="rbw-left">${Math.max(0, Math.round(need - v.xp))} XP to Level ${v.lv + 1}</em></div></div>`;
    // unlock cards: the level reward big (image for its kind), the next dart and achievements quieter
    let main = '';
    if (up) { const { rs, pick } = pickUnlock(pre0.lv, v.lv);
      if (pick) { const [L, r] = pick, more = rs.length - 1; const img = r.k === 'shirt' ? shirtImg(r.v, u => { const e = $id('rbRUnl'); if (e) e.style.backgroundImage = `url(${u})`; }) : r.k === 'flight' ? `${IMG}w_rw_darts.jpg` : r.k === 'cash' ? `${IMG}w_rw_cash.jpg` : `${IMG}w_rw_trophy.jpg`;
        main = `<div class="rbw-uc${won ? ' rbw-lv' : ''}" id="rbRUnl" style="background-image:${img ? `url(${img})` : 'none'}"><div class="rbw-x"><small>Level ${L} unlocked${more > 0 ? ` · +${more} more` : ''}</small><b>${esc(r.n.replace(/^Title: /, ''))}</b><span>${r.k === 'shirt' ? 'Wear it from your next match' : r.k === 'flight' ? 'Fit them in Shop · Setup & gear' : r.k === 'title' ? 'Your new title' : 'Added to your bank'}</span></div></div>`; } }
    let want = '';
    const nb = BARRELS.filter(x => { const d = dState(x); return !d.own && !d.g; }).sort((x, y) => x.price - y.price)[0];
    if (nb) { const cost = price(nb.price), left = Math.max(0, cost - c.bank); want = `<div class="rbw-uc rbw-sec" style="background-image:url(${IMG}w_rw_darts.jpg)"><div class="rbw-x"><small class="rbw-gk">Next dart</small><b>${esc(nb.n.replace(/ \d+g$/, '').replace(new RegExp('^' + nb.brand + ' '), ''))}</b><span>${left ? money(left) + ' to go' : 'You can buy it now'}</span></div></div>`; }
    const achN = ov ? [...ov.querySelectorAll('.c3rw-ach b')].map(x => x.textContent.trim()).filter(Boolean) : [];
    const conN = ov ? [...ov.querySelectorAll('#c3rwCon span')].map(x => x.textContent.replace(/^\s*✓\s*/, '').replace(/\s*[+$−-]?\s*\$.*$/, '').trim()).filter(Boolean) : [];
    const ach = won && extra ? `<div class="rbw-uc rbw-sec" style="background-image:url(${IMG}w_rw_trophy.jpg)"><div class="rbw-x"><small class="rbw-gk">${achN.length > 1 ? achN.length + ' achievements unlocked' : achN.length ? 'Achievement unlocked' : 'Contract complete'}</small><b>${achN.length ? esc(achN[0]) + (achN.length > 1 ? ' + ' + (achN.length - 1) + ' more' : '') : esc(conN[0] || 'Contract done')}</b><span>${achN.length ? 'See them in Locker · Trophies' : 'Paid into your bank'}</span></div></div>` : '';
    let tbl = '';
    if (s3b) tbl = s3b.html;
    else if (s3m) tbl = s3m.line ? `<div class="rbw-row"><span>${esc(s3m.line)}</span><em>${esc(s3m.sub)}</em></div>` : '';
    else if (!money0 && M.rows && M.yi >= 0) tbl = `<div class="rbw-row"><span>Season · ${won ? 'now' : 'still'} ${ord(M.yi + 1)}</span><em>${M.yi <= 1 ? 'Top two go up' : (() => { const g = M.rows[1].pts - M.rows[M.yi].pts; return g <= 0 ? 'Level on points with 2nd' : g + (g === 1 ? ' pt' : ' pts') + ' off 2nd'; })()}</em></div>`;
    /* 9 Dec (doc 142): after a finished night, show where promotion stands, win or lose, so a first-round loser still sees a reason to come back */
    try { if (s3m && s3m.done && window.TOPS_CIRCUIT && c.circuit) { const cc = c.circuit, LV = TOPS_CIRCUIT.LEVELS, L0 = LV[cc.level], nx = LV[cc.level + 1]; if (L0 && nx && L0.need) { const pp = Math.min(L0.need, Math.round((cc.pts && cc.pts[L0.id]) || 0)); tbl += `<div class="rbw-row rbw-promo"><span>Next level</span><em>${esc(nx.n)} promotion · ${pp}/${L0.need} points</em></div>`; } } } catch (e) {}
    const act = `<div class="rb-pin rbw-pin${s3b && s3b.pin ? ' ' + s3b.pin : ''}"><button class="rbw-go${(go ? go.textContent.trim() : 'Continue').length > 13 ? ' rbw-go-l' : ''}" type="button" id="rbRGo">${esc(go ? go.textContent.trim() : 'Continue')}</button>${keep ? `<button class="rb-ghost" type="button" id="rbRKeep" style="align-self:center">${esc(keep.textContent)}</button>` : ''}</div>`;
    if (s3b) return head + tbl + tiles + rw + main + want + ach + act;   /* EXP-IDLE 2: where you are in the event comes first */
    return head + tiles + rw + main + want + ach + tbl + act;
  }
  let resMO = null, bodyMO = null;
  // any game layer showing at or above our level (sheets 55-61, pack opening, messages) other than the reward overlay itself
  function blocker() { for (const n of document.body.children) { if (n.id === 'rbApp' || n.id === 'rbBack' || n.id === 'c3rw' || n.hidden) continue; const cs = getComputedStyle(n); if (cs.position === 'fixed' && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && +cs.opacity > .05 && (+cs.zIndex || 0) >= 50 && n.offsetWidth > 100 && n.offsetHeight > 200) return true; /* a sheet or screen, not a toast or banner */ } return false; }
  function showResult() {
    if (resMO) resMO.disconnect(); if (bodyMO) bodyMO.disconnect(); resMO = bodyMO = null;
    /* S3: a Circuit match has no reward overlay (Career's careerAfterMatch skips it); the Result goes over the game's Match result screen and its Continue presses that screen's own Next */
    const s3r = !!(S3 && S && S.s3 && S.p);
    if (s3r) { if (blocker()) { clearTimeout(showResult.t); showResult.t = setTimeout(showResult, 500); return; }   /* a game sheet (card pack, message) first; the Result follows */
      if (!pre0) { try { const c0 = career(), v0 = C3.V3(); pre0 = { bank: c0.bank, xp: xpTotal(v0), lv: v0.lv }; } catch (e) { return; } } }
    else if (pre0 && S && S.p && $id('c3rw') && blocker()) waitBack();
    if (!s3r && (!pre0 || !S || !S.p || !$id('c3rw') || blocker())) { if (window.TOPS_RB_DEBUG) console.log('rb result skipped', JSON.stringify({ pre0: !!pre0, S: !!(S && S.p), ov: !!$id('c3rw'), bl: blocker() && [...document.body.children].filter(n => { if (n.id === 'rbApp' || n.id === 'rbBack' || n.id === 'c3rw' || n.hidden) return false; const cs = getComputedStyle(n); return cs.position === 'fixed' && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .05 && (+cs.zIndex || 0) >= 50 && n.offsetWidth > 100; }).map(n => n.id || n.className) })); return; }   // nothing recorded for this match, or a game sheet is up: the game's own overlay stays as it is
    const M = model(); if (!M) return;
    let html = ''; try { html = result(M); } catch (e) { console.warn('rb result', e); return; }
    const el = ensure(); resOn = true; preOff(); el.classList.add('rb-resmode'); el.hidden = false; const bk = $id('rbBack'); if (bk) bk.hidden = true;
    $id('rbName').textContent = M.name; $id('rbBank').textContent = money(M.bank); $id('rbRing').innerHTML = ring(M.pct, M.v.lv, 30);
    $id('rbMain').innerHTML = `<section class="rb-scr">${html}</section>`;
    // press the overlay's own button; if it isn't there or can't be pressed, step aside and leave the game's overlay in charge
    const press = id => { const b = $id(id); endResult(); if (b && !b.disabled && (s3r || b.offsetParent !== null)) b.click(); };
    if (s3r) { $id('rbRGo').onclick = () => press('btnResultNext'); return; }
    $id('rbRGo').onclick = () => press('c3rwGo');
    const k = $id('rbRKeep'); if (k) k.onclick = () => press('c3rwKeep');
    /* Director 05 #8: no "Full match stats" link: it closed the reward and showed the old Match result screen; the Result already carries the averages, checkout, 180s / best visit and high out */
    const ov = $id('c3rw');
    // one observer each, always disconnected in endResult: the overlay closing by any other route, or anything new opening on top of the page, hands control back to the game
    resMO = new MutationObserver(() => { if (ov.hidden || !document.body.contains(ov)) endResult(); }); resMO.observe(ov, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    bodyMO = new MutationObserver(() => { if (blocker()) { const keep = pre0; endResult(); pre0 = keep; waitBack(); } }); bodyMO.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });   // a sheet appended or an existing one shown
  }
  /* Q&D R1-1: a game sheet (the card pack) opened over the Result; when it closes and the reward overlay is still up, the Result comes back */
  let backMO = null;
  window.TOPS_RB_S3RESULT = () => { try { showResult(); } catch (e) { console.warn('rb s3 result', e); } };
  function waitBack() { if (backMO) backMO.disconnect(); backMO = new MutationObserver(() => { const ov = $id('c3rw'); if (!ov || ov.hidden || !document.body.contains(ov) || !pre0) { backMO.disconnect(); backMO = null; return; } if (!blocker()) { backMO.disconnect(); backMO = null; showResult(); } }); backMO.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] }); }
  function endResult() { if (window.TOPS_RB_DEBUG && resOn) console.log('rb endResult', new Error().stack.split('\n').slice(2, 5).join(' | ')); if (resMO) { resMO.disconnect(); resMO = null; } if (bodyMO) { bodyMO.disconnect(); bodyMO = null; } const was = resOn; resOn = false; pre0 = was ? null : pre0; const el = $id('rbApp'); if (el && was) { el.classList.remove('rb-resmode'); el.hidden = true; } }

  /* ---------- Practice (live data; Start calls the game's own startDrill) ---------- */
  function practice(M) {
    const c = M.c, rew = (() => { try { return drillRewardOpen(c); } catch (e) { return false; } })();
    const hero = `<div class="rb-hero" style="height:150px"><div class="rb-im" style="background:url(${sceneImg(c.tier)}) 50% 40%/cover no-repeat"></div><div class="rb-sh2" style="background:linear-gradient(180deg,rgba(10,12,14,0) 30%,rgba(10,12,14,.9))"></div><div class="rb-tx"><span class="rb-kick">Practice</span><span class="rb-big" style="font-size:32px">Drills</span><div class="rb-chips">${rew ? chip('This week your drill earns XP') : ''}</div></div></div>`;
    const rows = DRILLS.filter(d => !d.soon).map(d => { const sv = save.drills && save.drills[d.id], best = sv && sv.best != null ? d.fmt(sv.best) : null;
      return d.soon ? `<div class="rb-row" style="cursor:default;opacity:.55"><span class="rb-tx"><small>${esc(d.kick)} · soon</small><span class="rb-t2">${esc(d.n)}</span><span class="rb-sub">${esc(d.line)}</span></span></div>`
        : `<button class="rb-row" type="button" data-drill="${d.id}"><span class="rb-tx"><small>${esc(d.kick)}${d.darts ? ' · ' + d.darts + ' darts' : ''}</small><span class="rb-t2">${esc(d.n)}</span><span class="rb-sub">${esc(d.line)}</span>${best ? `<span class="rb-chips">${chip('Best ' + esc(best), 'l')}${chip((sv.runs || 0) + ' run' + (sv.runs === 1 ? '' : 's'), 'l')}</span>` : ''}</span><span class="rb-chev">›</span></button>`; }).join('');
    return hero + rows;
  }
  // Walk on mirrors the game's two-tap state; kept at module level so a re-render can't lose it
  let armT = 0, goBusy = 0;
  function armSync() { const g = $id('c3Go'), go = $id('rbGo'); const armed = !!(g && g.dataset.arm); if (go) { const gb = go.querySelector('b'); if (!go.dataset.t0) go.dataset.t0 = gb.textContent; gb.textContent = armed ? 'Tap again' : go.dataset.t0; if (armed) go.querySelector('small').textContent = g.textContent; } return armed && !!go; }

  /* ---------- Trophies (live data from TC_API; the cabinet button opens the game's own 3D cabinet) ---------- */
  function trophies(M) {
    const T = window.TC_API; if (!T || !T.st()) return '';
    const t = T.st(), L = T.D.TROPHIES, won = L.filter(x => t.troph.some(y => y.id === x.id)).length, c = M.c;
    const hero = `<div class="rb-hero" style="height:190px"><div class="rb-im" style="background-image:url(${IMG}trophies.jpg);background-position:50% 50%"></div><div class="rb-sh2" style="background:linear-gradient(180deg,transparent 45%,rgba(10,12,14,.92))"></div><div class="rb-tx"><span class="rb-t1">${won} of ${L.length} titles</span><span class="rb-sub">Win a league or a knockout and the trophy goes in the case</span></div></div>`;
    const rows = L.map((x, i) => { const g = t.troph.find(y => y.id === x.id), n = g ? g.wins.length : 0, last = g && g.wins[g.wins.length - 1];
      return `<div class="rb-row" style="cursor:default${g ? '' : ';opacity:.6'}"><div class="rb-slot rb-sq rb-r8" style="width:52px;background:#0d0f10"><div class="rb-im" style="background-image:url(assets/cards/${x.img}.webp);background-size:contain;${g ? '' : 'filter:grayscale(1) brightness(.5)'}"></div></div><span class="rb-tx"><small>${g ? 'Won' + (n > 1 ? ' ×' + n : '') : i === c.tier ? 'To win · this season' : i < c.tier ? 'Not won' : 'Locked'}</small><span class="rb-t2">${esc(x.n)}</span>${last && last.opp ? `<span class="rb-sub">Final v ${esc(last.opp)}${last.score ? ' · ' + esc(last.score) : ''}</span>` : ''}</span></div>`; }).join('');
    return hero + `<button class="rb-ghost" type="button" id="rbCab" style="align-self:center">Open the trophy cabinet</button>` + rows;
  }
  function wire(M) {
    const go = $id('rbGo'); if (go) {
      armSync();   // a re-render shows the game's current armed state
      go.onclick = () => {
        if (goBusy) return; goBusy = 1; setTimeout(() => { goBusy = 0; }, 450);   // no double fire from a fast double tap
        const g = $id('c3Go'); if (!g) { try { playNext(); } catch (e) {} return; }
        g.click();   // the game's own Walk on: it may ask for a second tap on a big entry
        if (armSync()) { clearInterval(armT); armT = setInterval(() => { if (!armSync()) clearInterval(armT); }, 400); }
      }; }
    const mm = () => { try { moneyMatch(); } catch (e) { console.warn('rb money', e); } };
    const m1 = $id('rbMoney'); if (m1) m1.onclick = mm;
    const m2 = $id('rbMoneyTile'); if (m2) m2.onclick = mm;
    const s = $id('rbSeason'); if (s) s.onclick = () => { tab = 'season'; render(); };
    const nx = $id('rbNext'); if (nx) nx.onclick = () => { tab = 'locker'; lk = 'load'; render(); };
    qa('#rbApp [data-lk]').forEach(b => b.onclick = () => { const k = b.dataset.lk; if (S3 && S3.navClear) S3.navClear(); lk = k; render(); });
    qa('#rbApp [data-st]').forEach(b => b.onclick = () => { try { const g = window.TOPS_spend && TOPS_spend(b.dataset.st); if (g) render(); } catch (e) { console.warn('rb spend', e); } });
    qa('#rbApp [data-bid]').forEach(b => b.onclick = () => { sel = b.dataset.bid; const y = $id('rbThumbs') ? $id('rbThumbs').scrollLeft : 0; render(); const t2 = $id('rbThumbs'); if (t2) t2.scrollLeft = y; });
    qa('#rbApp [data-sub]').forEach(b => b.onclick = () => { shopSub = b.dataset.sub; setOpen = ''; render(); });
    qa('#rbApp [data-sf]').forEach(b => b.onclick = () => { shopF = b.dataset.sf; render(); });
    qa('#rbApp [data-acc]').forEach(b => b.onclick = () => { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; setOpen = setOpen === b.dataset.acc ? '' : b.dataset.acc; render(); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; });
    const keepY = f => { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; f(); render(); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; };
    qa('#rbApp [data-fl]').forEach(b => b.onclick = () => keepY(() => { gameSetup('flight', b.dataset.fl); }));
    // one purchase per 700 ms: a double tap (or a second event on the same node before the redraw) never reaches the game's buy twice
    qa('#rbApp [data-part]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true' || b.getAttribute('aria-pressed') === 'true' || !b.isConnected || !buyOnce()) return; keepY(() => { const ok = gameSetup('part', b.dataset.part, b.dataset.pid); if (!ok) buyFree(); shopMsg = ok ? 'Set up. You throw with it from your next match.' : partWhy(b.dataset.part, b.dataset.pid); }); });
    qa('#rbApp [data-gear]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true' || !b.isConnected || !buyOnce()) return; keepY(() => { const ok = gameSetup('gear', b.dataset.gear); if (!ok) buyFree(); shopMsg = ok ? 'Bought. It\'s in your kit.' : 'The shop said no. Nothing was charged.'; }); });
    const bu = $id('rbBuy'); if (bu) bu.onclick = () => { const r = gameShop(sel, 'buy'); shopMsg = r.ok ? 'Bought and equipped.' : 'The shop said no. Nothing was charged.'; render(); };
    const eqb = $id('rbEquip'); if (eqb) eqb.onclick = () => { const r = gameShop(sel, 'equip'); shopMsg = r.ok ? 'Equipped. You throw it from your next match.' : 'Couldn\'t equip it.'; render(); };
    qa('#rbApp [data-cf]').forEach(b => b.onclick = () => { cardF = b.dataset.cf; render(); });
    const T = window.TC_API;
    const op = $id('rbOpen'); if (op && T) op.onclick = () => { try { T.openPack(T.st().picks.filter(p => p.chosen == null), () => { try { render(); } catch (e) {} }); } catch (e) { console.warn('rb open', e); } };
    const bi = $id('rbBinder'); if (bi && T) bi.onclick = () => { try { T.binder(); } catch (e) { console.warn('rb binder', e); } };
    qa('#rbApp [data-card]').forEach(b => b.onclick = () => { try { T.binder(); } catch (e) {} });
    const lo = $id('rbLoad'); if (lo && T) lo.onclick = () => { close(); const bk = $id('rbBack'); if (bk) bk.hidden = false; try { T.loadout(); } catch (e) { console.warn('rb loadout', e); } };
    qa('#rbApp [data-drill]').forEach(b => b.onclick = () => { try { if (b.dataset.drill === 'dbl9' && typeof DRL !== 'undefined' && DRL) { PR.view = { kind: 'brief', id: 'dbl9' }; showHub('practice'); return; }   /* ?drills=1: the doubles drill opens its picker first */ startDrill(b.dataset.drill); } catch (e) { console.warn('rb drill', e); } });
    if (v3Lk()) { const nm = document.querySelector('#rbApp .rb-hero #rbLkHero ~ .rb-tx .rb-big'); if (nm) { nm.style.whiteSpace = 'nowrap'; nm.style.display = 'block'; const one = !/[\s-]/.test(nm.textContent.trim()); let fs = 32; const lo = one ? 18 : 22;
      while (fs > lo && nm.scrollWidth > nm.clientWidth + 1) { fs -= 1; nm.style.fontSize = fs + 'px'; } if (nm.scrollWidth > nm.clientWidth + 1) { nm.style.whiteSpace = ''; if (one) nm.style.overflowWrap = 'anywhere'; } } }   /* long names at 360: one line from 32 down to 22 px (18 for one long word), then two lines */
    const cb = $id('rbCab'); if (cb && window.TC_API) cb.onclick = () => { try { TC_API.cabinet(); } catch (e) { console.warn('rb cabinet', e); } };
    qa('#rbApp [data-go]').forEach(b => b.onclick = () => { const k = b.dataset.go; if (BUILT[k]) { tab = k; render(); } else toOld(k); });
  }
  /* ---------- hooks: show the new look on the career hub, hide it the moment anything else takes the screen ---------- */
  const _sh = window.showHub; window.showHub = showHub = function (t) {
    const r = _sh.apply(this, arguments);
    try { const c = career(), app = $id('rbApp'); if (window.__hubSoft) { /* the game's portrait refresh (tops-avatars, every 2.5 s while models load) re-runs showHub: keep the player's tab and scroll, and stay out of the way of an old screen */ if (app && !app.hidden && !resOn) { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; render(true); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; } } else if (c && !c.run && (!t || t === 'play')) open('tonight'); else close(); } catch (e) { console.warn('rb hub', e); }
    return r;
  };
  // any other game screen (messages, online lobby, title, creator, the Run's screens, perk, results) takes over from the new look
  const _scr = window.showScreen; window.showScreen = showScreen = function (id) { const r = _scr.apply(this, arguments); try { if (id === 'result' && resOn) return r; /* the reward overlay sits on the result screen: our Result stays over both */ if (id !== 'hub') { if (resOn) endResult(); close(); const b = $id('rbBack'); if (b) b.hidden = true; } } catch (e) { console.warn('rb screen', e); } return r; };
  const _bm = window.beginMatch; window.beginMatch = beginMatch = function () { try { const c = career(), v = C3.V3(); pre0 = c && v && !c.run ? { bank: c.bank, xp: xpTotal(v), lv: v.lv, opPt: (() => { try { const n = c.next || nextOpponent(); return V.portrait((!n.oppName2 && oppLookRb(n)) || oppLookFor(n), n.oppName2 || n.oppName, c.tier, 0); } catch (e) { return ''; } })() } : null; } catch (e) { pre0 = null; } clearInterval(armT); endResult(); close(); const b = $id('rbBack'); if (b) b.hidden = true; return _bm.apply(this, arguments); };
  const _st = window.showTitle; if (_st) window.showTitle = showTitle = function () { close(); const b = $id('rbBack'); if (b) b.hidden = true; return _st.apply(this, arguments); };
  /* Q&D R1-1 / Director 05 #8: in the 0.85 s between match end and the reward, the old Match result screen showed and its Next fixture could be tapped (the pack then opened first and the player got the old reward card). For a career match the old screen stays hidden until the new Result is up (1.6 s at most) */
  let preT = 0; const preOff = () => { clearTimeout(preT); document.documentElement.classList.remove('rb-preres'); };
  if (typeof endMatch === 'function') { const _em = endMatch; window.endMatch = endMatch = function () { const r = _em.apply(this, arguments); try { const c = career(); if (c && !c.run && pre0 && S && !S.practice && !S.local) { document.documentElement.classList.add('rb-preres'); clearTimeout(preT); preT = setTimeout(preOff, 1600); } } catch (e) {} return r; }; }
  const _rw = window.TOPS_REWARD; window.TOPS_REWARD = function (el) { try { if (_rw) _rw(el); } catch (e) {} try { const c = career(); if (c && !c.run) showResult(); } catch (e) { console.warn('rb reward', e); } };
  addEventListener('keydown', e => { if (e.key === 'Escape') { const ms = $id('rbMenuSheet'); if (ms) ms.remove(); } });
  // #22: the match header never says the same word twice ("PRACTICE / PRACTICE" in the lesson)
  try { const et = $id('eventTier'), en = $id('eventName'), lg = $id('lkLeg'); if (et && en) { const tx = e => e && getComputedStyle(e).display !== 'none' ? e.textContent.trim().toLowerCase() : ''; const dd = () => { const t = et.textContent.trim().toLowerCase(); const sameN = !!t && t === en.textContent.trim().toLowerCase(); if (et.hidden !== sameN) et.hidden = sameN; if (lg) { const sameL = !!lg.textContent.trim() && lg.textContent.trim().toLowerCase() === (sameN ? tx(en) : t); if (lg.hidden !== sameL) lg.hidden = sameL; } }; [et, en, lg].forEach(e => e && new MutationObserver(dd).observe(e, { childList: true, characterData: true, subtree: true })); } } catch (e) {}   /* #22: header text only: the lesson's 'PRACTICE / PRACTICE' (tier line and leg line) shows once */
  // Roll-outs 3 + 4 (Hayden 09:05): the game's old reward card and its first-level-up poster drew the unlocked shirt as a 3D render of the
  // player (in a shirt that often didn't match). They now show the generated shirt photo in the unlocked colour (the same recolour as the new
  // Result), and the card's top figure becomes the player's Locker photo in his own shirt. Only the reward overlay and the poster are watched
  // (a body childList observer, no subtree), so nothing runs during play.
  const swapShirt = (ri, L) => { if (v3Lk()) return true;   /* doc 74: under v3 the reward tile keeps career3's own render (the figure in the reward shirt) */
    if (!ri || ri.dataset.rb == L) return true; const img = ri.querySelector('img'); if (!img) return false;   // not drawn yet: try again on the next change
    const r = (window.C3 && C3.rewardAt && L) ? C3.rewardAt(L) : null; ri.dataset.rb = L; if (!r || r.k !== 'shirt') return true; img.style.visibility = 'hidden';
    const put = url => { if (!url) return; img.src = url; ri.classList.add('rb-ri-photo'); if (ri.closest('#lvFirst')) ri.classList.add('rb-lv-photo'); img.removeAttribute('style'); };
    const u = recolour(shirtBase(), r.v, shirtFb(), put); if (u) put(u); return true; };
  let lvMO = null, lvEl = null; const lvStop = () => { if (lvMO) lvMO.disconnect(); lvMO = null; lvEl = null; };
  const fixReward = () => { try {
    const ov = $id('c3rw'); if (ov) { const unl = $id('c3rwUnl'); const m = unl && unl.textContent.match(/Level (\d+)/); if (m) swapShirt(unl.querySelector('.ri.ri-hero'), +m[1]);
      const h = ov.querySelector('img.rwhero:not([data-rb])'); if (h && !v3Lk()) {   /* doc 74: under v3 the reward hero stays the player's own render */ h.dataset.rb = 1; const base = meFem() ? 'lk_f' : 'lk_m', hex = myShirt();
        const fb = (() => { try { return sceneImg(career().tier); } catch (e) { return sceneImg(0); } })();   // ChatGPT P2: the venue, never an empty top
        const put = url => { if (url) { h.src = url; h.classList.add('rb-rwphoto'); h.style.visibility = ''; } }; const u = recolour(base, hex, fb, put); if (u) put(u); else h.style.visibility = 'hidden'; } }
    // the first-level-up poster clones the reward tile; it may be filled after it is added, so it is watched until its photo is in (ChatGPT P1)
    const lf = $id('lvFirst'); if (lf) { const n = lf.querySelector('.n'), ri = lf.querySelector('.ri'), L = n ? +n.textContent : 0;
      if (ri && L) { if (ri.dataset.rblv != L) { delete ri.dataset.rb; ri.classList.remove('rb-ri-photo'); ri.dataset.rblv = L; } swapShirt(ri, L); if (ri.classList.contains('rb-ri-photo')) ri.classList.add('rb-lv-photo'); }
      // the poster is watched for as long as it is on the page (not only until its first photo), so a poster filled late, or the same poster
      // re-used for another level, is always caught (ChatGPT P1); a finished tile returns at once, and the watcher goes when the poster does
      if (lvEl !== lf) { lvStop(); lvEl = lf; lvMO = new MutationObserver(() => { if (!document.body.contains(lf)) { lvStop(); return; } fixReward(); }); lvMO.observe(lf, { childList: true, subtree: true, characterData: true }); } }
  } catch (e) {} };
  { let rwMO = null; new MutationObserver(() => { const ov = $id('c3rw'); if (ov && !ov.dataset.rbw) { ov.dataset.rbw = 1; if (rwMO) rwMO.disconnect(); rwMO = new MutationObserver(fixReward); rwMO.observe(ov, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); }
      if (lvEl && !document.body.contains(lvEl)) lvStop();   // ChatGPT P2: the poster left the page, so its watcher goes too
      if ($id('lvFirst') || ov) fixReward(); }).observe(document.body, { childList: true }); }
  window.TOPS_RB = { open, close, render, model, showResult, pickUnlock, shirtImg, recolour, fixReward, myShirt, meFem, v3Lk, lkFig, lkInfo: () => { const w = $id('rbLkFig'), u = w && w.querySelector('img').src, m = u && lkTop[u]; if (!w || w.hidden || !m) return null; const H = parseFloat(w.style.height); return { head: Math.round(parseFloat(w.style.top) + m[0] * H), H, u }; } };
})();
;try { if (window.TOPS_PRE) TOPS_PRE.ready(window.TOPS_REBRAND !== false); } catch (e) {}   // EXP-OLDOUT: the new look is installed (or off); only reached if the block above didn't throw
