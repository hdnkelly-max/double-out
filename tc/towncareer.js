/* TOPS Season 4 · THE TOWN's career hookup (Career; Engine 29 Nov: "move the town's career hookup into Career's Circuit code").
   Behind ?s4=1. Engine's street (tc/town.js) draws and walks; everything it reads or does to the career comes from here:
   window.TOPS_TOWN = { week, door, go, back, form, betQuote, placeBet, bet, tips, honours, sponsorState, records }.
   week/door/go/back are Engine's own logic (tc/town.js slice 1, moved here unchanged in behaviour); the rest is Career's:
   - your darts at doubles: recorded once at the end of each Circuit match from the game's own dart log (S.log), into the CAREER SAVE
     (career().circuit.dbl = { D16: [darts, hits], ... }), so they follow the account (it was the device's localStorage); an existing
     device record is moved in once
   - head-to-head and form: from the match log (tc/living.js, career().circuit.mlog), the same numbers as the Back Page and Rivals
   - the TAB: tc/tab.js (TOPS_TAB): bigger stakes, five markets, doubles/trebles, prices from your form v the field, settled by the Circuit
   - tips (the Golden Fry): only from your recorded darts and your record against tonight's man; never anything made up
   Engine: tc/town.js should take window.TOPS_TOWN from here (if it's already set, don't redefine it). */
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG) return;
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  const BACKK = 'tops_town_back', BETNOTE = 'tops_town_betnote', OLDK = 'tops_town_stats', OLDBET = 'tops_town_bet';
  const VNAME = { pub: 'Kauri Arms', rsa: 'Tūī Downs RSA', arena: 'The Arena' }, LVN = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  const venueOf = lv => lv <= 0 ? 'pub' : lv === 1 ? 'rsa' : 'arena';
  const money = n => '$' + Math.round(n || 0).toLocaleString();
  const S3 = () => window.TOPS_S3 || null, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const view = () => { try { return S3() && S3().on && S3().on() ? S3().view() : null; } catch (e) { return null; } };
  const portrait = (look, name, tier) => { try { return V.portrait(look, name, tier, 0) || ''; } catch (e) { return ''; } };
  const oppPortrait = (name, avg, tier) => { try { const L = typeof oppLookFor === 'function' ? oppLookFor({ oppName: name, oppKey: name, oppAvg: avg }) : null; return L ? portrait(L, name, tier) : ''; } catch (e) { return ''; } };

  /* ---------- week / door / go / back (Engine's slice 1 logic, unchanged) ---------- */
  function week() {
    const v = view(); if (!v) return null;
    const lv = v.level.i, home = venueOf(lv), next = v.level.need ? v.level.need : null, levels = v.ladder.map(x => x.n);
    const short = (n, where) => { let s = String(n || ''); for (const p of [where, VNAME[home]]) if (p && s.toLowerCase().startsWith(String(p).toLowerCase() + ' ')) s = s.slice(String(p).length + 1); return s ? s.charAt(0).toUpperCase() + s.slice(1) : n; };
    let tonight;
    if (v.live) tonight = { state: 'live', v: home, t: short(v.live.n, v.live.where), full: v.live.n, s: 'Playing now · ' + (VNAME[home] || v.live.where), id: v.live.id, round: v.live.roundName, opp: v.live.opp };
    else { const e = v.calendar.find(x => x.canAfford && !x.invite), any = v.calendar.find(x => !x.invite);
      if (e) tonight = { state: 'book', v: home, t: short(e.n, e.where), full: e.n, s: 'Tonight · ' + (VNAME[home] || e.where), id: e.id, cost: e.cost, where: e.where };
      else tonight = { state: 'circuit', v: home, t: 'The Circuit', s: v.rest ? 'Rest week · nothing on at your level' : any ? 'Short of the entry · ' + money(any.cost) : 'Nothing on tonight', why: v.rest ? 'rest' : any ? 'broke' : 'none' }; }
    const lock = (need, name) => `Opens at ${name} level`;
    let homeTier = 1; try { const H = window.TOPS_HOME && TOPS_HOME.view(career()); if (H) homeTier = H.tier; } catch (e) {}
    return { week: v.week, level: lv, levelName: v.level.n, levelShort: LVN[lv] || v.level.n, bank: v.bank, pts: v.level.pts, need: next, nextName: levels[lv + 1] || null, home: homeTier, tonight,
      venues: { pub: { open: true }, rsa: lv >= 1 ? { open: true } : { open: false, lock: lock(75, 'Club'), why: `Club night is members only. You need Club level: ${v.level.pts} of ${v.level.need} pts.` },
        arena: lv >= 2 ? { open: true } : { open: false, lock: lock(0, 'Opens'), why: 'The big nights. The road opens at the Regional Opens.' }, tab: window.TOPS_TAB_SHUT ? { open: false, lock: 'Opens soon', why: 'The TAB is shut for now. It opens in a later update.' } : { open: true }, chip: { open: true }, flat: { open: true }, dairy: { open: true } } }; }
  function door(id) { const w = week(); if (!w) return null; return { id, venue: w.venues[id] || { open: true }, tonight: w.tonight.v === id ? w.tonight : null }; }
  function oppOf(t) { if (!t || !t.opp) return null; const o = t.opp, lv = (view() || { level: { i: 0 } }).level.i;
    return { n: o.name.replace(/\s*'.*'\s*/, ' ').trim().split(' ')[0] || o.name, f: o.name, a: Math.round(o.avg), img: oppPortrait(o.name, o.raw || o.avg, lv), fmt: '501 · best of ' + o.legs + ' legs', round: t.round || '' }; }
  function go(id, action) {
    const w = week(); if (!w) return { ok: false, why: 'No career' };
    if (action === 'book') { const t = w.tonight; if (t.state === 'live') return { ok: true, opp: oppOf(t) }; if (t.state !== 'book') return { ok: false, why: 'Nothing to enter' };
      const r = S3().book(t.id); if (!r || !r.ok) return { ok: false, why: (r && r.why) || 'Could not enter' }; LOG('town_book', { id: t.id, v: id }); const w2 = week(); return { ok: true, opp: oppOf(w2.tonight) }; }
    if (action === 'play') { const op = oppOf(w.tonight); try { sessionStorage.setItem(BACKK, JSON.stringify({ v: id, t: Date.now(), opp: op ? op.n : '' })); } catch (e) {} LOG('town_play', { v: id });
      try { window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.close('match'); } catch (e) {} setTimeout(() => { try { S3().play(); } catch (e) { console.warn('town play', e); } }, 0); return { ok: true }; }
    return { ok: false, why: 'Not yet' }; }
  // back: once, after a match: which door, how it went (the Circuit's own record) and what any bet did
  function back() { let b = null; try { b = JSON.parse(sessionStorage.getItem(BACKK) || 'null'); sessionStorage.removeItem(BACKK); } catch (e) {} if (!b) return null;
    const v = view(), o = b.opp || ''; let line = '';
    try { if (v && v.live && v.live.results.length) { const r = v.live.results[v.live.results.length - 1]; line = (r && (r.won === true || r === true)) ? `You beat ${o || 'him'}. ${v.live.roundName} next.` : `${o || 'He'} got that one. ${v.live.roundName} next.`; }
      else if (v && v.history.length) { const h = v.history[0], pr = h.prize ? ' · ' + money(h.prize) : '';
        line = h.fin === 'W' ? `Champion! You won it${o ? `, beating ${o} in the final` : ''}${pr}.` : h.fin === 'F' ? `Runner-up${pr}. ${o || 'He'} took the final.` : `${o || 'He'} knocked you out in the ${h.finName}.${pr ? ' Prize' + pr + '.' : ''}`; } } catch (e) {}
    let bet = null; try { const t = window.TOPS_TAB && TOPS_TAB.last && TOPS_TAB.last(); if (t) bet = t.void ? `Your $${t.stake} slip was handed back.` : t.won ? `${t.line}: your $${t.stake} paid ${money(t.pays)}.` : `${t.line}: your $${t.stake} went to the TAB.`; } catch (e) {}
    return { v: b.v, line, bet }; }

  /* ---------- your darts at doubles: in the career save ---------- */
  const dblOf = sc => sc === 50 ? 'BULL' : (sc > 0 && sc <= 40 && sc % 2 === 0) ? 'D' + sc / 2 : null;
  const isHit = (lab, t) => { const L = String(lab || '').toUpperCase().replace(/\s+/g, ''); return t === 'BULL' ? /^(BULL|DBULL|DB|50|BULLSEYE)$/.test(L) : L === t; };
  function adopt() { const k = K(); if (!k || k.dblFrom) return; try { const o = JSON.parse(localStorage.getItem(OLDK) || 'null'); if (o && o.d) { k.dbl = k.dbl || {}; for (const t in o.d) { const e = k.dbl[t] || (k.dbl[t] = [0, 0]); e[0] += o.d[t][0] | 0; e[1] += o.d[t][1] | 0; } } } catch (e) {}
    k.dblFrom = 1; try { localStorage.removeItem(OLDK); localStorage.removeItem(OLDBET); } catch (e) {} }
  function record() { try {
    if (typeof S === 'undefined' || !S || !S.s3 || S.online || !Array.isArray(S.log) || S._dblRec || !S.p || !S.p[0]) return; S._dblRec = 1;
    const z = S.s4 || {}; if (z.cr || z.k) return;   // cricket and killer darts aren't darts at a double to finish
    const k = K(); if (!k) return; adopt(); k.dbl = k.dbl || {}; const me = S.p[0]; let n = 0;
    for (const d of S.log) { if (!d || d.player !== me.name) continue; const t = dblOf(d.scoreBefore); if (!t) continue; const e = k.dbl[t] || (k.dbl[t] = [0, 0]); e[0]++; n++; if (isHit(d.hit, t)) e[1]++; }
    LOG('town_rec', { n }); } catch (e) { console.warn('town record', e); } }
  if (typeof endMatch === 'function') { const _em = endMatch; endMatch = function () { const r = _em.apply(this, arguments); record(); try { persist(); } catch (e) {} return r; }; }
  // form and head-to-head from the match log (singles 501 / sets / cricket count as meetings; your average from 501 only)
  function form() { const k = K() || {}, L = (k.mlog || []).filter(l => !/ & /.test(l.opp || '') && l.fmt !== 'killer'), x = L.filter(l => l.ma != null && l.fmt !== 'cricket').map(l => l.ma);
    const f = window.TOPS_TAB_RULES ? TOPS_TAB_RULES.formOf(x) : (x.length >= 3 ? x.slice(-5).reduce((a, b) => a + b, 0) / Math.min(5, x.length) : null);
    const h2h = {}; L.forEach(l => { const e = h2h[l.opp] || (h2h[l.opp] = [0, 0]); e[l.won ? 0 : 1]++; });
    let a = 0, h = 0; for (const t in (k.dbl || {})) { a += k.dbl[t][0]; h += k.dbl[t][1]; }
    return { avg: f == null ? null : Math.round(f * 10) / 10, n: L.length, won: L.filter(l => l.won).length, dbl: { att: a, hit: h }, h2h }; }
  function tips() { const f = form(), k = K() || {}, out = [], w = week();
    const ds = Object.entries(k.dbl || {}).filter(([, v]) => v[0] >= 15).map(([t, v]) => ({ k: t, a: v[0], h: v[1], r: v[1] / v[0] })).sort((a, b) => b.a - a.a).slice(0, 2).sort((a, b) => b.r - a.r);
    if (f.dbl.att >= 30 && ds.length >= 2) { const b = ds[0], x = ds[1]; out.push({ t: `Your ${b.k}: ${b.h} of ${b.a} this season. ${x.k}: ${x.h} of ${x.a}.`, s: `Your darts at doubles in Circuit matches this season (${f.n} played)`, k: 'dbl' }); }
    else if (f.dbl.att >= 30) out.push({ t: `${f.dbl.hit} of ${f.dbl.att} darts at a double this season (${Math.round(f.dbl.hit / f.dbl.att * 100)} %).`, s: `Circuit matches this season (${f.n} played)`, k: 'dbl' });
    const o = w && w.tonight.opp && w.tonight.opp.name, h = o && f.h2h[o];
    if (h && h[0] + h[1] >= 1) out.push({ t: h[1] > h[0] ? `${o.split(' ')[0]} has beaten you ${h[1]} of ${h[0] + h[1]}.` : h[0] > h[1] ? `You’ve beaten ${o.split(' ')[0]} ${h[0]} of ${h[0] + h[1]}.` : `You and ${o.split(' ')[0]} are ${h[0]} all.`, s: 'Your Circuit record against him', k: 'h2h' });
    try { const r = window.TOPS_LIVING && o && TOPS_LIVING.rivalFor(o); if (r) out.push({ t: `${o.split(' ')[0]} ${r.kind === 'emerging' ? 'is becoming a rival' : 'is your ' + (r.kind === 'nemesis' ? 'nemesis' : r.kind === 'banker' ? 'banker' : 'shadow')}.`, s: 'Made from your results: ' + (TOPS_LIVING.RULE_TEXT[r.kind] || ''), k: 'rival' }); } catch (e) {}
    return { tips: out, need: Math.max(0, 30 - f.dbl.att) }; }
  function honours() { const k = K() || {}; const t = (k.titles || []).slice(); return { club: t.filter(x => x.level === 1), all: t }; }
  function sponsorState() { try { const c = career(); if (typeof SPONSORS === 'undefined' || !c) return null; const cur = typeof sponsor === 'function' ? sponsor() : null;
    const offers = SPONSORS.filter(s => s.tier === c.tier && !(c.declined || []).includes(s.id) && (!cur || cur.tier < s.tier)), next = SPONSORS.filter(s => s.tier > c.tier && (!cur || cur.tier < s.tier)).sort((a, b) => a.tier - b.tier)[0];
    return { cur: cur && { brand: cur.brand, per: cur.perMatch }, offer: offers[0] && { brand: offers[0].brand, n: offers.length }, next: next && { brand: next.brand, lvl: LVN[next.tier] || 'the next level' } }; } catch (e) { return null; } }

  /* ---------- the TAB (tc/tab.js) ---------- */
  // betQuote(): the TAB card's data: markets [{id, label, p, mult}], stake {min, max, chips, reserve}, the next home; null = not entered yet
  const betQuote = () => { try { return window.TOPS_TAB && TOPS_TAB.quote ? TOPS_TAB.quote() : null; } catch (e) { return null; } };
  // bet(picks, stake) -> the slip's price (dry run, for the card); placeBet(picks, stake) -> places it. picks: ['match'] or e.g. ['match', '180']
  const bet = (picks, stake) => window.TOPS_TAB ? TOPS_TAB.slip(picks, stake) : { ok: false, why: 'Not yet' };
  const placeBet = (picks, stake) => { if (window.TOPS_TAB_SHUT) return { ok: false, why: 'The TAB is shut for now' }; if (!window.TOPS_TAB) return { ok: false, why: 'Not yet' }; if (typeof picks === 'number') { stake = picks; picks = ['match']; } return TOPS_TAB.place(picks, stake); };

  window.TOPS_TOWN = { week, door, go, back, form, betQuote, bet, placeBet, tips, honours, sponsorState, records: () => ({ dbl: Object.assign({}, (K() || {}).dbl || {}) }), _venueOf: venueOf, _record: record, by: 'career' };
})();
