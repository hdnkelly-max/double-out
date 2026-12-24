/* TOPS hub data feeds (Career, 10 Dec; doc 155). PURE: no DOM, no save writes, no clock, no network. NOT WIRED: Experience calls it and draws it.
   Two functions, both read-only and safe on any save (bad input gives the empty answer, never a throw):

   fixtures(career, deps) -> { show, quiet, text, recommended, board, live, last }   (recommended: the hub's pick, id or null; deps.recommend)
     board  one entry per event on this week's calendar (Q-School invites included, flagged invite:true), in calendar order:
            { id, name, invite, venue:{name, level, levelName}, format:{label, pairs, size},
              field:{size, avg},                         format.type: knockout|pairs|groupko|league|killer|cricket; format.partner {name, avg} on a pairs night (the opposing pair is drawn at the match)                         avg = the static field average the match uses (TOPS_OPP_SHIFT applied when given)
              stakes:{ entry, travel, grossCost, cost (= netCost, after a funded trip), funded, canAfford, canBook, blockedReason, winnerPrize, winnerPoints,
                       xp:{play, winBonus, ifWin} (play XP is earned either way; winBonus is added on a win), ladder:{have, need, nextName}|null,
                       league:{pos, of, pts}|null, onTheLine:'Tour Card'|'Move up'|null } }
     live   the booked event, or null: the board entry plus opponent:{ name, portraitKey, avg, round, roundName, roundNo, roundsTotal, legs } (the name is TOPS_S3._oppName,
            the same one the match uses; it is only known once the event is booked, so unbooked entries carry no opponent)
     last   the last finished event: { id, name, fin, finName, won, prize, pts, week, venue } (+ opp, score when deps.lastMatch is given; score is you first, opponent second)
     show   true when there is anything to draw; quiet: true and text when no event is on this week
   pins(career, deps) -> { trophy, darts, venue }   (every field null when the save holds nothing for it)
     trophy { id, name, img, level, at, event, promo }   the newest real win; a promotion plate counts as 0 so a real win outranks it
     darts  { id, name, brand, grams }                    the barrel in the bag now (save.barrel), grams read from its name
     venue  { id, key, plate, name, levelName, level, live }              where you are: the booked event's venue, else this week's first event, else the level's home

   Reads only what the save and the game tables already hold. No new currency, no timer, no streak, no purchasable advantage: nothing here looks at what a
   player owns beyond the barrel in the bag. Seasons are not persistent: nothing is stored.
   deps (all optional, node supplies them; the page's globals are the default): { circuit, xpMul, ladder, oppName, plays, league, troph, trophies,
   barrels, barrelId, lastMatch }. */
(function (root) {
  'use strict';
  const QUIET = 'Quiet week: play a practice match for XP';
  // game4.js XPMUL by level (match XP = 60 played + 100 for a win, times this); tests/s4-feed.js pins this copy to game4.js
  const XPMUL = [1, 1.25, 1.5, 2, 2.5, 3.5, 5];
  const dep = (deps, k, g) => { const d = deps && deps[k]; if (d != null) return d; try { return g(); } catch (e) { return null; } };
  const num = n => (n == null || isNaN(+n) ? 0 : +n);
  const cutName = s => String(s == null ? '' : s);

  function entryOf(CIR, c, e, cal) {
    const L = CIR.LEVELS[e.level != null ? e.level : c.level] || {};
    const cost = num(e.cost != null ? e.cost : (e.entry | 0) + (e.travel | 0));
    let prize = 0, pts = 0; try { prize = CIR.prizeFor(e, 'W'); pts = CIR.pointsFor(e, 'W'); } catch (x) {}
    const fmt = e.format || {};
    const pairs = !!(fmt.pairs && (fmt.pairs !== 'even' || ((c.week | 0) % 2 === 0)));
    const type = fmt.kind === 'killer' ? 'killer' : fmt.kind === 'cricket' ? 'cricket' : pairs ? 'pairs' : e.kind === 'groupko' ? 'groupko' : e.kind === 'league' ? 'league' : 'knockout';
    const label = fmt.kind === 'killer' ? 'Killer' : fmt.kind === 'cricket' ? 'Cricket' : pairs ? 'Pairs' : e.kind === 'groupko' ? 'Group, then knockout' : e.kind === 'league' ? 'League night' : 'Knockout';
    return { L, cost, prize, pts, pairs, label, type };
  }

  function stakesOf(c, e, x, deps) {
    const lvl = e.level != null ? e.level : c.level | 0, mul = (dep(deps, 'xpMul', () => XPMUL) || XPMUL)[Math.max(0, Math.min(6, lvl))] || 1;
    const noRank = !!e.noRank, lad = dep(deps, 'ladder', () => null);
    const have = c.pts && x.L.id ? num(c.pts[x.L.id]) : 0, need = num(x.L.need);
    const nextL = deps && deps.circuit ? deps.circuit.LEVELS[lvl + 1] : null;
    const ladder = need && !noRank ? { have, need, nextName: nextL ? nextL.n : null } : null;
    const jump = !!e.jump, card = !!e.card;
    const canAfford = e.canAfford != null ? !!e.canAfford : num(c.bank) >= x.cost, play = Math.round(60 * mul), winBonus = Math.round(100 * mul);
    // entry and travel are the gross price; cost (= netCost) is what leaves the tour budget after a funded trip; canAfford is judged on that
    return { entry: e.entry | 0, travel: e.travel | 0, grossCost: (e.entry | 0) + (e.travel | 0), cost: x.cost, netCost: x.cost, funded: !!e.funded, canAfford,
      winnerPrize: x.prize, winnerPoints: x.pts, xp: { play, winBonus, ifWin: play + winBonus }, ladder, league: null, onTheLine: card || lvl === 4 ? 'Tour Card' : e.id === 'worlds' ? 'World title' : lvl === 6 ? 'Top seed' : jump ? 'Move up' : null };
  }

  // the Premier League table position, only on Premier League nights and only when the league exists in the save
  function leagueOf(c, e, deps) {
    try { if (e.id !== 'pl_night' && e.id !== 'pl_playoffs') return null; const P = c.pl; if (!P || !P.L) return null;
      const F = dep(deps, 'league', () => root.TOPS_FORMATS); if (!F || !F.leagueTable) return null; const t = F.leagueTable(P.L), me = t.find(r => r.i === 0); if (!me) return null;
      return { pos: me.pos, of: t.length, pts: me.pts }; } catch (x) { return null; }
  }

  const slug = t => cutName(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  // art keys so Experience never maps names itself: plate = the venue plate family (pub, rsa, arena, the same split towncareer uses), key = a stable slug of the venue name
  const venueOf = (e, lvl, levelName) => ({ id: slug(e.where) || null, key: slug(e.where) || null, plate: lvl <= 0 ? 'pub' : lvl === 1 ? 'rsa' : 'arena', name: cutName(e.where), level: lvl, levelName: levelName || '' });
  const portrait = (name, deps) => { try { const f = dep(deps, 'portraitKey', () => root.TOPS_V && root.TOPS_V.oppModel || (typeof V !== 'undefined' && V.oppModel)); return f && name ? cutName(f(name)) : ''; } catch (x) { return ''; } };
  // the partner for a pairs night: the picked one, or the default, without storing anything (tc/formats.js partnerFor does not write); the World Cup partner is fixed
  const partnerOf = (c, e, deps) => { try { if (e.id === 'wc_pairs') return { name: 'Haupai Puha', avg: 93 };
    const F = dep(deps, 'formats', () => root.TOPS_FORMATS), r = F && F.partnerFor ? F.partnerFor(c) : null, p = r && r.partner; return p ? { name: cutName(p.name).replace(/ '.*?'/, ''), avg: num(p.avg) } : null; } catch (x) { return null; } };

  function fixtures(career, deps) {
    const out = { show: false, quiet: false, text: '', recommended: null, board: [], live: null, last: null };
    try {
      const c = career && career.circuit; if (!c || typeof c !== 'object') return out;
      const CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT); if (!CIR) return out;
      const D = Object.assign({}, deps, { circuit: CIR }), plays = dep(deps, 'plays', () => root.TOPS_OPP_SHIFT), avgOf = (a, lv) => { try { return plays ? plays(a, lv, true) : a; } catch (x) { return a; } };
      const cal = CIR.calendar(c);
      const mk = e => { const x = entryOf(CIR, c, e), lvl = e.level != null ? e.level : c.level | 0, st = stakesOf(c, e, x, D); st.league = leagueOf(c, e, deps);
        const size = e.kind === 'groupko' ? e.size : e.size | 0, raw = CIR.oppAvg(lvl, 0, 1, e.field || 0) + 0;
        const open = !c.live && st.canAfford; st.canBook = open; st.blockedReason = c.live ? 'Finish tonight\'s event first' : st.canAfford ? '' : 'Need $' + st.cost + ', you have $' + num(c.bank);
        const partner = x.pairs ? partnerOf(c, e, deps) : null;
        return { id: e.id, name: cutName(e.n || e.id), invite: !!e.invite, venue: venueOf(e, lvl, x.L.n),
          format: { type: x.type, label: x.label, pairs: x.pairs, size, partner }, field: { size, avg: avgOf(Math.round((x.L.avg || raw) + (e.field || 0)), e.invite ? c.level | 0 : lvl) }, stakes: st }; };
      out.board = cal.map(mk); try { const rf = dep(deps, 'recommend', () => root.TOPS_S4HUB && root.TOPS_S4HUB.recommend), rid = rf && cal.length ? rf(c, CIR, cal) : null; out.recommended = rid || null; } catch (x) { out.recommended = null; }
      if (c.live) { const e = CIR.eventOf(c.live.id); if (e) { const b = Object.assign({}, mk(Object.assign({ cost: c.live.paid | 0, canAfford: true, funded: !!c.live.funded }, e))); b.stakes.cost = c.live.paid != null ? c.live.paid | 0 : b.stakes.cost;
          const o = CIR.nextOpp(c); let nm = ''; const roundsTotal = (c.live.rounds || []).length; try { const f = dep(deps, 'oppName', () => root.TOPS_S3 && root.TOPS_S3._oppName); nm = f ? f(c) : ''; } catch (x) {}
          b.opponent = { name: cutName(nm), avg: avgOf(o.avg, o.tier != null ? o.tier : c.level | 0), round: o.round, roundName: o.round === 'F' ? 'Final' : (CIR.FIN_NAME || {})[o.round] || cutName(o.round), legs: o.legs, roundsTotal, roundNo: (c.live.round | 0) + 1, portraitKey: portrait(nm, deps) };
          out.live = b; } }
      const h = Array.isArray(c.history) && c.history.length ? c.history[c.history.length - 1] : null;
      if (h) { const e = CIR.eventOf(h.id), FN = CIR.FIN_NAME || {}; out.last = { id: h.id, name: cutName(h.n || (e && e.n) || h.id), fin: h.fin, finName: FN[h.fin] || cutName(h.fin), won: h.fin === 'W', prize: num(h.prize), pts: num(h.pts), week: h.week, venue: cutName(e && e.where) };
        const lm = dep(deps, 'lastMatch', () => root.TC_API && root.TC_API.st && root.TC_API.st().lastMatch); if (lm && lm.opp) { out.last.opp = cutName(lm.opp); if (lm.me != null) out.last.score = lm.me + '–' + lm.op; } }
      if (!out.board.length && !out.live) { out.quiet = true; out.text = QUIET; }
      out.show = true;
    } catch (e) { return { show: false, quiet: false, text: '', recommended: null, board: [], live: null, last: null }; }
    return out;
  }

  const gramsOf = n => { const m = /(\d+(?:\.\d+)?)\s*g\b/.exec(String(n || '')); return m ? +m[1] : null; };
  function pins(career, deps) {
    const out = { trophy: null, darts: null, venue: null };
    try { // trophy: the newest real win
      const t = dep(deps, 'troph', () => root.TC_API && root.TC_API.st && root.TC_API.st().troph), T = dep(deps, 'trophies', () => root.TC_API && root.TC_API.D && root.TC_API.D.TROPHIES);
      if (Array.isArray(t) && Array.isArray(T)) {
        const rec = g => (g.wins || []).reduce((m, w) => Math.max(m, w && !/^up:/.test(w.k || '') ? num(w.at) : 0), 0);
        const rows = T.map((d, i) => ({ d, i, g: t.find(y => y && y.id === d.id) })).filter(x => x.g).sort((a, b) => rec(b.g) - rec(a.g) || b.i - a.i), top = rows[0];
        if (top) { const wins = (top.g.wins || []).filter(Boolean), real = wins.filter(w => !/^up:/.test(w.k || '')).sort((a, b) => num(b.at) - num(a.at))[0] || wins[wins.length - 1] || {};
          out.trophy = { id: top.d.id, name: top.d.n, img: top.d.img || '', level: top.i, at: num(real.at), event: cutName(real.venue || real.score || ''), promo: !wins.some(w => !/^up:/.test(w.k || '')) }; } }
    } catch (e) {}
    try { // darts: the barrel in the bag
      const B = dep(deps, 'barrels', () => typeof BARRELS !== 'undefined' ? BARRELS : null), id = dep(deps, 'barrelId', () => typeof save !== 'undefined' && save ? save.barrel : null);
      const b = Array.isArray(B) && id ? B.find(x => x && x.id === id) : null; if (b) out.darts = { id: b.id, name: cutName(b.n), brand: cutName(b.brand), grams: gramsOf(b.n) };
    } catch (e) {}
    try { // venue: where you are now
      const c = career && career.circuit, CIR = dep(deps, 'circuit', () => root.TOPS_CIRCUIT);
      if (c && CIR) { const L = CIR.LEVELS[Math.max(0, Math.min(CIR.LEVELS.length - 1, c.level | 0))]; let where = '', live = false;
        if (c.live) { const e = CIR.eventOf(c.live.id); if (e && e.where) { where = e.where; live = true; } }
        if (!where) { const cal = CIR.calendar(c).filter(e => !e.invite); if (cal[0] && cal[0].where) where = cal[0].where; }
        if (!where) { const e0 = (L.events || []).find(e => e.where && !e.off); where = e0 ? e0.where : ''; }
        const ve = venueOf({ where }, c.level | 0, L.n); out.venue = { id: ve.id, key: ve.key, plate: ve.plate, name: ve.name, levelName: cutName(L.n), level: c.level | 0, live }; }
    } catch (e) {}
    return out;
  }

  const API = { fixtures, pins, QUIET, XPMUL: XPMUL.slice() };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_S4FEED = API;
})(typeof window !== 'undefined' ? window : this);
