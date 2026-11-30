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
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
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
    // the dock and the marker have room for a short name: the venue is already on the line under it ('Kauri Arms league night' -> 'League night')
    const short = (n, where) => { let s = String(n || ''); for (const p of [where, VNAME[home]]) if (p && s.toLowerCase().startsWith(String(p).toLowerCase() + ' ')) s = s.slice(String(p).length + 1); return s ? s.charAt(0).toUpperCase() + s.slice(1) : n; };
    if (v.live) tonight = { state: 'live', v: home, t: short(v.live.n, v.live.where), full: v.live.n, s: 'Playing now · ' + (VNAME[home] || v.live.where), id: v.live.id, round: v.live.roundName, opp: v.live.opp };
    else { const e = v.calendar.find(x => x.canAfford && !x.invite); const any = v.calendar.find(x => !x.invite);
      if (e) tonight = { state: 'book', v: home, t: short(e.n, e.where), full: e.n, s: 'Tonight · ' + (VNAME[home] || e.where), id: e.id, cost: e.cost, where: e.where };
      else tonight = { state: 'circuit', v: home, t: 'The Circuit', s: v.rest ? 'Rest week · nothing on at your level' : any ? 'Short of the entry · ' + money(any.cost) : 'Nothing on tonight', why: v.rest ? 'rest' : any ? 'broke' : 'none' }; }
    const lock = (need, name) => `Opens at ${name} level`;
    return {
      week: v.week, level: lv, levelName: v.level.n, levelShort: ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'][lv] || v.level.n, bank: v.bank, pts: v.level.pts, need: next,
      nextName: levels[lv + 1] || null, tonight,
      venues: { pub: { open: true }, rsa: lv >= 1 ? { open: true } : { open: false, lock: lock(75, 'Club'), why: `Club night is members only. You need Club level: ${v.level.pts} of ${v.level.need} pts.` },
        arena: lv >= 2 ? { open: true } : { open: false, lock: lock(0, 'Opens'), why: 'The big nights. The road opens at the Regional Opens.' }, tab: window.TOPS_TAB_SHUT ? { open: false, lock: 'Opens soon', why: 'The TAB is shut for now. It opens in a later update.' } : { open: true }, chip: { open: true }, flat: { open: true }, dairy: { open: true } }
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
    if (action === 'play') { const op = oppOf(w.tonight); try { sessionStorage.setItem(BACKK, JSON.stringify({ v: id, t: Date.now(), opp: op ? op.n : '' })); } catch (e) {} LOG('town_play', { v: id }); close('match'); setTimeout(() => { try { S3().play(); } catch (e) { console.warn('town play', e); } }, 0); return { ok: true }; }
    return { ok: false, why: 'Not yet' };
  }
  function oppOf(t) { if (!t || !t.opp) return null; const o = t.opp, lv = (view() || { level: { i: 0 } }).level.i;
    return { n: o.name.replace(/\s*'.*'\s*/, ' ').trim().split(' ')[0] || o.name, f: o.name, a: Math.round(o.avg), img: oppPortrait(o.name, o.raw || o.avg, lv), fmt: '501 · best of ' + o.legs + ' legs', round: t.round || '' }; }
  // back: once, after a match: which door, and how it went (from the Circuit's own record)
  function back() { let b = null; try { b = JSON.parse(sessionStorage.getItem(BACKK) || 'null'); sessionStorage.removeItem(BACKK); } catch (e) {} if (!b) { try { sessionStorage.removeItem(BETNOTE); } catch (e) {} return null; }
    const v = view(), o = b.opp || ''; let line = '';
    try { if (v && v.live && v.live.results.length) { const r = v.live.results[v.live.results.length - 1]; /* the Circuit records {r, won} per round */
        line = (r && (r.won === true || r === true)) ? `You beat ${o || 'him'}. ${v.live.roundName} next.` : `${o || 'He'} got that one. ${v.live.roundName} next.`; }
      else if (v && v.history.length) { const h = v.history[0], pr = h.prize ? ' · ' + money(h.prize) : '';
        line = h.fin === 'W' ? `Champion! You won it${o ? `, beating ${o} in the final` : ''}${pr}.` : h.fin === 'F' ? `Runner-up${pr}. ${o || 'He'} took the final.` : `${o || 'He'} knocked you out in the ${h.finName}.${pr ? ' Prize' + pr + '.' : ''}`; } } catch (e) {}
    let bet = null; try { bet = JSON.parse(sessionStorage.getItem(BETNOTE) || 'null'); sessionStorage.removeItem(BETNOTE); } catch (e) {}
    return { v: b.v, line, bet: bet && bet.line }; }

  // ---------- slice 2: your darts, back yourself, tips, honours, sponsor (Producer 29 Nov: Engine builds these behind the flag; Career takes the rules over) ----------
  // Your darts: recorded once at the end of each Circuit match (endMatch, never on a throw) from the game's own dart log (S.log): every dart
  // you threw on a one-dart finish counts as a dart at that double; your 3-dart average; who you played and whether you won. Kept on this
  // device (tops_town_stats) while the town is a test.
  const STK = 'tops_town_stats', BETK = 'tops_town_bet', BETNOTE = 'tops_town_betnote', LVN = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function stats() { const s = rd(STK) || {}; s.d = s.d || {}; s.h2h = s.h2h || {}; s.m = s.m || []; return s; }
  const dblOf = sc => sc === 50 ? 'BULL' : (sc > 0 && sc <= 40 && sc % 2 === 0) ? 'D' + sc / 2 : null;
  const isHit = (lab, t) => { const L = String(lab || '').toUpperCase().replace(/\s+/g, ''); return t === 'BULL' ? /^(BULL|DBULL|DB|50|BULLSEYE)$/.test(L) : L === t; };
  function record() { try {
    if (typeof S === 'undefined' || !S || !S.s3 || S.online || !Array.isArray(S.log) || S._townRec || !S.p || !S.p[0] || !S.p[1]) return; S._townRec = 1;
    const me = S.p[0], s = stats(); let n = 0, pts = 0;
    for (const d of S.log) { if (!d || d.player !== me.name) continue; n++; pts += +d.score || 0; const t = dblOf(d.scoreBefore); if (!t) continue; const e = s.d[t] || (s.d[t] = [0, 0]); e[0]++; if (isHit(d.hit, t)) e[1]++; }
    const o = S.p[1].name; if (o) { const e = s.h2h[o] || (s.h2h[o] = [0, 0]); e[S.won ? 0 : 1]++; }
    s.m.push({ a: n ? Math.round(pts / n * 3 * 10) / 10 : 0, w: !!S.won, o, oa: Math.round(S.p[1].avg || 0), wk: (TOPS_S3._circ() || {}).week || 0 }); if (s.m.length > 30) s.m = s.m.slice(-30);
    wr(STK, s); LOG('town_rec', { n, dbl: Object.keys(s.d).length });
  } catch (e) { console.warn('town record', e); } }
  // your form: the last five Circuit matches' average (once you have three)
  function form() { const s = stats(), m = s.m.slice(-5); return { avg: m.length >= 3 ? Math.round(m.reduce((a, x) => a + x.a, 0) / m.length * 10) / 10 : null, n: s.m.length, won: s.m.filter(x => x.w).length,
    dbl: (() => { let a = 0, h = 0; for (const k in s.d) { a += s.d[k][0]; h += s.d[k][1]; } return { att: a, hit: h }; })(), h2h: s.h2h }; }

  // Back yourself (the TAB): one bet on your own next round, once you're entered and know who you're playing. The price comes from your form
  // against his average (logistic, 6 points of average = about 73 %), less a 10 % house cut; no form yet = an even chance. Stake up to $20 or
  // 10 % of the bank, whichever is less. It's settled by the match itself (endMatch: S.won), or from the Circuit's record if that match was
  // never finished here; if neither can tell, the stake comes back.
  function betQuote() { const w = week(); if (!w || w.tonight.state !== 'live' || !w.tonight.opp) return null; const t = w.tonight, f = form(), oa = Math.round(t.opp.avg);
    const p = f.avg == null ? .5 : Math.max(.15, Math.min(.85, 1 / (1 + Math.exp(-(f.avg - oa) / 6)))), mult = Math.max(1.05, Math.round(.9 / p * 20) / 20), max = Math.max(0, Math.min(20, Math.floor(w.bank * .1)));
    const k = TOPS_S3._circ(); return { key: t.id + '|' + w.week + '|' + (k.live ? k.live.round : 0), id: t.id, round: k.live ? k.live.round : 0, wk: w.week, opp: oppOf(t), oa, me: f.avg, p, mult, max, open: rd(BETK) }; }
  function placeBet(stake) { if (window.TOPS_TAB_SHUT) return { ok: false, why: 'The TAB is shut for now' }; settleLate(); const q = betQuote(); if (!q) return { ok: false, why: 'Enter tonight first' }; stake = Math.floor(+stake || 0);
    if (q.open) return { ok: false, why: q.open.key === q.key ? 'You’re already on' : 'Your last bet hasn’t settled' };
    if (!(stake >= 1 && stake <= q.max)) return { ok: false, why: q.max < 1 ? 'Bank too low to bet' : `Stake $1 to $${q.max}` };
    const c = career(); c.bank -= stake; persist(); const b = { key: q.key, id: q.id, round: q.round, wk: q.wk, stake, mult: q.mult, pays: Math.round(stake * q.mult), opp: q.opp ? q.opp.n : '' }; wr(BETK, b);
    LOG('town_bet', { st: stake, m: q.mult, id: q.id, r: q.round }); return { ok: true, bet: b }; }
  function settle(won, how) { const b = rd(BETK); if (!b) return null; const c = career(); const pay = won === true ? b.pays : won === null ? b.stake : 0; if (pay) { c.bank += pay; persist(); } wr(BETK, null);
    const line = won === true ? `Your $${b.stake} on yourself paid $${pay}.` : won === null ? `Your $${b.stake} bet was handed back.` : `Your $${b.stake} on yourself went to the TAB.`;
    try { sessionStorage.setItem(BETNOTE, JSON.stringify({ line })); } catch (e) {} LOG('town_settle', { won: won === true ? 1 : won === null ? -1 : 0, pay, how }); return { won, pay, line }; }
  // a bet whose match was decided without us (played from the Circuit tab with the flag off, a forfeit): read the Circuit's record
  function settleLate() { const b = rd(BETK); if (!b) return; const k = TOPS_S3 && TOPS_S3._circ && TOPS_S3._circ(); if (!k) return;
    if (k.live && k.live.id === b.id && k.week === b.wk) { const r = (k.live.results || [])[b.round]; if (r) settle(!!r.won, 'record'); return; }
    const h = (k.history || []).slice().reverse().find(x => x.id === b.id && x.week === b.wk); if (h) settle(h.fin === 'W' ? true : null, 'history'); else if (k.week > b.wk) settle(null, 'stale'); }

  // Tips (the Golden Fry): only from your recorded darts (30 or more at doubles) and your record against tonight's man; never anything made up
  function tips() { const f = form(), s = stats(), out = [], w = week();
    /* your two most-thrown doubles (15+ darts each), better one first: small samples don't make a tip */
    const ds = Object.entries(s.d).filter(([, v]) => v[0] >= 15).map(([k, v]) => ({ k, a: v[0], h: v[1], r: v[1] / v[0] })).sort((a, b) => b.a - a.a).slice(0, 2).sort((a, b) => b.r - a.r);
    if (f.dbl.att >= 30 && ds.length >= 2) { const b = ds[0], x = ds[1]; out.push({ t: `Your ${b.k}: ${b.h} of ${b.a} this season. ${x.k}: ${x.h} of ${x.a}.`, s: `Your darts at doubles in Circuit matches this season (${s.m.length} played)`, k: 'dbl' }); }
    else if (f.dbl.att >= 30) out.push({ t: `${f.dbl.hit} of ${f.dbl.att} darts at a double this season (${Math.round(f.dbl.hit / f.dbl.att * 100)} %).`, s: `Circuit matches this season (${s.m.length} played)`, k: 'dbl' });
    const o = w && w.tonight.opp && w.tonight.opp.name, h = o && s.h2h[o];
    if (h && h[0] + h[1] >= 1) out.push({ t: h[1] > h[0] ? `${o.split(' ')[0]} has beaten you ${h[1]} of ${h[0] + h[1]}.` : h[0] > h[1] ? `You’ve beaten ${o.split(' ')[0]} ${h[0]} of ${h[0] + h[1]}.` : `You and ${o.split(' ')[0]} are ${h[0]} all.`, s: 'Your Circuit record against him', k: 'h2h' });
    return { tips: out, need: Math.max(0, 30 - f.dbl.att) }; }

  // Honours (the RSA): your Circuit titles at Club level, from the Circuit's own record
  function honours() { const k = TOPS_S3._circ() || {}; const t = (k.titles || []).slice(); return { club: t.filter(x => x.level === 1), all: t }; }
  // Sponsor (the Golden Fry): the game's own Season 2 deals, the same rule as a promotion offers them (offerSponsors)
  function sponsorState() { try { const c = career(); if (typeof SPONSORS === 'undefined' || !c) return null; const cur = typeof sponsor === 'function' ? sponsor() : null;
    const offers = SPONSORS.filter(s => s.tier === c.tier && !(c.declined || []).includes(s.id) && (!cur || cur.tier < s.tier)), next = SPONSORS.filter(s => s.tier > c.tier && (!cur || cur.tier < s.tier)).sort((a, b) => a.tier - b.tier)[0];
    return { cur: cur && { brand: cur.brand, per: cur.perMatch }, offer: offers[0] && { brand: offers[0].brand, n: offers.length }, next: next && { brand: next.brand, lvl: LVN[next.tier] || 'the next level' } }; } catch (e) { return null; } }
  function sponsorTalk(back) { try { const c = career(); close('sponsor'); offerSponsors(() => { try { if (typeof showHub === 'function') showHub(); } catch (e) {} setTimeout(() => open('sponsor', back), 400); }); } catch (e) { console.warn('town sponsor', e); } }
  // ---------- the home ladder (slice 3): Career's tc/home.js (TOPS_HOME, pure functions over the career) does every rule and price ----------
  const HAPI = () => window.TOPS_HOME || null;
  function homeCard() { try { const H = HAPI(), c = career(); return H && c ? H.card(c) : null; } catch (e) { return null; } }
  function homeView() { try { const H = HAPI(), c = career(); if (!H || !c) return null; const v = H.view(c); v.card = H.card(c); v.trophies = titles().length; return v; } catch (e) { return null; } }
  function titles() { try { const k = TOPS_S3._circ(); return (k && k.titles) || []; } catch (e) { return []; } }
  const after = r => { if (r && r.ok) { try { persist(); } catch (e) {} try { if (window.TOPS_RB && app() && !app().hidden) TOPS_RB.render(); } catch (e) {} LOG('home_buy', { what: r.home || r.item, price: r.price }); } return r; };
  function moveIn(id) { const H = HAPI(), c = career(); if (!H || !c) return { ok: false, why: 'Not ready' }; return after(H.buyHome(c, id)); }
  function fit(cat) { const H = HAPI(), c = career(); if (!H || !c) return { ok: false, why: 'Not ready' }; return after(H.buyItem(c, cat)); }

  // Career's tc/towncareer.js owns TOPS_TOWN once it's in (the town's career hookup moved into Circuit code, with the new TAB): then this
  // file only adds the home ladder to it and leaves its records, bets and settling alone. Without it, this file's own slice 1/2 hookup runs.
  const CAREER = !!(window.TOPS_TOWN && window.TOPS_TOWN.by === 'career');
  const MINE = { homeView, moveIn, fit, titles, week, door, go, back, form, betQuote, placeBet, tips, honours, sponsorState, _venueOf: venueOf, _stats: stats, _settleLate: settleLate };
  if (CAREER) Object.assign(window.TOPS_TOWN, { homeView, moveIn, fit, titles }); else window.TOPS_TOWN = MINE;
  const TW = () => window.TOPS_TOWN;
  // the week the street draws: the Circuit's, plus your home and the car in its drive (Career's tc/home.js)
  const wk = () => { const x = TW().week(); if (x) { const h = homeCard(); x.home = h ? h.tier + 1 : 1; x.car = h ? String(h.carProp || '').replace(/^car_/, '') : null; } return x; };

  // ---------- open / close ----------
  let T = null, HOST = null;
  const coverOn = on => { try { document.documentElement.classList.toggle('s4-town', on); } catch (e) {} };
  function open(why, at) {
    if (T || !window.TOPS_TOWN_SCENE || typeof THREE === 'undefined') return false;
    try { if (!CAREER) settleLate(); } catch (e) {}
    const w = wk(); if (!w) return false;
    // a match was played on this page and the every-match reset is about to give us a fresh page: the town opens there instead
    // (opening now would build a renderer for a page that reloads in a moment, and spend the after-match door on it)
    try { const rs = window.TOPS_RESET && TOPS_RESET.state(); if (rs && rs.played && !rs.off) { if (!open.w) LOG('town_wait_reset', {}); open.w = 1; return false; } } catch (e) {}
    HOST = document.createElement('div'); HOST.id = 's4Town'; document.body.appendChild(HOST);
    const root = HOST.attachShadow({ mode: 'open' });
    let first = false; try { first = !localStorage.getItem(SEENK); } catch (e) {}
    const bk = TW().back() || (at ? { v: at, line: '' } : null);
    const api = { qs: location.search, week: w, first, back: bk, asset, money,
      me: () => portrait(save.look, save.name, w.level), get name() { return save.name || 'You'; },   /* read when drawn (Hayden 17:50: the card said YOU) */
      home: TOWN_ON ? null : () => { close('home'); try { TOPS_RB.open('home'); } catch (e) {} },   /* the street is hidden: 'Back home' goes to the house hub */
      T: window.TOPS_TOWN, sponsor: () => sponsorTalk('chip'), week2: wk, book: () => TW().go(w.tonight.v, 'book'), play: () => TW().go(w.tonight.v, 'play'), tab: () => window.TOPS_TAB || null, menus: () => { close('menus'); try { if (window.TOPS_RB && !(app() && !app().hidden)) TOPS_RB.open('circuit'); } catch (e) {} },
      practice: () => { close('menus'); try { if (window.TOPS_RB) TOPS_RB.open('practice'); } catch (e) {} },
      reopen: at => { close('home'); setTimeout(() => open('home', at), 0); },
      seen: () => { try { localStorage.setItem(SEENK, '1'); } catch (e) {} }, log: LOG,
      ready: () => LOG('town_ready', { ms: Math.round(performance.now() - t0) }) };
    const t0 = performance.now(); setTimeout(() => { try { if (HOST) HOST.classList.add('ready'); } catch (e) {} }, 4000);
    try { T = TOPS_TOWN_SCENE.mount(root, api); } catch (e) { console.warn('town mount', e); LOG('town_err', { m: String(e && e.message).slice(0, 80) }); try { HOST.remove(); } catch (x) {} HOST = null; T = null; return false; }
    coverOn(true); LOG('town_open', { why, lv: w.level, wk: w.week, back: bk ? bk.v : null }); return true;
  }
  function close(why) { if (!T) return; const t = T; T = null; try { t.close(); } catch (e) { console.warn('town close', e); } try { HOST.remove(); } catch (e) {} HOST = null; coverOn(false); LOG('town_close', { why }); }
  // the game's 3D frame is skipped while the town covers the screen (menuCovers counts an opaque cover; ours is the html class)
  if (typeof menuCovers === 'function') { const _mc = menuCovers; menuCovers = function (now) { if (T) return true; return _mc.apply(this, arguments); }; }
  // the end of a Circuit match: record your darts, settle a bet on it (after the game's own endMatch, so S.won is set)
  if (typeof endMatch === 'function' && !CAREER) { const _em = endMatch; endMatch = function () { const r = _em.apply(this, arguments); try { record(); const b = rd(BETK); if (b && S && S.s3 && S.s3.id === b.id && !S.online) settle(!!S.won, 'match'); } catch (e) { console.warn('town end', e); } return r; }; }
  // a match always starts without the town
  if (typeof beginMatch === 'function') { const _bm = beginMatch; beginMatch = function () { heldEnd('match'); close('match'); return _bm.apply(this, arguments); }; }
  /* Q&D first-time-player test (Producer 30 Nov): Walk on reloads the page (the every-match reset) and the fresh page makes the held start once
     the figures are in (up to 6 s). The street used to open over the menus in that gap, so it looked like Walk on had only reloaded the town and
     it was pressed again. Now, while a held start is on its way, the street stays shut and the loading screen stays up ('Walking on…') until
     the match begins. The cap (20 s) is past the reset's own worst case (9 s to the hub + 6 s for the figures), so the held start has run or
     failed by then and nothing can start twice; then the menus as before. */
  let held = false, heldT = 0;
  function heldEnd(why) { if (!held) return; held = false; clearTimeout(heldT); try { const l = document.getElementById('loading'); if (l) l.classList.add('gone'); } catch (e) {} LOG('town_held_end', { why }); }
  try { const f = window.TOPS_RESETTING; if (f && f.launch && Date.now() - f.t < 120000) { held = true; heldT = setTimeout(() => heldEnd('cap'), 20000);
      const keep = () => { if (!held) return; try { const l = document.getElementById('loading'); if (l && l.classList.contains('gone')) { l.classList.remove('gone', 'ld-done'); if (window.TOPS_LOAD) TOPS_LOAD.set(.9, 'Walking on…'); } } catch (e) {} };
      const iv = setInterval(() => { if (!held) { clearInterval(iv); return; } keep(); }, 100); } } catch (e) {}
  // the landing: the first time the menus show on a page (a fresh load, or the fresh page after every match), the street opens over them.
  // After that the menus are yours (Store and back, Locker and back don't bring the street back); the Town tab does. A match played
  // without the page reset (reset off) lands you back on the street too: the door you left is waiting in sessionStorage.
  const app = () => document.getElementById('rbApp');
  const backDue = () => { try { return !!sessionStorage.getItem(BACKK); } catch (e) { return false; } };
  /* Producer 30 Nov 10:06 (Hayden's playtest): the house hub is the S4 landing; the street is hidden behind its own flag (?town=1, kept in
     tops_town). Off: no landing, no Town button, nothing opens it unasked. The code, the art and every Career path stay (the TAB, home
     purchases and money all have their own screens off the street). */
  const TOWN_ON = (() => { try { const q = new URLSearchParams(location.search).get('town'); if (q === '1' || q === '0') localStorage.setItem('tops_town', q); return localStorage.getItem('tops_town') === '1'; } catch (e) { return false; } })();
  let wasOpen = false, landed = false;
  if (TOWN_ON) setInterval(() => { try { const a = app(), vis = !!a && !a.hidden;
    if (held) return;   /* a held start is on its way: the match, not the street */
    if (vis && !wasOpen && !T && (!landed || backDue())) { if (open('landing')) landed = true; else if (open.w) return; }
    wasOpen = vis; } catch (e) {} }, 250);
  // the way back to the street from the menus: a Town button at the front of the menus' header (a sixth tab doesn't fit a phone)
  const css = document.createElement('style');
  css.textContent = '#rbApp .rb-hd #s4TownBtn{flex:none;display:inline-flex;flex-direction:row;align-items:center;gap:5px;height:32px;margin:0 10px 0 0;padding:0 11px 0 9px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);color:inherit;font:800 13px/1 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}#rbApp #s4TownBtn svg{flex:none;width:16px;height:16px;margin:0}#rbApp #s4TownBtn:active{background:rgba(255,255,255,.14)}';
  document.head.appendChild(css);
  const HOUSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>';
  function townBtn() { const a = app(), hd = a && a.querySelector('.rb-hd'); if (!hd || hd.querySelector('#s4TownBtn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 's4TownBtn'; b.setAttribute('aria-label', 'Back to Tūī Downs'); b.innerHTML = HOUSE + 'Town';
    b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); open('button'); }); hd.insertBefore(b, hd.firstChild); }
  if (TOWN_ON) setInterval(() => { try { townBtn(); } catch (e) {} }, 500);
  window.TOPS_TOWNVIEW = { on: TOWN_ON, open, close, isOpen: () => !!T, handle: () => T };
})();
