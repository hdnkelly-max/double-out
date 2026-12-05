/* S4 trophy cabinet fix (Career, Hayden's 4.98 bug: Pub won, two events won, the cabinet showed 0/7).
   The cabinet (tc/core.js, shown by tc/s4set3.js) reads tc.troph, and core only fills it from the old Season 2 league (career.seasons) and
   career.titles. The Season 4 Circuit keeps its results in career.circuit (history rows with fin 'W', titles, level), so nothing ever
   reached the cabinet. This module counts the Circuit into it, behind the S4 flag, with no change to core.js:
     - every Circuit event you WIN is a win on the trophy of its level (Pub night -> Kauri Arms Pub League, Club -> RSA Club Singles, ...);
     - moving up a level lights the trophy of the level you left (Pub is lit once you're promoted), unless an event win at that level
       already lit it (one achievement is never two plates);
     - the same count runs on load, on every hub visit and when the cabinet opens, so the wins you already have are backfilled once;
       each win carries a key (k), so running it again adds nothing. New wins show core's 'Title won' toast.
   TOPS_S4TROPH.plan(circuit, have) is the pure part (tests/s4-troph.js). */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FLAG = root.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!root.TOPS_S4BOOT; } catch (e) { return !!root.TOPS_S4BOOT; } })();
  if (!FLAG && !root.TOPS_S4TROPH_TEST) return;
  const clamp = n => Math.max(0, Math.min(6, n | 0));
  /* Palace (level 6) wins: only the World Championship lights World Champion. Every other Palace event (Premier League nights, Euro Tour,
     Pro Tour floor, Grand Slam ...) is kept in t.trophX (a plain list of the same win records, keyed) until each event has its own trophy.
     Nothing is deleted: a win filed on World Champion by the old rule moves to trophX with its key and date. */
  const WORLD_EV = 'worlds', isPalaceOther = k => /^ev:/.test(k || '') && k.split(':')[1] !== WORLD_EV;
  const stamp = x => (x && x.date) || (x && x.week != null ? 'w' + x.week : 'n');

  /* what the cabinet should hold for this Circuit: [{ k, tier, at, n }], oldest first. have = a Set of keys already in the cabinet (unused by
     the count itself: the caller skips keys it has). */
  function plan(k) {
    if (!k || typeof k !== 'object') return [];
    const out = [], seen = new Set(), won = new Set();
    const add = (key, tier, at, n) => { if (seen.has(key)) return; seen.add(key); out.push({ k: key, tier, at, n }); };
    const rows = [];
    (Array.isArray(k.history) ? k.history : []).forEach(h => { if (h && h.fin === 'W') rows.push({ id: h.id, level: h.level, date: h.date, week: h.week, n: h.n }); });
    (Array.isArray(k.titles) ? k.titles : []).forEach(t => { if (t && t.finish === 'W') rows.push({ id: t.ev, level: t.level, date: t.date, week: null, n: t.n }); });
    rows.forEach(r => { if (r.id == null || r.level == null) return; const tier = clamp(r.level); if (tier === 6 && r.id !== WORLD_EV) { add('ev:' + r.id + ':' + stamp(r), 6, Date.parse(r.date) || 0, r.n || ''); return; } won.add(tier);
      // a history row and its title row are one win: same event and same date (or, for old rows without a date, the same week)
      add('ev:' + r.id + ':' + stamp(r), tier, Date.parse(r.date) || 0, r.n || ''); });
    const lvl = clamp(k.level);
    for (let L = 0; L < lvl; L++) if (!won.has(L)) add('up:' + L, L, 0, 'Moved up from level ' + (L + 1));
    return out;
  }

  // wins the old rule filed on World Champion that are not the World Championship: move (never delete) to t.trophX; an emptied group goes
  function repair(t, D) {
    const T = D.TROPHIES[6]; if (!T || !Array.isArray(t.troph)) return 0; const g = t.troph.find(y => y.id === T.id); if (!g || !Array.isArray(g.wins)) return 0;
    const stay = [], go = []; g.wins.forEach(w => (w && isPalaceOther(w.k) ? go : stay).push(w)); if (!go.length) return 0;
    t.trophX = (t.trophX || []).concat(go.filter(w => !(t.trophX || []).some(x => x && x.k === w.k))); g.wins = stay;
    if (!stay.length) t.troph = t.troph.filter(y => y !== g); return go.length; }
  /* the hub's trophy strip: the n NEWEST trophies, oldest of them first. Recency = the latest real win (a promotion plate 'up:N' counts as
     0, so any real win outranks it); ties go to the higher level. A trophy you own but never won an event for still sorts by level. */
  function newest(t, L, n) {
    const rec = g => (g.wins || []).reduce((m, w) => Math.max(m, w && !/^up:/.test(w.k || '') ? +w.at || 0 : 0), 0);
    return L.map((T, i) => ({ T, i, g: (t.troph || []).find(y => y.id === T.id) })).filter(x => x.g).sort((a, b) => rec(b.g) - rec(a.g) || b.i - a.i).slice(0, n || 3).reverse().map(x => x.T); }
  const apiSt = () => { try { return root.TC_API && TC_API.st && TC_API.st(); } catch (e) { return null; } };
  const circ = () => { try { const c = career(); return c && !c.run && c.circuit ? c.circuit : null; } catch (e) { return null; } };
  let busy = false, primed = false;   // primed: this session has already counted the Circuit once, so a win from now on is news
  function sync(live) {
    if (busy) return 0; busy = true;
    try {
      const t = apiSt(), k = circ(), D = root.TC_API && TC_API.D; if (!t || !k || !D || !Array.isArray(t.troph)) return 0;
      const wasPrimed = primed; primed = true;
      const moved = repair(t, D);
      const have = new Set(); t.troph.forEach(g => (g.wins || []).forEach(w => { if (w && w.k) have.add(w.k); })); (t.trophX || []).forEach(w => { if (w && w.k) have.add(w.k); });
      const fresh = plan(k).filter(x => !have.has(x.k)); if (!fresh.length) return 0;   // a repair alone is derived data: not persisted here (persist() marks the save 'unsent', which would block save-v3's clean-device recovery); it is re-derived each load and saved with the next real edit
      fresh.forEach((x, i) => { const T = D.TROPHIES[x.tier]; if (!T) return;
        if (x.tier === 6 && isPalaceOther(x.k)) { (t.trophX = t.trophX || []).push({ at: x.at || Date.now(), opp: '', score: x.n || '', venue: x.n || '', k: x.k }); return; }
        const loud = live && wasPrimed && i < 2 && TC_API.addTrophy;   // the first count on load is a backfill: quiet; wins after it toast
        if (loud) { try { TC_API.addTrophy(x.tier); } catch (e) {} const g = t.troph.find(y => y.id === T.id), w = g && g.wins[g.wins.length - 1]; if (w) { w.k = x.k; if (x.n && !w.venue) w.venue = x.n; } return; }
        const rec = { at: x.at || Date.now(), opp: '', score: x.n || '', venue: x.n || '', k: x.k }, g = t.troph.find(y => y.id === T.id);
        if (g) g.wins.push(rec); else t.troph.push({ id: T.id, tier: x.tier, wins: [rec] }); });
      try { persist(); } catch (e) {}
      return fresh.length;
    } catch (e) { try { console.warn('s4troph', e); } catch (x) {} return 0; } finally { busy = false; }
  }

  root.TOPS_S4TROPH = { plan, sync, repair, newest };
  if (typeof window === 'undefined') return;
  // 1 on load (the save may not be ready yet: try again a few times) and on every hub visit
  let n = 0; const boot = setInterval(() => { if (sync(false) || apiSt() && circ() || ++n > 20) clearInterval(boot); }, 700);
  try { if (typeof showHub === 'function') { const _sh = showHub; window.showHub = showHub = function () { const r = _sh.apply(this, arguments); try { sync(false); } catch (e) {} return r; }; } } catch (e) {}
  // 2 after a Circuit match that finished an event (core's own endMatch sets the final's details a tick later, so wait for it)
  window.addEventListener('tops:s3', ev => { const r = ev.detail || {}; if (r.done) setTimeout(() => sync(true), 120); });
  // 3 when the cabinet opens
  try { ['cabinet', 'cabinet2D'].forEach(f => { const o = TC_API && TC_API[f]; if (typeof o === 'function') TC_API[f] = function () { sync(false); return o.apply(this, arguments); }; }); } catch (e) {}
})();
