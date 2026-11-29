// Tūī Downs in the game (Engine, S4 town slice 1). GENERATED into tc/town.js by tools/town/build.py: edit tools/town/, not tc/town.js.
// Behind the shared S4 test flag (?s4=1, kept in tops_s4). Without it this file installs nothing and the game is today's game.
//  - The town is the landing: when the menus (#rbApp) open on the Circuit, the street opens over them. Its dock's Circuit button shows
//    the menus; a Town tab at the front of the menu tabs brings the street back.
//  - It draws on its own canvas (its own renderer), built when it opens and freed when it closes. While it's up, the game's own 3D frame
//    is skipped (menuCovers). It closes before every match, and the every-match page reset frees it again anyway.
//  - It keeps no rules. TOPS_TOWN (below) reads the Circuit (TOPS_S3.view) and does the Circuit's own actions (book, then playNext).
//    It's shaped like Career's sketch (wip/s4/town-career-api.md) so it can move into tc/s3.js later without the town changing.
//  - After a match: the town reopens at the door you left, and says how it went.
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  window.TOPS_S4FLAG = window.TOPS_S4FLAG || FLAG;
  if (!FLAG) return;
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  const BACKK = 'tops_town_back', SEENK = 'tops_town_seen';
  const VNAME = { pub: 'Kauri Arms', rsa: 'Tūī Downs RSA', arena: 'The Arena' };
  // a Circuit level plays at one door: the Pub level at the Kauri Arms, Club at the RSA, everything from the Opens up at the Arena
  const venueOf = lv => lv <= 0 ? 'pub' : lv === 1 ? 'rsa' : 'arena';
  const money = n => '$' + Math.round(n || 0).toLocaleString();
  const S3 = () => window.TOPS_S3 || null;
  const view = () => { try { return S3() && S3().on && S3().on() ? S3().view() : null; } catch (e) { return null; } };
  const asset = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const portrait = (look, name, tier) => { try { return V.portrait(look, name, tier, 0) || ''; } catch (e) { return ''; } };
  const oppPortrait = (name, avg, tier) => { try { const L = typeof oppLookFor === 'function' ? oppLookFor({ oppName: name, oppKey: name, oppAvg: avg }) : null; return L ? portrait(L, name, tier) : ''; } catch (e) { return ''; } };

  // ---------- TOPS_TOWN: one read and three actions over the Circuit (Career's shape) ----------
  // tonight: what the red button does. 'live' = you're in an event (walk on to the next round); 'book' = an event this week you can
  // afford (enter it, then walk on); 'circuit' = anything else (a rest week, broke, Q-School, nothing left on): the Circuit handles it.
  function week() {
    const v = view(); if (!v) return null;
    const lv = v.level.i, home = venueOf(lv), next = v.level.need ? v.level.need : null;
    const levels = v.ladder.map(x => x.n);
    let tonight;
    if (v.live) tonight = { state: 'live', v: home, t: v.live.n, s: 'Playing now · ' + (VNAME[home] || v.live.where), id: v.live.id, round: v.live.roundName, opp: v.live.opp };
    else { const e = v.calendar.find(x => x.canAfford && !x.invite); const any = v.calendar.find(x => !x.invite);
      if (e) tonight = { state: 'book', v: home, t: e.n, s: 'Tonight · ' + (VNAME[home] || e.where), id: e.id, cost: e.cost, where: e.where };
      else tonight = { state: 'circuit', v: home, t: 'The Circuit', s: v.rest ? 'Rest week · nothing on at your level' : any ? 'Short of the entry · ' + money(any.cost) : 'Nothing on tonight', why: v.rest ? 'rest' : any ? 'broke' : 'none' }; }
    const lock = (need, name) => `Opens at ${name} level`;
    return {
      week: v.week, level: lv, levelName: v.level.n, levelShort: ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'][lv] || v.level.n, bank: v.bank, pts: v.level.pts, need: next,
      nextName: levels[lv + 1] || null, home: 1 /* the shack until the home ladder (slice 3) */, tonight,
      venues: { pub: { open: true }, rsa: lv >= 1 ? { open: true } : { open: false, lock: lock(75, 'Club'), why: `Club night is members only. You need Club level: ${v.level.pts} of ${v.level.need} pts.` },
        arena: lv >= 2 ? { open: true } : { open: false, lock: lock(0, 'Opens'), why: 'The big nights. The road opens at the Regional Opens.' }, tab: { open: true }, chip: { open: true }, flat: { open: true }, dairy: { open: true } }
    };
  }
  function door(id) { const w = week(); if (!w) return null; return { id, venue: w.venues[id] || { open: true }, tonight: w.tonight.v === id ? w.tonight : null }; }
  // go: book (pay the entry) or walk on. Book returns the opponent so the walk-in can show him; walk on goes through playNext, the
  // same path as the Circuit tab's Walk on (ENG-RESET gives the match a fresh page).
  function go(id, action) {
    const w = week(); if (!w) return { ok: false, why: 'No career' };
    if (action === 'book') { const t = w.tonight; if (t.state === 'live') return { ok: true, opp: oppOf(t) }; if (t.state !== 'book') return { ok: false, why: 'Nothing to enter' };
      const r = S3().book(t.id); if (!r || !r.ok) return { ok: false, why: (r && r.why) || 'Could not enter' }; LOG('town_book', { id: t.id, v: id });
      const w2 = week(); return { ok: true, opp: oppOf(w2.tonight) }; }
    if (action === 'play') { try { sessionStorage.setItem(BACKK, JSON.stringify({ v: id, t: Date.now() })); } catch (e) {} LOG('town_play', { v: id }); close('match'); setTimeout(() => { try { S3().play(); } catch (e) { console.warn('town play', e); } }, 0); return { ok: true }; }
    return { ok: false, why: 'Not yet' };
  }
  function oppOf(t) { if (!t || !t.opp) return null; const o = t.opp, lv = (view() || { level: { i: 0 } }).level.i;
    return { n: o.name.replace(/\s*'.*'\s*/, ' ').trim().split(' ')[0] || o.name, f: o.name, a: Math.round(o.avg), img: oppPortrait(o.name, o.raw || o.avg, lv), fmt: '501 · best of ' + o.legs + ' legs', round: t.round || '' }; }
  // back: once, after a match: which door, and how it went (from the Circuit's own record)
  function back() { let b = null; try { b = JSON.parse(sessionStorage.getItem(BACKK) || 'null'); sessionStorage.removeItem(BACKK); } catch (e) {} if (!b) return null;
    const v = view(); let line = '';
    try { if (v && v.live && v.live.results.length) { const r = v.live.results[v.live.results.length - 1]; line = (r === 'W' || r === 1 || r === true) ? `You won. ${v.live.roundName} next.` : `Beaten. ${v.live.roundName} next.`; }
      else if (v && v.history.length) { const h = v.history[0]; line = `${h.n || 'The event'}: ${h.finName}${h.prize ? ' · ' + money(h.prize) : ''}`; } } catch (e) {}
    return { v: b.v, line }; }
  window.TOPS_TOWN = { week, door, go, back, _venueOf: venueOf };

  // ---------- open / close ----------
  let T = null, HOST = null, menusChosen = false;
  const coverOn = on => { try { document.documentElement.classList.toggle('s4-town', on); } catch (e) {} };
  function open(why) {
    if (T || !window.TOPS_TOWN_SCENE || typeof THREE === 'undefined') return false;
    const w = week(); if (!w) return false;
    // a match was played on this page: let the every-match reset give us a fresh page first (the town opens there)
    try { const rs = window.TOPS_RESET && TOPS_RESET.state(); if (rs && rs.played && !rs.busy && !rs.off && TOPS_RESET.go) { LOG('town_reset_first', {}); TOPS_RESET.go('town'); return false; } } catch (e) {}
    HOST = document.createElement('div'); HOST.id = 's4Town'; document.body.appendChild(HOST);
    const root = HOST.attachShadow({ mode: 'open' });
    let first = false; try { first = !localStorage.getItem(SEENK); } catch (e) {}
    const bk = back();
    const api = { qs: window.TOPS_TOWN_QS || '', week: w, first, back: bk, asset, money,
      me: () => portrait(save.look, save.name, w.level), name: save.name || 'You',
      book: () => go(w.tonight.v, 'book'), play: () => go(w.tonight.v, 'play'), menus: () => { menusChosen = true; close('menus'); },
      seen: () => { try { localStorage.setItem(SEENK, '1'); } catch (e) {} } };
    try { T = TOPS_TOWN_SCENE.mount(root, api); } catch (e) { console.warn('town mount', e); LOG('town_err', { m: String(e && e.message).slice(0, 80) }); try { HOST.remove(); } catch (x) {} HOST = null; T = null; return false; }
    coverOn(true); LOG('town_open', { why, lv: w.level, wk: w.week, back: bk ? bk.v : null }); return true;
  }
  function close(why) { if (!T) return; const t = T; T = null; try { t.close(); } catch (e) { console.warn('town close', e); } try { HOST.remove(); } catch (e) {} HOST = null; coverOn(false); LOG('town_close', { why }); }
  // the game's 3D frame is skipped while the town covers the screen (menuCovers counts an opaque cover; ours is the html class)
  if (typeof menuCovers === 'function') { const _mc = menuCovers; menuCovers = function (now) { if (T) return true; return _mc.apply(this, arguments); }; }
  // a match always starts without the town
  if (typeof beginMatch === 'function') { const _bm = beginMatch; beginMatch = function () { close('match'); return _bm.apply(this, arguments); }; }
  // the landing: the menus opening on the Circuit open the street over them, unless you came to the menus from the town
  const app = () => document.getElementById('rbApp');
  let wasOpen = false;
  setInterval(() => { try { const a = app(), vis = !!a && !a.hidden; if (vis && !wasOpen && !menusChosen && !T) open('landing'); if (!vis) menusChosen = false; wasOpen = vis; } catch (e) {} }, 250);
  // a Town tab at the front of the menu tabs
  try { const UI = window.TOPS_S3UI; if (UI && Array.isArray(UI.TABS) && !UI.TABS.some(t => t[0] === 'town')) UI.TABS.unshift(['town', 'Town']); } catch (e) {}
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('#rbTabs [data-t="town"]'); if (!b) return; ev.stopImmediatePropagation(); ev.preventDefault(); menusChosen = false; open('tab'); }, true);
  window.TOPS_TOWNVIEW = { open, close, isOpen: () => !!T, handle: () => T };
})();
