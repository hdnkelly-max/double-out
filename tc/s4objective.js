/* TOPS S4 CAREER OBJECTIVE (Experience/Career, 11 Dec; backlog 17 and 48). Behind ?objective=1 (localStorage tops_objective, ?objective=0 clears it).
   One line and a small progress bar on the post-match debrief (#s4deb, Match won and Match lost): what the next short step in the career is.
   It only READS the save and the Circuit rules the game already has; it invents no target and writes nothing.
     1. an event is still running (c.live): the next round and how many wins are left to the title (first trophy while you have no win yet);
        a group stage says which game of 3; a Premier League night adds the table place from the feed
     2. between events, Pub / Club / Regional Opens: points to the next level's promotion (c.pts[level] vs LEVELS[level].need, best-N already applied by the Circuit),
        or the ranked events still to play when the points are there but the minimum is not; "win the EVENT" only when the Circuit's own points sum
        (best-N included) says winning a ranked event you can pay for on this week's calendar clears it
     3. DPNZ Tour: DPNZ_ROUTE points toward the Trans-Tasman (the Circuit's own route, with its two-event minimum)
     4. anything else (Trans-Tasman, Tour Card, Palace, a quiet week with no ranked event): nothing is drawn. Never a made-up target.
   objective(career, deps) is PURE (no DOM, no clock, no writes) and never throws; it returns null or
     { kind: 'round'|'group'|'promo'|'route'|'events', text, have, need, pct (0..100), gold (promotion only), icon: 'trophy'|'up'|'dart' }.
   Colours: green bar for progress, white text, gold only on a promotion line (icon). Text is 12px and up. Flag off: this file does nothing. */
(function (root) {
  'use strict';
  const num = n => (n == null || isNaN(+n) ? 0 : +n);
  const str = s => String(s == null ? '' : s);
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  const pct = (h, n) => (n > 0 ? Math.max(0, Math.min(100, Math.round(h / n * 100))) : 0);
  const dep = (deps, k, g) => { const d = deps && deps[k]; if (d != null) return d; try { return g(); } catch (e) { return null; } };

  // the Circuit's own best-N sum for one level, with one more result added (what finish() will compute)
  function sumWith(CIR, c, L, add) {
    const res = ((c.res && c.res[L.id]) || []).slice(); if (add != null) res.push(add);
    return res.sort((a, b) => b - a).slice(0, (CIR.BEST_N || {})[L.id] || 99).reduce((s, x) => s + num(x), 0);
  }
  const rankedPlayed = (CIR, c, lvl) => (c.history || []).filter(h => h && h.level === lvl && !(CIR.eventOf(h.id) || {}).noRank).length;
  const ranked = (CIR, c) => { let cal = []; try { cal = CIR.calendar(c) || []; } catch (e) {} return cal.filter(e => e && !e.noRank && !e.invite && (e.level == null || e.level === c.level)); };

  function liveObjective(CIR, c, deps, hasWin) {
    const lv = c.live; if (!lv || !Array.isArray(lv.rounds) || !lv.rounds.length) return null;
    const e = CIR.eventOf(lv.id); if (!e) return null;
    const round = lv.round | 0, total = lv.rounds.length; if (round >= total || round < 0) return null;
    const cur = lv.rounds[round];
    if (cur === 'G') { // S4 group stage: three games, the table decides
      const p = lv.g ? num(lv.g.p) : 0; if (p >= 3) return null;
      return { kind: 'group', text: 'Group stage: game ' + (p + 1) + ' of 3 at ' + str(e.n), have: p, need: 3, pct: pct(p, 3), gold: false, icon: 'dart' };
    }
    const knock = lv.rounds.filter(r => r !== 'G'), idx = knock.indexOf(cur); if (idx < 0) return null;
    const left = knock.length - idx, name = (CIR.FIN_NAME || {})[cur] || str(cur);
    let text = left === 1 ? (hasWin ? 'Final next: win it for the ' + str(e.n) + ' title' : 'Final next: win it for your first trophy')
      : (hasWin ? plural(left, 'win', 'wins') + ' to the ' + str(e.n) + ' title' : 'First trophy: ' + plural(left, 'win', 'wins') + ' to go');
    if (left > 1 && name && name !== 'Final') text += ' (' + name + ' next)';
    let league = null; try { const F = dep(deps, 'feed', () => root.TOPS_S4FEED); const fx = F && F.fixtures ? F.fixtures({ circuit: c }, deps) : null; league = fx && fx.live && fx.live.stakes && fx.live.stakes.league; } catch (x) {}
    if (league && league.pos && league.of) text = 'League night, place ' + league.pos + ' of ' + league.of + '. ' + text;
    return { kind: 'round', text, have: idx, need: knock.length, pct: pct(idx, knock.length), gold: false, icon: 'trophy' };
  }

  function objective(career, deps) {
    try {
      const c = career && career.circuit; if (!c || typeof c !== 'object') return null;
      const CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT); if (!CIR || !CIR.LEVELS) return null;
      const lvl = c.level | 0, L = CIR.LEVELS[lvl]; if (!L) return null;
      const hasWin = (c.history || []).some(h => h && h.fin === 'W');
      if (c.live) return liveObjective(CIR, c, deps, hasWin);   // an event is mid-run: that is the next step, whatever the level
      const next = CIR.LEVELS[lvl + 1];
      const pts = num((c.pts || {})[L.id]);
      if (L.id === 'dpnz') {   // the Trans-Tasman route: DPNZ_ROUTE points with the two-event minimum (a semi-final or better is also needed; the card says only what is a number)
        const need = num(CIR.DPNZ_ROUTE); if (!need || !next || !ranked(CIR, c).length) return null;
        if (pts >= need) return null;   // the route also needs a semi-final or better and two events (circuit.js checkUp): the line never says points alone promote
        return { kind: 'route', text: 'Trans-Tasman route: ' + plural(need - pts, 'point', 'points') + ' to go, then a semi-final', have: pts, need, pct: pct(pts, need), gold: true, icon: 'up' };
      }
      if (!(L.id === 'pub' || L.id === 'club' || L.id === 'opens') || !next || !(num(L.need) > 0)) return null;
      const cal = ranked(CIR, c); if (!cal.length) return null;   // nothing ranked to play this week: no target to point at
      const need = num(L.need), minEv = num(L.minEv), played = rankedPlayed(CIR, c, lvl);
      // a jump event (Kauri Cup, Waitakere Open, Auckland Open) promotes on a win whatever the points, once the event minimum is met (circuit.js checkUp)
      const afford = e => { try { return num(CIR.costFor ? CIR.costFor(c, e) : CIR.cost(e)) <= num(c.bank); } catch (x) { return false; } };
      const jump = played + 1 >= minEv ? cal.filter(e => e.jump && afford(e)).sort((a, b) => num(CIR.pointsFor(b, 'W')) - num(CIR.pointsFor(a, 'W')))[0] : null;
      if (pts >= need && played >= minEv) return null;
      if (jump) return { kind: 'promo', text: next.n + ' promotion: win the ' + str(jump.n).replace(/^the\s+/i, ''), have: Math.min(pts, need), need, pct: pct(pts, need), gold: true, icon: 'up' };
      if (pts >= need) {   // the Circuit promotes inside finish(); nothing is left to chase
        const left = minEv - played;
        return { kind: 'events', text: next.n + ' promotion: play ' + plural(left, 'more ranked event', 'more ranked events'), have: played, need: minEv, pct: pct(played, minEv), gold: true, icon: 'up' };
      }
      // an event win clears it: the Circuit's own sum with the best ranked title on this week's calendar (one you can pay for) added
      let best = null; cal.forEach(e => { let w = 0, pay = 0; try { w = num(CIR.pointsFor(e, 'W')); pay = num(CIR.costFor ? CIR.costFor(c, e) : CIR.cost(e)); } catch (x) {} if (pay <= num(c.bank) && (!best || w > best.w)) best = { e, w }; });
      const oneWin = best && best.w > 0 && sumWith(CIR, c, L, best.w) >= need && played + 1 >= minEv;
      const text = oneWin ? next.n + ' promotion: win the ' + str(best.e.n).replace(/^the\s+/i, '') : next.n + ' promotion: ' + plural(need - pts, 'point', 'points') + ' to go';
      return { kind: 'promo', text, have: pts, need, pct: pct(pts, need), gold: true, icon: 'up' };
    } catch (e) { return null; }
  }

  /* ---------------- the line on the debrief (browser only) ---------------- */
  function flagOn() {
    try { const q = /[?&]objective=(\d)/.exec(location.search); if (q) { if (q[1] === '1') localStorage.setItem('tops_objective', '1'); else localStorage.removeItem('tops_objective'); return q[1] === '1'; } return localStorage.getItem('tops_objective') === '1'; } catch (e) { return false; }
  }
  const ICON = {
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l7-7 7 7M5 19l7-7 7 7"/></svg>',
    dart: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
  };
  const CSS = '#s4deb .s4o{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.06);text-align:left}' +
    '#s4deb .s4o-ic{flex:0 0 28px;width:28px;height:28px;color:#fff}#s4deb .s4o-ic svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
    '#s4deb .s4o.gold .s4o-ic{color:var(--tk-gold,#F2C14E)}' +
    '#s4deb .s4o-tx{flex:1 1 auto;min-width:0}#s4deb .s4o-t{display:block;margin:0 0 6px;font:600 14px/1.2 "Barlow Condensed",system-ui,sans-serif;letter-spacing:.04em;color:#fff}' +
    '#s4deb .s4o-b{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden}#s4deb .s4o-b i{display:block;height:100%;border-radius:4px;background:var(--tk-green,#47B881)}' +
    '@media (max-height:700px){#s4deb .s4o{margin-bottom:6px;padding:6px 10px}#s4deb .s4o-ic{flex-basis:24px;width:24px;height:24px}#s4deb .s4o-t{margin-bottom:4px}}';
  function draw(d) {
    try {
      if (!d || d.querySelector('.s4o')) return;
      // only a finished Circuit match: the game sets S.s3res in the Circuit's after-match hook (tc/s3.js). A friend, multiplayer, local, practice or drill match never has it, so never a stale Circuit line.
      if (typeof S === 'undefined' || !S || !S.s3res || S.practice || S.mp || S.drill) return;
      const o = objective(typeof career === 'function' ? career() : null); if (!o) return;
      const f = d.querySelector('.s4d-f'); if (!f) return;
      if (!document.getElementById('s4o-css')) { const s = document.createElement('style'); s.id = 's4o-css'; s.textContent = CSS; document.head.appendChild(s); }
      const el = document.createElement('div'); el.className = 's4o' + (o.gold ? ' gold' : ''); el.setAttribute('role', 'status'); el.dataset.kind = o.kind;
      const t = document.createElement('span'); t.className = 's4o-t'; t.textContent = o.text;
      el.innerHTML = '<span class="s4o-ic">' + (ICON[o.icon] || ICON.dart) + '</span><span class="s4o-tx"></span>';
      const tx = el.querySelector('.s4o-tx'); tx.appendChild(t);
      tx.insertAdjacentHTML('beforeend', '<span class="s4o-b" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + o.pct + '"><i style="width:' + o.pct + '%"></i></span>');
      f.insertBefore(el, f.firstChild);
    } catch (e) {}
  }
  const API = { objective };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_S4OBJ = API;
  if (typeof document === 'undefined' || !flagOn()) return;
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && (n.id === 's4deb' || (n.querySelector && n.querySelector('#s4deb')))) setTimeout(() => draw(document.getElementById('s4deb')), 0); } }).observe(document.documentElement, { childList: true, subtree: true });
})(typeof window !== 'undefined' ? window : this);
