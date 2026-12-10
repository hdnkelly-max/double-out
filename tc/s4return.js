/* TOPS day-2 return row model (Career, 9 Dec; doc 149 section 5). PURE: no DOM, no save writes, no clock, no network. NOT WIRED: Experience draws it later.
   view(career, deps) -> { show, fixture, level, next, row }
   - fixture: the next event on this week's calendar { id, name, where, cost, canAfford } or { quiet: true, text } when nothing is on.
   - level:   { lv, xp, need, pct, text } from career.v3 and lvNeed ('Level 3: 42 of 190 XP').
   - next:    one unlock in reach from TOPS_LVREW.teaser(lv, tier, { noCash: true }): { lv, text, milestone } or null at the top.
   - show:    true only on a RETURN visit, i.e. at least one match is finished. The caller still decides about overlays and save-nudge cards.
   - row:     the three lines in order, ready to draw.
   Rules: reads only; every field comes from what the save already holds (calendar, XP, level reward table). No new currency, no timer, no streak, no
   login reward, no purchasable shortcut: the answer never looks at what a player bought (the test pins the field list and runs an owns-everything career).
   Seasons are not persistent: nothing is stored here. deps (optional): { circuit, lvrew, lvNeed } so node can run it; the page's globals are the default. */
(function (root) {
  'use strict';
  const QUIET = 'Quiet week: play a practice match for XP';
  // career3.js's lvNeed, copied so the row can be tested without the page (the page's own is used when it is there)
  const needOf = L => L === 1 ? 120 : L === 2 ? 160 : L === 3 ? 190 : Math.round(150 + 25 * L + .6 * L * L);
  const FIELDS = Object.freeze(['show', 'fixture', 'level', 'next', 'row']);
  function dep(deps, k, g) { const d = deps && deps[k]; if (d) return d; try { return g(); } catch (e) { return null; } }
  function view(career, deps) {
    const c = career || {}, cc = c.circuit || null, v = c.v3 || null;
    const CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT), LR = dep(deps, 'lvrew', () => root.TOPS_LVREW);
    const nd = (deps && typeof deps.lvNeed === 'function') ? deps.lvNeed : (root && root.C3 && typeof root.C3.lvNeed === 'function' ? root.C3.lvNeed : needOf);
    const played = ((c.wins | 0) + (c.losses | 0)) > 0 || !!(cc && Array.isArray(cc.history) && cc.history.length);
    let fixture = { quiet: true, text: QUIET };
    try { const cal = CIR && cc ? CIR.calendar(cc).filter(e => !e.invite) : []; const e = cal[0];
      if (e) fixture = { id: e.id, name: e.n || e.id, where: e.where || '', cost: e.cost | 0, canAfford: !!e.canAfford }; } catch (e) {}
    let level = null;
    if (v && v.lv >= 1) { const need = nd(v.lv), xp = Math.max(0, Math.min(v.xp | 0, need)); level = { lv: v.lv, xp, need, pct: need ? Math.round(xp / need * 100) : 0, text: 'Level ' + v.lv + ' · ' + xp + '/' + need + ' XP' }; }
    let next = null;
    if (v && v.lv >= 1 && v.lv < 100 && LR && typeof LR.teaser === 'function') { try { const nr = deps && deps.noRepair !== undefined ? (typeof deps.noRepair === 'function' ? !!deps.noRepair() : !!deps.noRepair) : false;   /* a home with no quick repairs previews the flight it will really get */
      const t = LR.teaser(v.lv, c.tier | 0, { noCash: true, noRepair: nr }), r = t && t.next;
      if (r) { const ow = k => (deps && typeof deps[k] === 'function') ? deps[k] : () => false, osh = ow('ownsShirt'), ofl = ow('ownsFlight'), unl = (v.unl || []);
        const names = (r.parts || []).filter(p => p.k !== 'cash').map(p => p.k === 'shirt' && (osh(p.v) || unl.some(u => u.k === 'shirt' && u.v === p.v)) ? 'a new shirt colour' : p.k === 'flight' && (ofl(p.v) || unl.some(u => u.k === 'flight' && u.v === p.v)) ? 'a new flight colour' : p.n);   /* an owned colour moves to the next free one when it is paid, so never name one you already have */
        next = { lv: r.lv, text: 'Level ' + r.lv + ' · ' + (names.length ? names.join(' + ') : 'Cash bonus'), milestone: !!r.milestone }; } } catch (e) {} }
    const row = [fixture.quiet ? fixture.text : fixture.name + (fixture.where ? ' · ' + fixture.where : '') + (fixture.cost ? ', $' + fixture.cost + ' entry' : ''), level && level.text, next && next.text].filter(Boolean);
    return { show: played, fixture, level, next, row };
  }
  const API = { view, FIELDS, QUIET };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_S4RETURN = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
