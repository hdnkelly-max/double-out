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
  const BUILT = { tonight: 1, season: 1, locker: 1, shop: 1, practice: 1, circuit: 1, money: 1 };
  if (S3) S3.attach(() => { try { render(); } catch (e) { console.warn('s3 render', e); } }, (t, l) => { tab = t; if (l) lk = l; render(); try { const m = $id('rbMain') || document.querySelector('#rbApp .rb-scr'); if (m) m.scrollTop = 0; } catch (e) {} });   // until each new screen lands, the tab opens the old one
  let tab = S3 ? 'circuit' : 'tonight', lk = 'load', sel = null, shopMsg = '', cardF = 'all', shopSub = 'darts', setOpen = '';
  function ensure() {
    let el = $id('rbApp'); if (el) return el;
    el = document.createElement('div'); el.id = 'rbApp'; el.hidden = true;
    el.innerHTML = `<header class="rb-hd"><span class="rb-wm">TOPS</span><button class="rb-me" type="button" id="rbMe" aria-label="Your level, open Locker"><span class="rb-face" id="rbFace" style="width:30px;height:30px;flex-basis:30px"></span><span class="rb-nm" id="rbName"></span><span class="rb-ring" id="rbRing" style="width:30px;height:30px;flex-basis:30px"></span></button><span class="rb-bank rb-num" id="rbBank"></span><button class="rb-ib" type="button" id="rbMenu" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header><nav class="rb-tabs" id="rbTabs" role="tablist"></nav><main id="rbMain" style="flex:1;display:flex;flex-direction:column;min-height:0"></main>`;
    document.body.appendChild(el);
    const back = document.createElement('button'); back.id = 'rbBack'; back.type = 'button'; back.hidden = true; back.textContent = 'New look ›'; back.onclick = () => open('tonight'); document.body.appendChild(back);
    el.querySelector('#rbMe').onclick = () => { tab = 'locker'; lk = 'load'; render(); };
    el.querySelector('#rbMenu').onclick = () => { const m = $id('rbMenuSheet'); if (m) { m.remove(); return; } const d = document.createElement('div'); d.id = 'rbMenuSheet'; d.className = 'rb-msheet'; d.innerHTML = `<button type="button" data-m="look">Edit look</button><button type="button" data-m="title">Main menu</button>`; el.appendChild(d);
      setTimeout(() => { const off = ev => { if (!d.isConnected) { document.removeEventListener('pointerdown', off, true); return; } if (!d.contains(ev.target) && ev.target.id !== 'rbMenu' && !ev.target.closest('#rbMenu')) { d.remove(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
      d.onclick = e => { const k = e.target.dataset && e.target.dataset.m; if (!k) return; d.remove(); if (k === 'title') { close(); try { if (window.TOPS_USERNAV) TOPS_USERNAV(showTitle); else showTitle(); } catch (x) {} }   /* BUG-MENU: the player's own Main menu, not the boot's */ else if (k === 'look') { close(); const b = $id('btnLook'); if (b) b.click(); } }; };
    return el;
  }
  function open(t) { if (resOn) return; const el = ensure(); if (S3 && (t === 'tonight' || t === 'season')) t = 'circuit'; tab = t || tab; el.hidden = false; $id('rbBack').hidden = true; render(); }
  function close() { clearInterval(armT); const el = $id('rbApp'); if (el) el.hidden = true; }
  /* live bug (05:45): Setup & gear showed an empty old Store (no dart, no list): switching the hub tab alone doesn't draw it. Press the game's own
     hub tab button, which switches and draws (Store → showShop, Player → showPlayer, Practice → renderPractice); Setup & gear lands on the Setup tab */
  function toOld(t) { close(); const b = $id('rbBack'); if (b) b.hidden = false; const k = OLD[t] || 'play'; try { const bt = document.querySelector(`#hubTabs [data-t="${k}"]`); if (bt) bt.click(); else hubTab(k); if (t === 'kit') showShop('setup', true); } catch (e) { console.warn('rb old tab', e); try { hubTab(k); } catch (e2) {} } }
  function render(keepSheet) {
    if (!keepSheet) { const ms = $id('rbMenuSheet'); if (ms) ms.remove(); }   /* #39: the game's soft portrait refresh keeps an open ☰ sheet */
    const M = model(); if (!M) { close(); return; }
    $id('rbName').textContent = M.name; $id('rbBank').textContent = money(M.bank); $id('rbRing').innerHTML = ring(M.pct, M.v.lv, 30);
    try { const p = V.portrait(save.look, save.name, M.c.tier, 0); if (p) $id('rbFace').style.backgroundImage = `url(${p})`; } catch (e) {}
    $id('rbTabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
    qa('#rbTabs button').forEach(b => b.onclick = () => { const k = b.dataset.t; if (S3 && S3.navClear) S3.navClear(); if (BUILT[k]) { tab = k; render(); const sc = document.querySelector('#rbMain .rb-scr'); if (sc) sc.scrollTop = 0; } else toOld(k); });
    let html = ''; try { html = S3 && S3.owns(tab) ? S3.view(tab) : tab === 'season' ? season(M) : tab === 'locker' ? locker(M) : tab === 'shop' ? shop(M) : tab === 'practice' ? practice(M) : tonight(M); } catch (e) { console.warn('rb tonight', e); close(); return; }
    $id('rbMain').innerHTML = `<section class="rb-scr">${html}</section>`; wire(M); if (S3) { try { S3.wire(); } catch (e) { console.warn('s3 wire', e); } }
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
      : `<button class="rb-primary" type="button" id="rbGo"><b>Walk on</b><small>${tot ? `Entry ${money(tot)} · leaves ${money(c.bank - tot)}` : 'Free entry'}</small></button>`;
    let season = '';
    if (rows && yi >= 0) { const gap = yi <= 1 ? 0 : rows[1].pts - rows[yi].pts; season = `<button class="rb-link" type="button" id="rbSeason">Week ${wk} of ${sn.len} · ${ord(yi + 1)}${yi <= 1 ? ' · promotion places' : ` · ${gap} pt${gap === 1 ? '' : 's'} off 2nd`} ›</button>`; }
    const used = !!(sn && sn.side), nd = nextDart(M.v.lv);
    const side = n.intro ? '' : `<div class="rb-g2 rb-tiles"><button class="rb-card rb-tile" type="button" id="rbMoneyTile" ${used ? 'disabled' : ''}><span class="rb-t1">Money match</span><span class="rb-sub">${used ? 'Used this week' : 'Back room · ' + money(MM_PAY[c.tier] || 30)}</span></button><button class="rb-card rb-tile" type="button" id="rbNext"><span class="rb-t1">${nd ? 'Next dart' : 'Next level'}</span><span class="rb-sub">${nd ? esc(nd.b.n.replace(/ \d+g$/, '').replace(/^(Harrows|Red Dragon|Target|Shot|Winmau|Unicorn) /, '')) + ' · Lv ' + nd.lv : 'Level ' + (M.v.lv + 1)}</span>${nd ? `<span class="rb-tdart" style="background-image:url(${dartImg(nd.b, 'ds')})"></span>` : ''}</button></div>`;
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
  function locker(M) {
    const { c, v } = M;
    const seg = `<div class="rb-seg" role="tablist">${[['load', 'Loadout'], ['stats', 'Stats'], ['cards', 'Cards'], ['troph', 'Trophies']].map(([a, b]) => `<button type="button" role="tab" aria-selected="${lk === a}" data-lk="${a}">${b}</button>`).join('')}</div>`;
    if (lk === 'stats') return seg + stats(M);
    if (lk === 'cards') return seg + cards(M);
    if (lk === 'troph') { const sh = S3 && S3.shelf ? S3.shelf() : null; return seg + (sh || trophies(M)); }   /* EXP-IDLE 3: the Season 3 shelf (behind s3x=1), else the old list */
    const t = M.t, title = v.title || '', nd = nextDart(v.lv);
    const hero = `<div class="rb-hero" style="height:170px"><div class="rb-im" id="rbLkHero" data-base="${v3Lk() ? 'lk74' : meFem() ? 'lk_f' : 'lk_m'}" style="background:${lockerHeroBg(c.tier)}"></div>${v3Lk() ? lkFigTag() : ''}<div class="rb-sh2" style="background:linear-gradient(90deg,rgba(10,12,14,.9) 0,rgba(10,12,14,.25) 62%,rgba(10,12,14,0) 80%)"></div><div class="rb-tx" style="right:42%"><span class="rb-big" style="font-size:32px">${esc(M.name)}</span><span class="rb-sub">${title ? esc(title) + ' · ' : ''}${esc(t.n)}</span></div></div>`;
    const lvl = `<div class="rb-card" style="flex-direction:row;align-items:center;gap:14px"><div class="rb-ring">${ring(M.pct, v.lv)}</div><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${M.need - v.xp} XP to level ${v.lv + 1}</span>${nd ? `<div style="display:flex;align-items:center;gap:8px"><div class="rb-slot rb-dart rb-r8" style="width:84px;flex:0 0 84px"><div class="rb-im" style="background-image:url(${dartImg(nd.b, 'ds')})"></div></div><span class="rb-sub" style="font-size:12.5px">${nd.lv === v.lv + 1 ? 'Next level' : 'Level ' + nd.lv}: ${esc(nd.b.n.replace(/ \d+g$/, ''))} unlocks</span></div>` : ''}</div></div>`;
    let game = '';
    const A = window.TOPS_ST2_API, st = window.TOPS_st && TOPS_st();
    if (A && st && window.TOPS_ST2 && TOPS_ST2()) {
      const kp = A.kitPts(), cap = Math.min(85, A.capNow()), seg10 = x => Math.round(Math.max(0, Math.min(cap, x)) / cap * 10);
      const rows = A.STATS.map(x => { const me = st.v[x.id], k = kp[x.id] || 0, f = seg10(me), g = Math.max(0, seg10(me + k) - f); return `<div class="rb-stt"><span>${esc(x.n)}</span>${meter(10, f, { ghost: g })}<b>${me + k}</b><button class="rb-plus" type="button" data-st="${x.id}" aria-label="Add a point to ${esc(x.n)}" ${st.bank > 0 && me < cap ? '' : 'disabled'}>+</button></div>`; }).join('');
      game = `<div class="rb-card">${sh('Your game')}${st.bank > 0 ? `<div class="rb-chips">${chip(st.bank + ' point' + (st.bank > 1 ? 's' : '') + ' to spend · tap +', 'g')}</div>` : ''}${rows}<div class="rb-mlab"><span><span class="rb-key rb-kf"></span>You</span><span><span class="rb-key rb-kg"></span>From your kit</span><span>Cap ${cap} at ${esc(t.n.replace(/ singles| league/i, ''))}</span></div></div>`;
    }
    const b = barrel(), shirt = (save.look && save.look.shirt) || '';
    const kit = `<div class="rb-sh" style="margin-top:2px"><h3>Kit</h3></div><div class="rb-g2"><button class="rb-card" type="button" data-go="shop" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot rb-sq" style="background:var(--dartbg)"><div class="rb-im" style="background-image:url(${dartImg(b, 'ds')});background-size:92% auto"></div><span class="rb-chip" style="position:absolute;left:8px;top:8px">Equipped</span></div><div style="padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px"><small class="rb-kick" style="font-size:11px">Darts</small><span class="rb-t2" style="font-size:14px">${esc(b.n)}</span><span class="rb-sub" style="font-size:12.5px">Change in Shop ›</span></div></button><div class="rb-card" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot rb-sq"><div class="rb-im" style="background-image:${shirt ? `linear-gradient(${shirt},${shirt}),` : ''}url(${IMG}shirt.jpg);${shirt ? 'background-blend-mode:color,normal' : ''}"></div><span class="rb-chip" style="position:absolute;left:8px;top:8px">Wearing</span></div><div style="padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px"><small class="rb-kick" style="font-size:11px">Shirt</small><span class="rb-t2" style="font-size:14px">Your colours</span><span class="rb-sub" style="font-size:12.5px">New ones every 5 levels</span></div></div></div>`;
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
  function dState(b) { const G = window.TOPS_GATE, own = (save.owned || []).includes(b.id), eq = save.barrel === b.id || (!save.barrel && b.id === BARRELS[0].id), g = !own && G ? G.gateBarrel(b) : null; return { own, eq, g, sp: !!(g && g.sp), lockLv: g && g.lv && !g.res ? g.lv : 0, res: !!(g && g.res), cost: price(b.price) }; }
  /* Round 2 #1 (Hayden 06:05): Setup & gear in the new look, inside Shop (no old Store shell, no second bottom nav). Data is the game's own
     (SHAFTS, FSHAPES, POINTS, FLIGHTS, GEAR, kit points); every pick or buy presses the game's own control, rendered off-screen by showShop, so
     prices, the bank, ownership and the save stay the game's. */
  const shopSeg = () => `<div class="rb-seg" role="tablist"><button type="button" role="tab" aria-selected="${shopSub !== 'setup'}" data-sub="darts">Darts</button><button type="button" role="tab" aria-selected="${shopSub === 'setup'}" data-sub="setup">Setup &amp; gear</button></div>`;
  const SETUP_KEYS = () => [['flight', 'Flight shape', typeof FSHAPES !== 'undefined' ? FSHAPES : []], ['shaft', 'Shaft', typeof SHAFTS !== 'undefined' ? SHAFTS : []], ['point', 'Point', typeof POINTS !== 'undefined' ? POINTS : []]];
  const partState = (key, it) => { const own = (save.ownedSetup || []).includes(key + ':' + it.id) || it.price === 0, cur = ((save.setup || {})[key] || (key === 'flight' ? 'standard' : key === 'shaft' ? 'med' : 'std')) === it.id, cost = price(it.price), bank = career() ? career().bank : 0; let gate = null; try { gate = !own && window.TOPS_GATE && TOPS_GATE.gatePart ? TOPS_GATE.gatePart(key, it.id) : null; } catch (e) {} return { own, cur, cost, gate, short: !own && !gate && bank < cost ? cost - bank : 0 }; };  // level gate = the game's own (v12 PART_LV)
  // one purchase per 700 ms across re-renders (ChatGPT P1: the guard must outlive the binding); a refused buy frees it at once
  let buyAt = 0; const buyOnce = () => { const t = Date.now(); if (t < buyAt) return false; buyAt = t + 700; return true; }, buyFree = () => { buyAt = 0; };
  function setup(M) {
    // round 2 #1 as approved (r2 card 1): your setup (dart + the five kit stats as thin bars), then one list (Flights, Shafts, Points, Gear) that opens in place
    const b = barrel(); let img = ''; try { img = V.dartShot(save.flight, Object.assign({ barrel: b }, setupParts())); } catch (e) { img = dartImg(b, 'ds'); }
    const A = window.TOPS_ST2_API, st = window.TOPS_st && TOPS_st(); let bars = '';
    if (A && st && window.TOPS_ST2 && TOPS_ST2()) { const kp = A.kitPts(), cap = Math.min(85, A.capNow()), pc = x => Math.max(0, Math.min(100, x / cap * 100)); bars = `<div class="rb-sbars">${A.STATS.map(x => { const me = st.v[x.id], k = kp[x.id] || 0; return `<div class="rb-sbr"><span>${esc(x.n)}</span><div class="rb-sbar"><i class="rb-f" style="width:${pc(me)}%"></i>${k > 0 ? `<i class="rb-gh" style="width:${pc(me + k) - pc(me)}%"></i>` : ''}</div><b class="rb-num">${me + k}</b></div>`; }).join('')}</div>`; }
    const hero = `<div class="rb-card">${sh('Your setup · ' + esc(b.n))}<div class="rb-slot rb-dart rb-r8" style="aspect-ratio:3.2/1;background:var(--dartbg)"><div class="rb-im" style="background-image:url(${img});background-size:92% auto"></div></div>${bars}</div>`;
    const msg = shopMsg ? `<div class="rb-card" role="status" style="padding:10px 14px"><span class="rb-sub">${esc(shopMsg)}</span></div>` : ''; shopMsg = '';
    const thumb = `<span class="rb-slot rb-dart rb-r8 rb-sth" style="background:var(--dartbg)"><span class="rb-im" style="background-image:url(${img});background-size:96% auto"></span></span>`;
    const row = (key, title, sub, right, open, body) => `<div class="rb-strow"><button type="button" class="rb-acc" data-acc="${key}" aria-expanded="${open}">${key === 'gear' ? `<span class="rb-slot rb-r8 rb-sth"><span class="rb-im" style="background-image:url(${IMG}backroom.jpg);background-position:70% 50%"></span></span>` : thumb}<span class="rb-optx"><b>${title}</b><small>${sub}</small></span>${right}<span class="rb-chev" style="transform:rotate(${open ? 90 : 0}deg)">›</span></button>${open ? `<div class="rb-opts">${body}</div>` : ''}</div>`;
    const opt = (key, it) => { const p = partState(key, it); const right = p.cur ? chip('Using') : p.own ? chip('Owned') : p.gate ? chip(IC.lock + ' Level ' + p.gate.lv + ' · ' + money(p.cost), 'l') : p.short ? chip(money(p.cost) + ' · ' + money(p.short) + ' short', 'l') : `<span class="rb-buyp">${money(p.cost)}</span>`; return `<button type="button" class="rb-opt" data-part="${key}" data-pid="${it.id}" aria-pressed="${p.cur}" ${p.short || p.gate ? 'aria-disabled="true"' : ''}><span class="rb-optx"><b>${esc(it.n)}</b><small>${esc(it.s)}</small></span>${right}</button>`; };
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
    const gear = typeof GEAR !== 'undefined' ? GEAR : [], gBank = career() ? career().bank : 0,
      gCan = it => !!career() && gearCount(it.id) < (it.rep || 1) && gBank >= it.price,   // the game's own buy test (showShop gearList onclick): not maxed, career, bank >= price; no level gate or discount on gear
      gOpen = setOpen === 'gear', gOwned = gear.filter(it => gearCount(it.id) >= (it.rep || 1)).length;
    // the rows use the same gCan as the chip, so a row's buy price and the "N new" chip can never disagree (ChatGPT P2)
    const gBody = gear.map(it => { const cnt = gearCount(it.id), max = it.rep || 1, own = cnt >= max, short = !own && !gCan(it) ? Math.max(0, it.price - gBank) : 0; const right = own ? chip('Owned') : short ? chip(money(it.price) + ' · ' + money(short) + ' short', 'l') : `<span class="rb-buyp">${money(it.price)}</span>`; return `<button type="button" class="rb-opt" data-gear="${it.id}" aria-pressed="${own}" ${own || short ? 'aria-disabled="true"' : ''}><span class="rb-optx"><b>${esc(it.n)}${it.rep ? ` <span class="rb-sub">${cnt}/${max}</span>` : ''}</b><small>${esc(it.s || '')}</small></span>${right}</button>`; }).join('');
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
        // find the game's row by its own name (the list order and length can differ from the data arrays)
        const row = it && $id('setupList') && [...$id('setupList').querySelectorAll('.opt')].find(r => { const t = r.querySelector('.t'); return t && t.textContent.trim() === it.n; }); if (row) { const was = JSON.stringify([save.setup, save.ownedSetup]); row.click(); if (JSON.stringify([save.setup, save.ownedSetup]) === was) { const go = row.nextElementSibling && row.nextElementSibling.querySelector('.st2go'); if (go) go.click(); } } }
    } catch (e) { console.warn('rb setup press', e); }
    try { if (prevTab && hubTab.cur !== prevTab) hubTab(prevTab); } catch (e) {}
    return JSON.stringify([save.setup, save.ownedSetup, save.gear, save.flight, save.flightCustom, career() && career().bank]) !== before;
  }
  /* ---------- S4 (behind ?s4=1): the Shop rebuild (ChatGPT rounds 1-3: 5.0 -> 9.2/10, prototype BDQATqHRnuBJFheKUxckKB).
     The dart in your hand big, the latest unlock you can buy, every dart as a row that opens a side-by-side compare in plain words, a reason
     on every 'no'. Shafts, flights and points are a small workshop: tap a part and the game's own render of your assembled dart shows it.
     Buying and equipping write the save directly with the game's own rules (price, bank, level gate, sponsor sets), instead of pressing the
     old shop's hidden buttons: that press could miss the row and reply 'the shop said no' (David, S3). Darts change looks and feel only. */
  let s4seg = 'darts', s4cmp = '', s4pv = null, s4msg = '';
  const S4K = { assassin: ['Brass', 'Smooth', 'Straight', 'Plain brass'], neutron: ['Brass', 'Ringed', 'Straight', 'Satin brass, ringed'], corexl: ['70% tungsten', 'Light rings', 'Slim straight', 'Silver, light rings'],
    supergrip: ['90% tungsten', 'Micro-grip', 'Straight', 'Black, fine texture'], razor: ['85% tungsten', 'Razor-cut', 'Straight', 'Silver, razor-cut rings'], vapor8: ['90% tungsten', 'Light rings', 'Slim', 'Gunmetal'],
    zen: ['90% tungsten', 'Even rings', 'Torpedo', 'Silver, even rings'], mvg: ['90% tungsten', 'Ringed', 'Straight', 'Onyx black, green trim'], asp: ['90% tungsten', 'Scalloped', 'Front-weighted', 'Silver, red trim'],
    ga: ['90% tungsten', 'Smooth', 'Straight', 'Polished silver'], littler: ['90% tungsten', 'Grip all over', 'Straight', 'Black, purple trim'], power: ['95% tungsten', 'Ringed', 'Straight', 'Black, gold rings'] };
  const s4k = b => S4K[b.id] || ['Tungsten', 'Ringed', 'Straight', ''];
  const s4gw = g => g.toLowerCase() + (/grip/i.test(g) ? '' : ' grip');   /* 'micro-grip', 'smooth grip', never 'micro-grip grip' (ChatGPT P3) */
  const s4g = b => +((b.n.match(/(\d+)g$/) || [])[1] || 0);
  const s4nm = b => b.n.replace(/ \d+g$/, '');
  const S4SAME = 'Same accuracy. Same release window. Your choice of look and feel.';
  const S4LOCK = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5.5" width="8" height="5.5" rx="1"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5"/></svg>';
  const s4photo = b => DART_PHOTO[b.id] ? `${IMG}d_${b.id}.jpg` : dartImg(b, 'ds');
  /* what a dart's row says: Equipped, Equip (owned), the price, or why not */
  function s4st(b) { const st = dState(b), c = career(), bank = c ? c.bank : 0;
    if (st.eq) return { k: 'eq', st }; if (st.own) return { k: 'own', st }; if (st.sp) return { k: 'sp', st }; if (st.res) return { k: 'res', st }; if (st.lockLv) return { k: 'lv', st };
    if (bank < st.cost) return { k: 'cash', st, short: st.cost - bank }; return { k: 'buy', st }; }
  function s4cell(b) { const s = s4st(b);
    return s.k === 'eq' ? `<span class="s4-eqd">Equipped</span>` : s.k === 'own' ? `<span class="s4-eqb" data-s4equip="${b.id}">Equip</span><small>Owned</small>`
      : s.k === 'lv' ? `<span class="s4-lk">${S4LOCK}Level ${s.st.lockLv}</span><small>${money(s.st.cost)}</small>` : s.k === 'res' ? `<span class="s4-lk">${S4LOCK}Reserved</span><small>${money(s.st.cost)}</small>`
      : s.k === 'sp' ? `<span class="s4-lk">Sponsor set</span><small>Not sold</small>` : s.k === 'cash' ? `<span>${money(s.st.cost)}</span><small>${money(s.short)} short</small>` : `<span>${money(s.st.cost)}</span><small>Can buy</small>`; }
  function s4buy(b) { const s = s4st(b), c = career(); if (s.k === 'own' || s.k === 'eq') return s4equip(b);
    if (s.k !== 'buy' || !c) return { ok: false, why: s.k === 'lv' ? `Unlocks at level ${s.st.lockLv}` : s.k === 'cash' ? `${money(s.short)} short` : s.k === 'sp' ? 'Comes with a sponsor deal' : 'Not for sale yet' };
    c.bank -= s.st.cost; save.owned = (save.owned || []).concat(b.id); save.barrel = b.id; try { noiseBurst({ dur: .08, freq: 3000, q: 3, gain: .15 }); } catch (e) {} try { persist(); } catch (e) {} s4look(); return { ok: true }; }
  function s4equip(b) { if (!(save.owned || []).includes(b.id) && b.id !== BARRELS[0].id) return { ok: false, why: 'Not yours yet' }; save.barrel = b.id; try { persist(); } catch (e) {} s4look(); return { ok: true }; }
  const s4look = () => { try { V.setPlayerLook(save.look, save.flight, save.name, career() ? career().tier : 0); } catch (e) {} };
  /* parts: the game's own rule (game4.js setup list): free parts are owned, buying takes the bank, then it's set on */
  const S4PK = { shafts: ['shaft', () => SHAFTS], flights: ['flight', () => FSHAPES], points: ['point', () => POINTS] };
  function s4part(seg, id) { const [key, L] = S4PK[seg], it = L().find(x => x.id === id), c = career(); if (!it) return { ok: false, why: 'Not found' }; const p = partState(key, it);
    if (p.cur) return { ok: true }; if (!p.own) { if (p.gate) return { ok: false, why: `Unlocks at level ${p.gate.lv}` }; if (!c || c.bank < p.cost) return { ok: false, why: `${money(p.cost - (c ? c.bank : 0))} short` };
      c.bank -= p.cost; save.ownedSetup = (save.ownedSetup || []).concat(key + ':' + it.id); try { noiseBurst({ dur: .08, freq: 3000, q: 3, gain: .15 }); } catch (e) {} }
    save.setup = Object.assign({}, save.setup || {}, { [key]: it.id }); try { persist(); } catch (e) {} s4look(); return { ok: true }; }
  function s4shot(over) { try { return V.dartShot(save.flight, Object.assign({ barrel: barrel() }, setupParts(), over || {})); } catch (e) { return dartImg(barrel(), 'ds'); } }
  const s4partWords = (seg, it) => seg === 'shafts' ? `${Math.round(it.len * 1000)} mm · ${/carbon/i.test(it.n) ? 'carbon' : /alum|spin/i.test(it.n) ? 'aluminium' : 'nylon'}` : seg === 'points' ? `${Math.round(it.len * 1000)} mm · ${it.id === 'gold' ? 'gold' : it.id === 'black' ? 'black, grip-cut' : 'steel'}` : (it.id === 'standard' ? 'Standard shape' : it.id[0].toUpperCase() + it.id.slice(1) + ' shape');
  function s4thumb(seg, it) { const fc = /^#/.test(save.flight || '') ? save.flight : '#ff6a1a';
    if (seg === 'flights') { const F = { standard: '0,30 46,2 96,2 100,30 96,58 46,58', slim: '0,30 50,14 100,14 104,30 100,46 50,46', kite: '0,30 70,0 100,22 100,38 70,60', pear: '0,30 40,10 86,4 98,30 86,56 40,50' }[it.id] || '0,30 46,2 96,2 100,30 96,58 46,58';
      return `<svg viewBox="-4 -2 112 64" width="70" height="42" aria-hidden="true"><polygon points="${F}" fill="${fc}" fill-opacity=".92"/><path d="M0 30h100" stroke="#000" stroke-opacity=".25"/></svg>`; }
    const w = it.len * 1000 * 1.6, col = it.col != null ? '#' + it.col.toString(16).padStart(6, '0') : seg === 'shafts' ? '#e9ecef' : '#cfd4d9';
    if (seg === 'shafts') return `<svg viewBox="0 0 90 40" width="74" height="34" aria-hidden="true"><rect x="${45 - w / 2}" y="15" width="${w}" height="10" rx="3" fill="${col}" stroke="#7d848c" stroke-opacity=".6"/></svg>`;
    return `<svg viewBox="0 0 90 40" width="74" height="34" aria-hidden="true"><path d="M${45 + w / 2} 17L${45 - w / 2 + 6} 19L${45 - w / 2} 20L${45 - w / 2 + 6} 21L${45 + w / 2} 23Z" fill="${col}" stroke="#7d848c" stroke-opacity=".5"/></svg>`; }
  /* the trial dart is thrown in practice only (the game reads barrel() for the throw and the dart model); any other match uses your own */
  try { const _barrel = window.barrel; if (typeof _barrel === 'function' && !_barrel.__s4) { const w = function () { try { if (window.TOPS_S4FLAG === true && window.TOPS_TRY && typeof S !== 'undefined' && S && S.practice) { const t = BARRELS.find(b => b.id === window.TOPS_TRY); if (t) return t; } } catch (e) {} return _barrel.apply(this, arguments); }; w.__s4 = 1; window.barrel = w; } } catch (e) {}
  function s4shop(M) {
    const c = M.c, mine = barrel(), msg = s4msg ? `<div class="s4-msg" role="status">${esc(s4msg)}</div>` : ''; s4msg = '';
    const seg = `<div class="s4-seg" role="tablist">${[['darts', 'Darts'], ['shafts', 'Shafts'], ['flights', 'Flights'], ['points', 'Points']].map(([k, n]) => `<button type="button" role="tab" aria-selected="${s4seg === k}" data-s4seg="${k}">${n}</button>`).join('')}</div>`;
    let h = '';
    if (s4seg === 'darts') {
      h += msg;
      const [m0, g0] = s4k(mine), latest = BARRELS.filter(b => s4st(b).k === 'buy').sort((a, b) => b.price - a.price)[0];
      h += `<div class="s4-hand"><div class="s4-pic${DART_PHOTO[mine.id] ? '' : ' s4-render'}" style="background-image:url(${s4photo(mine)})"><span class="s4-badge">Equipped</span></div><div class="s4-tx"><span class="s4-dnm">${esc(s4nm(mine))}</span><span class="s4-sub">${s4g(mine)} g · ${m0} · ${s4gw(g0)}</span>
        <div class="s4-chips"><button type="button" class="s4-chip" data-s4seg="shafts">Shaft<small>${esc(s4partWords('shafts', setupParts().shaft).split(' ·')[0])}</small></button><button type="button" class="s4-chip" data-s4seg="flights">Flight<small>${esc(setupParts().fl.id)}</small></button><button type="button" class="s4-chip" data-s4seg="points">Point<small>${esc(s4partWords('points', setupParts().pt).split(' ·')[0])}</small></button><button type="button" class="s4-chip" data-s4jump>All darts ↓</button></div></div></div>`;
      if (latest) { const [m, g] = s4k(latest), left = c.bank - s4st(latest).st.cost;
        h += `<div class="s4-sh"><h3>Latest unlock</h3><span class="s4-sub">${money(s4st(latest).st.cost)}</span></div>
        <div class="s4-next"><div class="s4-pic${DART_PHOTO[latest.id] ? '' : ' s4-render'}" style="background-image:url(${s4photo(latest)})"></div><div class="s4-tx"><span class="s4-dnm">${esc(s4nm(latest))}</span><span class="s4-sub">${s4g(latest)} g · ${m} · ${s4gw(g)}</span><span class="s4-line">${esc(s4k(latest)[3])}. ${esc(latest.s.split('.')[0].replace(/ grip$/, ''))}.</span>
          <div class="s4-two"><button type="button" class="rb-ghost" data-s4try="${latest.id}">Try in Practice</button><button type="button" class="rb-primary" data-s4buy="${latest.id}"><b>Buy &amp; equip</b><small>${money(s4st(latest).st.cost)} · leaves ${money(left)}</small></button></div>
          <span class="s4-same">${S4SAME}</span></div></div>`; }
      h += `<div class="s4-sh" id="s4All"><h3>All darts</h3><span class="s4-sub">Tap one to compare · ${BARRELS.filter(b => dState(b).own || dState(b).eq).length} of ${BARRELS.length} owned</span></div><div class="s4-list">${BARRELS.map(b => `<button type="button" class="s4-it" data-s4cmp="${b.id}"><span class="s4-th${DART_PHOTO[b.id] ? '' : ' s4-render'}" style="background-image:url(${DART_PHOTO[b.id] ? IMG + 'd_' + b.id + '.jpg' : dartImg(b, 'ds')})"></span><span class="s4-mid"><b>${esc(s4nm(b))}</b><span>${s4g(b)} g · ${s4k(b)[0]}</span></span><span class="s4-st">${s4cell(b)}</span><span class="s4-chev" aria-hidden="true">›</span></button>`).join('')}</div>`;
      if (s4cmp) h += s4cmpSheet(c, BARRELS.find(b => b.id === s4cmp) || mine);
    } else {
      const [key, Lf] = S4PK[s4seg], L = Lf(), cur = L.find(it => partState(key, it).cur) || L[0], pv = s4pv && s4pv.seg === s4seg ? L.find(it => it.id === s4pv.id) : null, show = pv || cur;
      const over = pv ? { [key === 'shaft' ? 'shaft' : key === 'flight' ? 'fl' : 'pt']: pv } : null;
      let act = '';
      if (pv && !partState(key, pv).cur) { const p = partState(key, pv);
        act = p.gate ? `<div class="s4-cant"><b><span class="s4-lk">${S4LOCK}Unlocks at level ${p.gate.lv}</span></b><span>Levels come from playing matches.</span></div>`
          : p.own ? `<button type="button" class="rb-primary" data-s4part="${pv.id}"><b>Equip</b><small>${esc(pv.n)}</small></button>`
          : p.short ? `<div class="s4-cant"><b>${money(p.short)} short</b><span>${esc(pv.n)} is ${money(p.cost)}. You have ${money(c.bank)}.</span></div>`
          : `<button type="button" class="rb-primary" data-s4part="${pv.id}"><b>Buy &amp; equip · ${money(p.cost)}</b><small>${esc(pv.n)} · leaves ${money(c.bank - p.cost)}</small></button>`; }
      const flights = s4seg === 'flights' ? (() => { const fl = (typeof FLIGHTS !== 'undefined' ? FLIGHTS : []).concat((window.C3 && C3.lvFlights ? C3.lvFlights() : []).filter(x => !FLIGHTS.includes(x))), fcur = save.flightCustom ? save.flight : null;
        return `<div class="s4-sh"><h3>Colour</h3></div><div class="s4-sw" role="group" aria-label="Flight colour"><button type="button" class="s4-swb s4-swset" data-fl="set" aria-pressed="${!fcur}">Set</button>${fl.map(x => `<button type="button" class="s4-swb" data-fl="${esc(x)}" aria-pressed="${fcur === x}" aria-label="${esc(x)}" style="background:${esc(x)}"></button>`).join('')}</div>`; })() : '';
      h += `<div class="s4-bench"><span class="s4-kick">${pv && pv !== cur ? 'Preview' : 'Your setup'}</span><div class="s4-bpic" style="background-image:url(${s4shot(over)})"></div><span class="s4-sub">${esc(s4nm(mine))} · ${esc(show.n)}</span>${act}</div>` + msg + flights +
        `<div class="s4-sh"><h3>${s4seg === 'flights' ? 'Shape' : s4seg[0].toUpperCase() + s4seg.slice(1)}</h3><span class="s4-sub">Tap one to see it on your dart</span></div><div class="s4-list">${L.map(it => { const p = partState(key, it);
          const st = p.cur ? `<span class="s4-eqd">Equipped</span>` : p.own ? `<span>Owned</span><small>Tap to see it</small>` : p.gate ? `<span class="s4-lk">${S4LOCK}Level ${p.gate.lv}</span><small>${money(p.cost)}</small>` : p.short ? `<span>${money(p.cost)}</span><small>${money(p.short)} short</small>` : `<span>${money(p.cost)}</span><small>Can buy</small>`;
          return `<button type="button" class="s4-it s4-part${pv === it ? ' s4-sel' : ''}" data-s4pv="${it.id}"><span class="s4-th s4-pt">${s4thumb(s4seg, it)}</span><span class="s4-mid"><b>${esc(it.n)}</b><span>${esc(s4partWords(s4seg, it))}</span></span><span class="s4-st">${st}</span></button>`; }).join('')}</div>
        <p class="s4-same">Parts fit every dart and stay on until you change them. ${S4SAME}</p>`;
    }
    return seg + h;
  }
  function s4cmpSheet(c, b) { const a = barrel(), s = s4st(b), ka = s4k(a), kb = s4k(b);
    const row = (l, x, y) => `<div class="s4-l">${l}</div><div>${x}</div><div>${y}</div>`, left = c.bank - s.st.cost;
    const act = s.k === 'buy' ? `<div class="s4-two"><button type="button" class="rb-ghost" data-s4try="${b.id}">Try in Practice</button><button type="button" class="rb-primary" data-s4buy="${b.id}"><b>Buy &amp; equip</b><small>${money(s.st.cost)} · leaves ${money(left)}</small></button></div>`
      : s.k === 'own' ? `<button type="button" class="rb-primary" data-s4equip="${b.id}"><b>Equip</b><small>In your hand from your next match</small></button>`
      : s.k === 'eq' ? `<div class="s4-cant"><b>Equipped</b><span>This is the dart in your hand.</span></div>`
      : s.k === 'lv' ? `<div class="s4-cant"><b>Unlocks at level ${s.st.lockLv}</b><span>Levels come from playing matches.</span></div>`
      : s.k === 'res' ? `<div class="s4-cant"><b>Reserved for you</b><span>Back at level ${(s.st.g && s.st.g.lv) || ''}.</span></div>`
      : s.k === 'sp' ? `<div class="s4-cant"><b>Comes with a sponsor deal</b><span>Not sold. Sponsors offer their set as you climb.</span></div>`
      : `<div class="s4-cant"><b>${money(s.short)} short</b><span>It's ${money(s.st.cost)}. You have ${money(c.bank)}.</span></div><button type="button" class="rb-ghost" data-s4try="${b.id}">Try in Practice</button>`;
    return `<div class="s4-veil" data-s4kclose><div class="s4-sheet" role="dialog" aria-label="Compare darts"><div class="s4-shd"><span class="s4-kick">Compare</span><button type="button" class="s4-x" data-s4kclose aria-label="Close">×</button></div>
      <div class="s4-sbody"><div class="s4-cmp"><div class="s4-col"><div class="s4-cpic${DART_PHOTO[a.id] ? '' : ' s4-render'}" style="background-image:url(${s4photo(a)})"></div><b>${esc(s4nm(a))}</b><small>Equipped</small></div>
        <div class="s4-col"><div class="s4-cpic${DART_PHOTO[b.id] ? '' : ' s4-render'}" style="background-image:url(${s4photo(b)})"></div><b>${esc(s4nm(b))}</b><small>${s.st.cost ? money(s.st.cost) : 'Free'}${s.st.lockLv ? ' · level ' + s.st.lockLv : ''}</small></div></div>
        <div class="s4-ctab">${row('Weight', s4g(a) + ' g', s4g(b) + ' g')}${row('Barrel', ka[0], kb[0])}${row('Grip', ka[1], kb[1])}${row('Shape', ka[2], kb[2])}${row('Finish', ka[3], kb[3])}</div>
        <span class="s4-same" style="text-align:left">${S4SAME}</span>${act}</div></div></div>`; }
  function shop(M) {
    if (window.TOPS_S4FLAG === true) return s4shop(M);
    const c = M.c, mine = barrel(); if (!sel) sel = mine.id; const b = BARRELS.find(x => x.id === sel) || mine, st = dState(b);
    const seg = shopSeg(); if (shopSub === 'setup') return seg + setup(M);
    const wt = (b.n.match(/(\d+)g$/) || [])[1], name = b.n.replace(/ \d+g$/, '').replace(new RegExp('^' + b.brand + ' '), '');
    const badge = st.eq ? chip('Equipped') : st.sp ? chip('Sponsor set', 'w') : st.own ? chip('Owned') : st.lockLv ? chip(IC.lock + ' Level ' + st.lockLv, 'l') : '';
    const photo = DART_PHOTO[b.id] ? `${IMG}d_${b.id}.jpg` : dartImg(b, 'ds');
    const hero = `<div class="rb-card" style="padding:0;gap:0;overflow:hidden"><div class="rb-slot" style="aspect-ratio:16/9;background:var(--dartbg)"><div class="rb-im" style="background-image:url(${photo});background-size:${DART_PHOTO[b.id] ? 'cover' : '88% auto'}"></div></div><div style="padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px"><div class="rb-chips">${badge}<span class="rb-kick" style="align-self:center">${esc(b.brand)}</span></div><span class="rb-big" style="font-size:28px">${esc(name)}</span><span class="rb-sub">${esc(b.s)}${wt ? ' · ' + wt + ' g' : ''}</span></div></div>`;
    const A = window.TOPS_ST2_API, names = A ? Object.fromEntries(A.STATS.map(x => [x.id, x.n])) : { sc: 'Scoring', fi: 'Finishing', ct: 'Control', rh: 'Rhythm' };
    const pa = bPts(mine), pb = bPts(b), mx = 10;
    const bars = id => { const a = pa[id], v = pb[id], dv = v - a; return `<div class="rb-cmp"><span>${names[id]}</span><div class="rb-bars"><div class="rb-bar"><i class="rb-prev" style="width:${Math.max(2, (a + 3) / (mx + 3) * 100)}%"></i></div><div class="rb-bar"><i style="width:${Math.max(2, (v + 3) / (mx + 3) * 100)}%"></i></div></div><span class="rb-d ${dv > 0 ? 'rb-up' : dv < 0 ? 'rb-dn' : 'rb-eq'}">${dv > 0 ? '+' : dv < 0 ? '−' : '±'}${Math.abs(dv)}</span></div>`; };
    const cmp = st.eq ? `<div class="rb-card">${sh('Equipped now')}<span class="rb-sub">This is the dart you throw. Pick another to compare.</span></div>` : `<div class="rb-card">${sh('vs your ' + esc(mine.n.replace(/ \d+g$/, '')))}<div class="rb-mlab"><span><span class="rb-key" style="background:#4a5156"></span>Yours</span><span><span class="rb-key rb-kt"></span>This dart</span></div>${['sc', 'fi', 'ct', 'rh'].map(bars).join('')}<span class="rb-sub" style="font-size:12px">Stat points the dart adds on top of yours.</span></div>`;
    let act = '';
    if (st.eq) act = '';
    else if (st.own) act = `<button class="rb-primary" type="button" id="rbEquip"><b>Equip</b><small>Throw with it from your next match</small></button>`;
    else if (st.sp) act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.lock}</span><div style="flex:1"><span class="rb-t2">Comes with a sponsor deal</span><div class="rb-sub">Not sold. Sponsors offer their set as you climb.</div></div></div></div>`;
    else if (st.lockLv || st.res) { const lv = M.v.lv, need = st.lockLv || (st.g && st.g.lv) || lv; act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.lock}</span><div style="flex:1;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${st.res ? 'Reserved for you · back at level ' + need : 'Unlocks at level ' + need}</span><div class="rb-chips">${chip('Level ' + need)}${chip(money(st.cost))}</div></div></div><div class="rb-mlab"><span>You · level ${lv}</span><span>${Math.max(0, need - lv)} level${need - lv === 1 ? '' : 's'} to go</span></div>${meter(10, Math.round(Math.min(1, lv / need) * 10))}<button class="rb-link" type="button" data-go="tonight" style="align-self:flex-start;min-height:44px">Play to level up ›</button></div>`; }
    else if (c.bank < st.cost) act = `<div class="rb-card"><div class="rb-lock"><span class="rb-ic">${IC.cash}</span><div style="flex:1;display:flex;flex-direction:column;gap:6px"><span class="rb-t2">${money(st.cost - c.bank)} to go</span><div class="rb-chips">${chip('Price ' + money(st.cost))}${chip('You have ' + money(c.bank), 'l')}</div></div></div><div class="rb-bar"><i style="width:${Math.min(100, c.bank / st.cost * 100)}%"></i></div></div>`;
    else act = `<button class="rb-primary" type="button" id="rbBuy"><b>Buy · ${money(st.cost)}</b><small>${money(c.bank)} → ${money(c.bank - st.cost)}</small></button>`;
    const msg = shopMsg ? `<div class="rb-card" role="status" style="padding:10px 14px"><span class="rb-sub">${esc(shopMsg)}</span></div>` : ''; shopMsg = '';
    const th = BARRELS.map(x => { const s2 = dState(x), lk = !s2.own && (s2.lockLv || s2.sp || s2.res); return `<button class="rb-th ${lk ? 'rb-lk' : ''}" type="button" data-bid="${x.id}" aria-pressed="${x.id === b.id}" aria-label="${esc(x.n)}"><div class="rb-slot rb-dart rb-r8"><div class="rb-im" style="background-image:url(${dartImg(x, 'ds')})"></div></div><small>${s2.eq ? '● Equipped' : s2.own ? '✓ Owned' : s2.sp ? 'Sponsor set' : s2.lockLv ? `<span class="rb-lkc">${IC.lock}</span>Level ${s2.lockLv} · ${money(s2.cost)}` : money(s2.cost)}</small></button>`; }).join('');
    return seg + hero + cmp + act + msg + `<div class="rb-card" style="padding:12px 0 12px 12px">${sh('All darts')}<div class="rb-thumbs" id="rbThumbs">${th}</div></div>`;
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
    const grid = `<div class="rb-grid">${L.map(c => t.own[c.id] ? `<button type="button" class="rb-cd" data-card="${c.id}" aria-label="${esc(c.name)}"><div class="rb-im" style="background-image:url(${c.art})"></div><span class="rb-n" style="text-align:left">${esc(c.name)}</span></button>` : `<div class="rb-cd rb-out" aria-label="Not collected yet">${c.no}</div>`).join('')}</div>`;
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
    const rw = `<div class="rbw-rw${won && cash > 0 ? ' rbw-gold' : ''}"><div class="rbw-cash"><small>${cashLab}</small><b class="rb-num" id="rbRCash">${s3b ? s3b.cashVal : cash < 0 ? '−' + money(-cash) : '+' + money(cash)}</b></div><div class="rbw-xp"><small>Career XP</small><b class="rb-num" id="rbRXp">+${xp} XP</b><div class="rbw-bar"><span>Lv ${v.lv}</span><i><em style="width:${pPrev * 100}%"></em><em class="rbw-gain" style="left:${pPrev * 100}%;width:${(pNow - pPrev) * 100}%"></em></i><span class="rbw-nx">${v.lv + 1}</span></div></div></div>`;
    // unlock cards: the level reward big (image for its kind), the next dart and achievements quieter
    let main = '';
    if (up) { const { rs, pick } = pickUnlock(pre0.lv, v.lv);
      if (pick) { const [L, r] = pick, more = rs.length - 1; const img = r.k === 'shirt' ? shirtImg(r.v, u => { const e = $id('rbRUnl'); if (e) e.style.backgroundImage = `url(${u})`; }) : r.k === 'flight' ? `${IMG}w_rw_darts.jpg` : r.k === 'cash' ? `${IMG}w_rw_cash.jpg` : `${IMG}w_rw_trophy.jpg`;
        main = `<div class="rbw-uc${won ? ' rbw-lv' : ''}" id="rbRUnl" style="background-image:${img ? `url(${img})` : 'none'}"><div class="rbw-x"><small>Level ${L} unlocked${more > 0 ? ` · +${more} more` : ''}</small><b>${esc(r.n.replace(/^Title: /, ''))}</b><span>${r.k === 'shirt' ? 'Wear it from your next match' : r.k === 'flight' ? 'Fit them in Shop · Setup & gear' : r.k === 'title' ? 'Your new title' : 'Added to your bank'}</span></div></div>`; } }
    let want = '';
    const nb = BARRELS.filter(x => { const d = dState(x); return !d.own && !d.g; }).sort((x, y) => x.price - y.price)[0];
    if (nb) { const cost = price(nb.price), left = Math.max(0, cost - c.bank); want = `<div class="rbw-uc rbw-sec" style="background-image:url(${IMG}w_rw_darts.jpg)"><div class="rbw-x"><small class="rbw-gk">Next dart</small><b>${esc(nb.n.replace(/ \d+g$/, '').replace(new RegExp('^' + nb.brand + ' '), ''))}</b><span>${left ? money(left) + ' to go' : 'You can buy it now'}</span></div></div>`; }
    const ach = won && extra ? `<div class="rbw-uc rbw-sec" style="background-image:url(${IMG}w_rw_trophy.jpg)"><div class="rbw-x"><small class="rbw-gk">${extra} achievement${extra > 1 ? 's' : ''} and contracts</small><b>Nice work</b><span>See them in Locker · Trophies</span></div></div>` : '';
    let tbl = '';
    if (s3b) tbl = s3b.html;
    else if (s3m) tbl = s3m.line ? `<div class="rbw-row"><span>${esc(s3m.line)}</span><em>${esc(s3m.sub)}</em></div>` : '';
    else if (!money0 && M.rows && M.yi >= 0) tbl = `<div class="rbw-row"><span>Season · ${won ? 'now' : 'still'} ${ord(M.yi + 1)}</span><em>${M.yi <= 1 ? 'Top two go up' : (M.rows[1].pts - M.rows[M.yi].pts) + ' pts off 2nd'}</em></div>`;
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
    /* S4 'Try in Practice': a banner while a shop dart is on trial (practice only; nothing is bought or equipped) */
    const tryB = window.TOPS_S4FLAG === true && window.TOPS_TRY ? BARRELS.find(b => b.id === window.TOPS_TRY) : null;
    const tryBan = tryB ? `<div class="s4-try" role="status"><span><b>Trying the ${esc(tryB.n.replace(/ \d+g$/, ''))}</b><small>In any drill. Nothing is charged; your own dart stays equipped.</small></span><button type="button" class="rb-ghost" data-s4tryend>Stop</button></div>` : '';
    const hero = `<div class="rb-hero" style="height:150px"><div class="rb-im" style="background:url(${sceneImg(c.tier)}) 50% 40%/cover no-repeat"></div><div class="rb-sh2" style="background:linear-gradient(180deg,rgba(10,12,14,0) 30%,rgba(10,12,14,.9))"></div><div class="rb-tx"><span class="rb-kick">Practice</span><span class="rb-big" style="font-size:32px">Drills</span><div class="rb-chips">${rew ? chip('This week your drill earns XP') : ''}</div></div></div>`;
    const rows = DRILLS.filter(d => !d.soon).map(d => { const sv = save.drills && save.drills[d.id], best = sv && sv.best != null ? d.fmt(sv.best) : null;
      return d.soon ? `<div class="rb-row" style="cursor:default;opacity:.55"><span class="rb-tx"><small>${esc(d.kick)} · soon</small><span class="rb-t2">${esc(d.n)}</span><span class="rb-sub">${esc(d.line)}</span></span></div>`
        : `<button class="rb-row" type="button" data-drill="${d.id}"><span class="rb-tx"><small>${esc(d.kick)}${d.darts ? ' · ' + d.darts + ' darts' : ''}</small><span class="rb-t2">${esc(d.n)}</span><span class="rb-sub">${esc(d.line)}</span>${best ? `<span class="rb-chips">${chip('Best ' + esc(best), 'l')}${chip((sv.runs || 0) + ' run' + (sv.runs === 1 ? '' : 's'), 'l')}</span>` : ''}</span><span class="rb-chev">›</span></button>`; }).join('');
    return tryBan + hero + rows;
  }
  // Walk on mirrors the game's two-tap state; kept at module level so a re-render can't lose it
  let armT = 0, goBusy = 0;
  function armSync() { const g = $id('c3Go'), go = $id('rbGo'); const armed = !!(g && g.dataset.arm); if (go) { go.querySelector('b').textContent = armed ? 'Tap again' : 'Walk on'; if (armed) go.querySelector('small').textContent = g.textContent; } return armed && !!go; }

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
    /* S4 shop */
    const s4keep = f => { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; f(); render(); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; };
    qa('#rbApp [data-s4seg]').forEach(b => b.onclick = () => { s4seg = b.dataset.s4seg; s4pv = null; s4cmp = ''; render(); const sc = document.querySelector('#rbMain .rb-scr'); if (sc) sc.scrollTop = 0; });
    qa('#rbApp [data-s4jump]').forEach(b => b.onclick = () => { const t = $id('s4All'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    qa('#rbApp [data-s4cmp]').forEach(b => b.onclick = ev => { if (ev.target.closest('[data-s4equip]')) return; s4keep(() => { s4cmp = b.dataset.s4cmp; }); });
    qa('#rbApp [data-s4kclose]').forEach(b => b.onclick = ev => { if (ev.target !== b) return; s4keep(() => { s4cmp = ''; }); });
    qa('#rbApp [data-s4equip]').forEach(b => b.onclick = ev => { ev.stopPropagation(); s4keep(() => { const r = s4equip(BARRELS.find(x => x.id === b.dataset.s4equip)); s4cmp = ''; s4msg = r.ok ? 'Equipped. It\'s in your hand from your next match.' : r.why; }); });
    qa('#rbApp [data-s4buy]').forEach(b => b.onclick = () => { if (!buyOnce()) return; s4keep(() => { const x = BARRELS.find(y => y.id === b.dataset.s4buy), r = s4buy(x); if (!r.ok) buyFree(); s4cmp = ''; s4msg = r.ok ? `${s4nm(x)} bought. It's in your hand from your next match.` : `Not bought: ${r.why}. Nothing was charged.`; }); });
    qa('#rbApp [data-s4try]').forEach(b => b.onclick = () => { s4cmp = ''; window.TOPS_TRY = b.dataset.s4try; tab = 'practice'; render(); const sc = document.querySelector('#rbMain .rb-scr'); if (sc) sc.scrollTop = 0; });
    qa('#rbApp [data-s4tryend]').forEach(b => b.onclick = () => { window.TOPS_TRY = null; render(); });
    qa('#rbApp [data-s4pv]').forEach(b => b.onclick = () => s4keep(() => { s4pv = { seg: s4seg, id: b.dataset.s4pv }; }));
    qa('#rbApp [data-s4part]').forEach(b => b.onclick = () => { if (!buyOnce()) return; s4keep(() => { const r = s4part(s4seg, b.dataset.s4part); if (!r.ok) buyFree(); else s4pv = null; s4msg = r.ok ? 'Done. Your dart has it from your next match.' : `Not bought: ${r.why}. Nothing was charged.`; }); });
    qa('#rbApp [data-acc]').forEach(b => b.onclick = () => { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; setOpen = setOpen === b.dataset.acc ? '' : b.dataset.acc; render(); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; });
    const keepY = f => { const sc = document.querySelector('#rbMain .rb-scr'), y = sc ? sc.scrollTop : 0; f(); render(); const s2 = document.querySelector('#rbMain .rb-scr'); if (s2) s2.scrollTop = y; };
    qa('#rbApp [data-fl]').forEach(b => b.onclick = () => keepY(() => { gameSetup('flight', b.dataset.fl); }));
    // one purchase per 700 ms: a double tap (or a second event on the same node before the redraw) never reaches the game's buy twice
    qa('#rbApp [data-part]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true' || b.getAttribute('aria-pressed') === 'true' || !b.isConnected || !buyOnce()) return; keepY(() => { const ok = gameSetup('part', b.dataset.part, b.dataset.pid); if (!ok) buyFree(); shopMsg = ok ? 'Set up. You throw with it from your next match.' : 'The shop said no. Nothing was charged.'; }); });
    qa('#rbApp [data-gear]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true' || !b.isConnected || !buyOnce()) return; keepY(() => { const ok = gameSetup('gear', b.dataset.gear); if (!ok) buyFree(); shopMsg = ok ? 'Bought. It\'s in your kit.' : 'The shop said no. Nothing was charged.'; }); });
    const bu = $id('rbBuy'); if (bu) bu.onclick = () => { const r = gameShop(sel, 'buy'); shopMsg = r.ok ? 'Bought and equipped.' : 'The shop said no. Nothing was charged.'; render(); };
    const eqb = $id('rbEquip'); if (eqb) eqb.onclick = () => { const r = gameShop(sel, 'equip'); shopMsg = r.ok ? 'Equipped. You throw it from your next match.' : 'Couldn\'t equip it.'; render(); };
    qa('#rbApp [data-cf]').forEach(b => b.onclick = () => { cardF = b.dataset.cf; render(); });
    const T = window.TC_API;
    const op = $id('rbOpen'); if (op && T) op.onclick = () => { try { T.openPack(T.st().picks.filter(p => p.chosen == null), () => { try { render(); } catch (e) {} }); } catch (e) { console.warn('rb open', e); } };
    const bi = $id('rbBinder'); if (bi && T) bi.onclick = () => { try { T.binder(); } catch (e) { console.warn('rb binder', e); } };
    qa('#rbApp [data-card]').forEach(b => b.onclick = () => { try { T.binder(); } catch (e) {} });
    const lo = $id('rbLoad'); if (lo && T) lo.onclick = () => { close(); const bk = $id('rbBack'); if (bk) bk.hidden = false; try { T.loadout(); } catch (e) { console.warn('rb loadout', e); } };
    qa('#rbApp [data-drill]').forEach(b => b.onclick = () => { try { startDrill(b.dataset.drill); } catch (e) { console.warn('rb drill', e); } });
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
