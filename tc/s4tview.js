/* S4 trophy data model (Career, 5 Dec). One trophy per event plus the 7 level titles, derived from the Circuit's own event list so events and
   trophies cannot drift. Pure and read-only: nothing here writes the save. The save keeps what it has always kept (t.troph groups by level
   title, each win keyed 'ev:<eventId>:<date|wN>' or 'up:<n>', plus t.trophX for Palace wins held by the bug fix); this reads those keys, so an old
   save needs no migration step and nothing can be lost by one. The count of each event is the number of DISTINCT keys for it.
     TOPS_S4TVIEW.defs()        -> [{ id, ev, cls, lvl, n, art, family, dormant }] events first (circuit order), then the 7 level titles
     TOPS_S4TVIEW.view(st)      -> [{ def, count, wins, last, owned, badge }]  (dormant events only when owned)
     TOPS_S4TVIEW.unmapped(st)  -> wins with an ev: key no def knows (kept, never dropped) so a test can prove nothing is lost
   Classes: world (Worlds, the plinth), major, prem (Premier), std (Standard), level (the 7 career-step shields). Hayden / Overseer 5 Dec: the
   Majors are wc_pairs, grand_slam, tt_bne (and the Premier League play-offs); pt_euro is Premier. */
(function (root) {
  'use strict';
  const WORLD = ['worlds'], MAJOR = ['tt_bne', 'wc_pairs', 'grand_slam', 'pl_playoffs', 'matchplay', 'champ_inv'], STD = ['pub_night', 'club_night', 'interclub', 'pub_killer', 'pub_cricket'];
  const FAMILY = id => /^dpnz_/.test(id) ? 'dpnz' : /^pc_|^qschool$/.test(id) ? 'card' : /^pl_|^pt_|^wc_|^grand|^worlds$/.test(id) ? 'palace' : null;
  const ART_OF = { matchplay: 'grand_slam', champ_inv: 'pl_playoffs' };   // S5: until these two have a cup of their own (s4/home/trophies/tr_ev_<id>.webp), they borrow one that exists
  const FAM_LVL = ['pub', 'club', 'opens', 'dpnz', 'tt', 'card', 'palace'];
  const clsOf = id => WORLD.includes(id) ? 'world' : MAJOR.includes(id) ? 'major' : STD.includes(id) ? 'std' : 'prem';
  const BADGE_CAP = 99, badge = n => n >= 2 ? 'x' + Math.min(n, BADGE_CAP) : '';
  const CIRC = () => root.TOPS_CIRCUIT || (typeof require === 'function' ? (() => { try { return require('./circuit.js'); } catch (e) { return null; } })() : null);
  const TROPHIES = () => (root.TC_API && TC_API.D && TC_API.D.TROPHIES) || (root.TC_DATA && TC_DATA.TROPHIES) || null;
  let cache = null;
  function defs(opt) {
    opt = opt || {}; const C = opt.circuit || CIRC(), TR = opt.troph || TROPHIES(); if (!C || !TR) return [];
    if (!opt.circuit && !opt.troph && cache) return cache;
    const out = [], add = (e, lvl, dormant) => out.push({ id: 'ev_' + e.id, ev: e.id, cls: clsOf(e.id), lvl, n: e.n, art: 'tr_ev_' + (ART_OF[e.id] || e.id), family: FAMILY(e.id) || FAM_LVL[lvl], dormant: !!dormant });
    C.LEVELS.forEach((L, i) => L.events.forEach(e => add(e, i, false)));
    // dormant events (Killer, Cricket) get defs now, hidden until owned, so lifting `off` later needs no migration
    ['pub_killer', 'pub_cricket'].forEach(id => { const e = C.eventOf && C.eventOf(id); if (e && !out.some(d => d.ev === id)) add(e, e.level || 0, true); });
    TR.forEach((T, i) => out.push({ id: T.id, ev: null, cls: 'level', lvl: i, n: T.n, art: T.img, family: FAM_LVL[i], dormant: false, legacy: true }));
    if (!opt.circuit && !opt.troph) cache = out; return out;
  }
  const evOf = k => { if (typeof k !== 'string' || k.slice(0, 3) !== 'ev:') return null; const j = k.indexOf(':', 3); return j < 0 ? k.slice(3) : k.slice(3, j); };
  // every distinct win in the save: [{ w, group }] where group is the level-title id it was filed under ('' for t.trophX), deduped by key
  function allWins(st) {
    const seen = new Set(), out = [];
    ((st && st.troph) || []).forEach(g => { if (!g || !Array.isArray(g.wins)) return; g.wins.forEach(w => { if (!w) return; const key = w.k; if (key && seen.has(key + '|' + g.id)) return; if (key) seen.add(key + '|' + g.id); out.push({ w, group: g.id }); }); });
    ((st && st.trophX) || []).forEach(w => { if (!w) return; if (w.k && seen.has(w.k + '|')) return; if (w.k) seen.add(w.k + '|'); out.push({ w, group: '' }); });
    return out;
  }
  function view(st, opt) {
    const D = defs(opt), by = {}, wins = allWins(st), seenEv = {};
    D.forEach(d => { by[d.id] = { def: d, count: 0, wins: [], last: 0, owned: false, badge: '' }; });
    const lvl = {}; D.filter(d => d.cls === 'level').forEach(d => { lvl[d.id] = by[d.id]; });
    wins.forEach(({ w, group }) => {
      const ev = evOf(w.k), at = +w.at || 0;
      if (ev) { const d = D.find(x => x.ev === ev); if (d && !(seenEv[w.k])) { seenEv[w.k] = 1; const r = by[d.id]; r.wins.push(w); r.count++; if (at > r.last) r.last = at; } }
      // level title: any win filed under it, except a Palace win that is not the World Championship (that one belongs to its own event)
      const L = lvl[group]; if (L && !(L.def.lvl === 6 && ev && ev !== 'worlds')) { L.wins.push(w); L.count++; if (at > L.last) L.last = at; }
    });
    return D.map(d => { const r = by[d.id]; r.owned = r.count > 0; r.badge = badge(r.count); return r; }).filter(r => !r.def.dormant || r.owned);
  }
  // wins carrying an ev: key no def knows: kept in the save, listed here so a test (and any later screen) can see them
  function unmapped(st, opt) { const known = new Set(defs(opt).map(d => d.ev).filter(Boolean)), seen = new Set(), out = [];
    allWins(st).forEach(({ w }) => { const ev = evOf(w.k); if (ev !== null && !known.has(ev) && !seen.has(w.k)) { seen.add(w.k); out.push(w); } }); return out; }
  /* SHELF RULES (Hayden 6 Dec: "shelf upgrade adds slots", no stage gates). The wall shelf holds the newest N trophies, newest first; the rest go in the
     cabinet in the same order; World Champion always stands on the plinth (never counts against the shelf). N starts at 3 and each shelf upgrade you own
     (a paid item in the trophy-style category x_tro_style) reaches the next stage of the ladder 3,5,7,9,11,13,15 (capacity = highest stage owned), so stage 6 = 15. Pure: Engine passes counts and a ranked list. */
  const SHELF_LADDER = [3, 5, 7, 9, 11, 13, 15];   // doc 132 (Hayden 7 Dec): even steps; index = highest shelf stage you own, 0..6
  const shelfSlots = ups => SHELF_LADDER[Math.max(0, Math.min(SHELF_LADDER.length - 1, Math.floor(+ups) || 0))];
  // ranked = trophy groups newest first (Engine's troRanked()); returns { plinth, wall, cabinet } with every trophy exactly once
  function shelfSplit(ranked, ups) {
    const list = Array.isArray(ranked) ? ranked : [], isW = g => g && (g.id === 'worlds' || g.id === 'ev_worlds' || g.worlds === true), n = shelfSlots(ups);
    const plinth = list.filter(isW).slice(0, 1), rest = list.filter(g => g && !plinth.includes(g));
    return { plinth, wall: rest.slice(0, n), cabinet: rest.slice(n) };
  }
  const API = { defs, view, unmapped, evOf, badge, clsOf, BADGE_CAP, SHELF_LADDER, shelfSlots, shelfSplit };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_S4TVIEW = API;
})(typeof window !== 'undefined' ? window : globalThis);
