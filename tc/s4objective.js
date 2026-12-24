/* TOPS S4 CAREER OBJECTIVE (Experience/Career, 11 Dec; backlog 17 and 48). Behind ?objective=1 (sessionStorage tops_objective, session only).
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

  /* ---------------- the career hub line and the calendar (backlog 17 and 48): pure, read-only ----------------
     hub(career, deps): the NEXT objective as one short line, never null while a career exists. It uses objective() above where that has a
     rule-backed target, and otherwise falls back to the Circuit's own rules, still without inventing anything:
       a quiet week at Pub / Club / Opens   the plain points distance (no "win the X" claim: nothing ranked is on the calendar)
       DPNZ Tour                            400 points route (circuit.js DPNZ_ROUTE), then the two-event and semi-final gate (checkUp)
       Trans-Tasman                         reach the semi-finals (circuit.js checkUp)
       Tour Card                            the $30,000 Pro Tour prize money the Circuit calls "top 32" (checkUp), or a Tour Card at Q-School
       Palace                               win the World Championship
       anything else                        the first sentence of the level's own "up" rule
     calendar(career, deps): { week, level, levelName, goal, next, here[], every[], coming[], last, quiet }, read from the fixture feed
     (this week: recommended, the booked event and its opponent, the last result) and the Circuit calendar shifted by whole weeks (what is on later). */
  const money = n => '$' + Math.round(num(n)).toLocaleString('en-NZ');
  const short = n => str(n).replace(/^the\s+/i, '');
  const TOP32_MONEY = (root.TOPS_CIRCUIT || {}).CARD_CUT || 5000;   // circuit.js checkUp: Tour Card level moves to the Palace at $30,000 of Pro Tour prize money (tc/introcard.js calls it 'top 32')
  const SEMI = 'a semi-final';
  const lvName = n => (n === 'Regional Opens' ? 'Opens' : str(n));   // the hub line is short: 'Opens promotion', not 'Regional Opens promotion'
  const firstSentence = s => { const t = str(s).split(/\.\s/)[0].replace(/\.$/, ''); return t.length > 70 ? t.slice(0, 67).replace(/\s+\S*$/, '') + '...' : t; };

  function hubFallback(CIR, c, L, lvl, next, hasWin) {
    const pts = num((c.pts || {})[L.id]);
    if ((L.id === 'pub' || L.id === 'club' || L.id === 'opens') && next && num(L.need) > 0) {
      const need = num(L.need), minEv = num(L.minEv), played = rankedPlayed(CIR, c, lvl);
      if (pts < need) return { kind: 'promo', text: lvName(next.n) + ' promotion: ' + plural(need - pts, 'point', 'points') + ' to go', have: pts, need, pct: pct(pts, need), gold: true, icon: 'up' };
      if (played < minEv) return { kind: 'events', text: lvName(next.n) + ' promotion: play ' + plural(minEv - played, 'more ranked event', 'more ranked events'), have: played, need: minEv, pct: pct(played, minEv), gold: true, icon: 'up' };
    }
    if (L.id === 'dpnz') {
      const need = num(CIR.DPNZ_ROUTE) || 400, ev = num(c.dpnzEv), minEv = num(CIR.DPNZ_ROUTE_EV) || 2;
      const known = c.dpnzF != null || c.dpnzSF != null, gate = num(c.dpnzF) + num(c.dpnzSF) >= 1;
      if (pts < need) return { kind: 'route', text: 'Trans-Tasman route: ' + plural(need - pts, 'point', 'points') + ' to go', have: pts, need, pct: pct(pts, need), gold: true, icon: 'up' };
      const evLine = () => ({ kind: 'route', text: 'Trans-Tasman route: play ' + plural(minEv - ev, 'more event', 'more events'), have: ev, need: minEv, pct: pct(ev, minEv), gold: true, icon: 'up' });
      if (ev + 1 < minEv) return evLine();   // two events are needed first: a semi-final in the next one alone would not promote
      if (known && !gate) return { kind: 'route', text: 'Trans-Tasman route: reach ' + SEMI, have: need, need, pct: 100, gold: true, icon: 'up' };
      if (ev < minEv) return evLine();
      return { kind: 'route', text: 'Finish top 10 on the Order of Merit', have: 0, need: 0, pct: null, gold: true, icon: 'up' };
    }
    if (L.id === 'tt') return { kind: 'tt', text: 'Win a match in Brisbane for a Tour Card', have: 0, need: 0, pct: null, gold: true, icon: 'trophy' };
    if (L.id === 'card') {
      if (!c.card) { let ph = SEMI; try { ph = CIR.cardBar ? CIR.cardBar().short : 'semi-final'; } catch (e) {} return { kind: 'card', text: 'Win a Tour Card: reach the ' + ph + ' at Q-School', have: 0, need: 0, pct: null, gold: true, icon: 'trophy' }; }
      const have = Math.min(num((c.oom || {}).card), TOP32_MONEY);
      return { kind: 'card', text: 'Palace place: ' + money(have) + ' of ' + money(TOP32_MONEY) + ' prize money', have, need: TOP32_MONEY, pct: pct(have, TOP32_MONEY), gold: true, icon: 'up' };
    }
    if (L.id === 'palace') { const w = (num(c.week) - 1) % 52 + 1, left = 52 - w, held = CIR.reigning && CIR.reigning(c), when = left ? ' in ' + plural(left, 'week', 'weeks') : ' this week';   // S5: the Worlds with a date on it, and a champion is told to defend it, not to go and win it
      return { kind: 'palace', text: held ? 'World Champion. Defend it' + when : CIR.champs && CIR.champs(c) ? 'Get it back: the Worlds are' + when : 'The World Championship is' + when, have: w, need: 52, pct: pct(w, 52), gold: true, icon: 'trophy' }; }
    const t = firstSentence(L.up || L.s); return t ? { kind: 'level', text: t, have: 0, need: 0, pct: null, gold: false, icon: 'dart' } : null;
  }

  function hub(career, deps) {
    try {
      const c = career && career.circuit; if (!c || typeof c !== 'object') return null;
      const CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT); if (!CIR || !CIR.LEVELS) return null;
      const lvl = c.level | 0, L = CIR.LEVELS[lvl]; if (!L) return null;
      const hasWin = (c.history || []).some(h => h && h.fin === 'W'), next = CIR.LEVELS[lvl + 1];
      const o = objective(career, deps);
      if (o) {
        let text = o.text;
        if (o.kind === 'round') { const left = o.need - o.have; text = left === 1 ? (hasWin ? 'Final next: win the title' : 'Final next: win your first trophy') : (hasWin ? plural(left, 'win', 'wins') + ' to the title' : 'First trophy: ' + plural(left, 'win', 'wins') + ' to go'); }
        else if (o.kind === 'group') text = 'Group stage: game ' + (o.have + 1) + ' of 3';
        else if (o.kind === 'route') text = text.replace(/, then a semi-final$/, '');
        text = text.replace(/^Regional Opens promotion/, 'Opens promotion');
        return Object.assign({}, o, { text });
      }
      if (c.live) { const e = CIR.eventOf(c.live.id); return { kind: 'live', text: 'Finish the ' + short(e && e.n || 'event'), have: 0, need: 0, pct: null, gold: false, icon: 'trophy' }; }
      return hubFallback(CIR, c, L, lvl, next, hasWin);
    } catch (e) { return null; }
  }

  const HORIZON = 8, MAX_HERE = 4, MAX_COMING = 5;
  function calendar(career, deps) {
    try {
      const c = career && career.circuit; if (!c || typeof c !== 'object') return null;
      const CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT); if (!CIR || !CIR.LEVELS) return null;
      const L = CIR.LEVELS[c.level | 0]; if (!L) return null;
      const F = dep(deps, 'feed', () => root.TOPS_S4FEED); let fx = null; try { fx = F && F.fixtures ? F.fixtures(career, deps) : null; } catch (e) {}
      const week = c.week | 0, bank = num(c.bank);
      const tag = e => e.card ? 'Tour Card' : e.jump ? 'Move up' : (e.every >= 52 || e.span) ? 'Big night' : e.invite ? 'Invite' : '';
      const row = e => ({ id: e.id, name: short(e.n), where: str(e.where), cost: num(e.cost), canAfford: e.canAfford !== false, tag: tag(e), invite: !!e.invite, every: e.every | 0 });
      const at = w => { try { return CIR.calendar(Object.assign({}, c, { week: w, live: null, booked: null })) || []; } catch (e) { return []; } };
      const now = c.live ? [] : (() => { try { return CIR.calendar(c) || []; } catch (e) { return []; } })();
      let here = now.map(row), every = [];
      // how long each open event stays open: a 2 to 6 week event is open this week and the next
      const ahead = at(week + 1), idsAhead = new Set(ahead.map(e => e.id));
      here.forEach(r => { if (r.every > 1 && r.every < 52 && idsAhead.has(r.id)) r.until = week + 1; });
      every = here.filter(r => r.every === 1);
      const live = c.live ? CIR.eventOf(c.live.id) : null;
      // coming: events that start after this week (an event that runs every week is not "coming", it is always on)
      const coming = [];
      let before = new Set(now.map(e => e.id)); if (c.live) before = new Set();
      const seen = {};
      for (let w = week + 1; w <= week + HORIZON; w++) {
        const cal = w === week + 1 ? ahead : at(w), ids = new Set(cal.map(e => e.id));
        cal.forEach(e => { if (e.every === 1) return; if (before.has(e.id)) { if (seen[e.id] && seen[e.id].to === w - 1) seen[e.id].to = w; return; } if (seen[e.id]) return; const r = Object.assign(row(e), { from: w, to: w }); seen[e.id] = r; coming.push(r); });
        before = ids;
      }
      coming.sort((a, b) => a.from - b.from || a.name.localeCompare(b.name));
      let nextItem;
      const cl = fx && fx.live;
      if (c.live && cl && cl.opponent) { const o = cl.opponent; nextItem = { kind: 'live', text: str(o.roundName) + (o.name ? ' v ' + o.name : ''), sub: str(cl.name) + (cl.venue && cl.venue.name ? ' · ' + cl.venue.name : '') }; }
      else if (c.live) nextItem = { kind: 'live', text: 'Finish ' + short(live && live.n || 'your event'), sub: str(live && live.where) };
      else if (here.length) {
        const rid = fx && fx.recommended, r = here.find(x => x.id === rid) || here.find(x => x.canAfford && !x.invite) || here[0];
        nextItem = { kind: 'book', id: r.id, text: r.name, sub: r.canAfford ? (r.cost ? money(r.cost) + ' to enter' : 'Free entry') : 'Need ' + money(r.cost) + ', you have ' + money(bank) };
      } else {
        let w = null; try { w = CIR.nextEventWeek ? CIR.nextEventWeek(c) : null; } catch (e) {}
        const nm = w != null ? (at(w)[0] || {}).n : null;
        nextItem = { kind: 'rest', text: 'Rest week', sub: w != null ? 'Next event' + (nm ? ': ' + short(nm) + ',' : '') + ' week ' + w : 'No event is on for a while' };
      }
      const lt = fx && fx.last ? { name: fx.last.name, finName: fx.last.finName, prize: fx.last.prize, week: fx.last.week, won: !!fx.last.won } : null;
      return { week, level: c.level | 0, levelName: str(L.n), goal: hub(career, deps), next: nextItem, here: here.slice(0, MAX_HERE), hereMore: Math.max(0, here.length - MAX_HERE), live: live ? { name: short(live.n), where: str(live.where) } : null,
        coming: coming.slice(0, MAX_COMING).map(r => Object.assign(r, { on: r.to >= week + HORIZON && r.to > r.from })), last: lt, quiet: !c.live && !here.length };
    } catch (e) { return null; }
  }

  /* ---------------- the line on the debrief (browser only) ---------------- */
  function flagOn() {   // opt-in debrief line; session only, like tc/s4payoff.js (no sticky localStorage key)
    try { const q = new URLSearchParams(location.search).get('objective'); if (q === '0' || q === '1') { try { sessionStorage.setItem('tops_objective', q); } catch (e) {} return q === '1'; } return sessionStorage.getItem('tops_objective') !== '0'; } catch (e) { return false; }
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
  const API = { objective, hub, calendar };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_S4OBJ = API;
  if (typeof document === 'undefined' || !flagOn()) return;
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && (n.id === 's4deb' || (n.querySelector && n.querySelector('#s4deb')))) setTimeout(() => draw(document.getElementById('s4deb')), 0); } }).observe(document.documentElement, { childList: true, subtree: true });
})(typeof window !== 'undefined' ? window : this);
