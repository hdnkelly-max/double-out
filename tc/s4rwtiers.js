/* TOPS reward-moment tiers model (Career, 8 Dec; doc 26 Director, Experience reward-hierarchy draft). PURE: no DOM, no save, no payment.
   Says WHICH tier a moment is, how big it is and which of Director's tier art it uses (s4/reward/tiers). Experience draws it; Engine owns the motion.
   Rules:
   - Three tiers. Gold only in MAJOR. A tier never reuses the tier below's gold flash.
   - A tier is PRESENTATION ONLY: it never pays, never changes a price, an odds table, a card pool or a score. No purchasable advantage:
     the answer depends only on the moment (what happened in play), never on money, owned items or anything bought. The test pins the field list.
   - Seasons are not persistent: nothing here is stored. A moment is shown, then gone.
   forMoment(id, ctx) -> { id, tier, beat, art, durationMs, skipAfterMs, blocks, gold, motion, matchPause, room } or null for an unknown moment.
   ctx (all optional, play facts only): first (first 180 of this match), roll (an integer the caller draws, for the rare Helicopter), score (checkout), final + matchWin (a match-winning double in a final), lv (level), reduced (reduced motion). */
(function (root) {
  'use strict';
  const DIR = 's4/reward/tiers/';
  const ART = { micro: { toast: 'micro_toast' }, medium: { plate180: 'medium_180_plate', plateBlank: 'medium_plate_blank' }, major: { banner: 'major_banner' } };
  const T = {
    micro: { screen: 'toast', durationMs: [600, 900], skipAfterMs: 0, blocks: 'none', gold: false, matchPause: false, room: 'none', lead: '#F4E6C8', accent: '#E02A2A', sound: 'click', haptic: 0 },
    medium: { screen: 'board', durationMs: [2000, 2800], skipAfterMs: 0, blocks: 'board', gold: false, matchPause: false, room: 'flicker', lead: '#E02A2A', accent: '#F4E6C8', sound: 'stinger', haptic: 1 },
    major: { screen: 'full', durationMs: [5000, 9000], skipAfterMs: 2000, blocks: 'screen', gold: true, matchPause: true, room: 'dim', lead: '#E02A2A', accent: '#C9A24A', sound: 'fanfare', haptic: 3 }
  };
  // newBest (a stamp on its own stat cell, result screen) and rivalBeaten (result screen, after NEW BEST) take a slot in the queue so the coordinator (doc 143 step 4) can count them; they were stamps outside it before.
  // moment -> tier (doc 26; where Experience's draft disagrees, Director's table wins: a ton checkout is Medium, not Micro)
  const M = { visit100: 'micro', first140: 'micro', goodLeg: 'micro', streak3: 'micro', cashLevel: 'micro', flightDrop: 'micro', newBest: 'micro', consolation: 'micro',
    m180: 'medium', nineAttempt: 'medium', levelUp: 'medium', legFinal: 'medium', rivalBeaten: 'medium',
    promotion: 'major', trophy: 'major', championship: 'major', finalDouble: 'major', nineDart: 'major', milestoneLevel: 'major' };
  const asset = (name, scale) => DIR + name + (scale > 1 ? '@' + scale + 'x' : '') + '.png';
  const artOf = tier => { const o = {}; Object.keys(ART[tier]).forEach(k => { o[k] = { svg: DIR + ART[tier][k] + '.svg', png: asset(ART[tier][k], 1), png2: asset(ART[tier][k], 2), png3: asset(ART[tier][k], 3) }; }); return o; };
  function heliOn() { try { return /[?&]heli=1(&|$)/.test(location.search); } catch (e) { return false; } }   // Helicopter is off by default (old-style art); ?heli=1 restores
  function out(id, tier, o, ctx) {
    const t = T[tier], long = !!(o && o.longMs), ms = long ? o.longMs : (o && o.ms) || t.durationMs[1];
    const still = !!(ctx && ctx.reduced);   // reduced motion: a still card, same words, same reward information
    return { id, tier, beat: (o && o.beat) || id, art: artOf(tier), durationMs: still && tier !== 'micro' ? Math.min(ms, 2000) : ms, skipAfterMs: still && tier === 'medium' ? 0 : t.skipAfterMs, blocks: t.blocks, gold: t.gold, motion: !still, matchPause: t.matchPause, room: t.room, variant: (o && o.variant) || null }; }
  // ONLY these play facts can change an answer (ChatGPT review). Anything else in ctx (money, items, purchases, career level) is ignored.
  const CTX = ['first', 'roll', 'score', 'final', 'matchWin', 'lv', 'reduced'], IMPOSSIBLE = [159, 162, 163, 165, 166, 168, 169];
  const isInt = v => typeof v === 'number' && Number.isInteger(v);
  function forMoment(id, ctx) {
    const c = {}; if (ctx && typeof ctx === 'object') CTX.forEach(k => { if (k in ctx) c[k] = ctx[k]; });
    const s = c.score;
    if (id === 'm180') { const first = c.first !== false, heli = first && isInt(c.roll) && c.roll === 0 && heliOn();   // roll is an integer 0 to 4 drawn by the caller; 0 is the 1 in 5. Missing or bad = the normal animation   // later 180s in a match stay short (never punish a good player)
      return out(id, 'medium', { ms: first ? 2400 : 1000, variant: heli ? 'helicopter' : null }, c); }
    if (id === 'checkout') {
      if (!isInt(s) || s < 2 || s > 170 || IMPOSSIBLE.indexOf(s) >= 0) return null;   // not a real finish: no celebration
      if (c.final && c.matchWin) return out(id, 'major', { beat: 'finalDouble', ms: 6000 }, c);
      if (s === 170) return out(id, 'medium', { beat: 'bigFish', ms: 3500 }, c);   // its own beat, not a Major; the fish-scale glint is on the number only, not gold UI
      if (s >= 100) return out(id, 'medium', { beat: 'checkout100', ms: 2400 }, c);
      return out(id, 'micro', { beat: 'checkout', ms: 800 }, c); }
    if (id === 'level') { const L = c.lv; if (!isInt(L) || L < 1 || L > 100) return null; const ms = L % 5 === 0; return out(id, ms ? 'major' : 'medium', { beat: ms ? 'milestoneLevel' : 'levelUp', ms: ms ? 6000 : 2400 }, c); }
    if (id === 'championship') return out(id, 'major', { ms: 9000 }, c);
    if (id === 'promotion') return out(id, 'major', { ms: 5000 }, c);
    if (id === 'trophy') return out(id, 'major', { ms: 7000 }, c);
    if (id === 'nineDart') return out(id, 'major', { ms: 8000 }, c);
    const t = M[id]; if (!t) return null;
    return out(id, t, { ms: t === 'micro' ? 800 : t === 'medium' ? 2400 : 6000 }, c); }
  // Which beat wins when one throw triggers several (ChatGPT review). Same group = same throw; only the highest stays, the rest are dropped.
  const RANK = ['championship', 'nineDart', 'finalDouble', 'bigFish', 'checkout100', 'checkout'], rank = m => { const i = RANK.indexOf(m && m.beat); return i < 0 ? RANK.length : i; };
  // One celebration at a time. Two Majors never back to back: the second waits 3 s from when the first REALLY ended (endedAt if the caller has it, else the planned end).
  // Micro never blocks and never queues; max 2 toasts, a new one pushes the oldest off (no backlog). Same event id twice = one.
  function schedule(events) {
    const raw = (Array.isArray(events) ? events : []).filter(e => e && e.moment && e.moment.tier), seen = {}, best = {};
    raw.forEach(e => { if (e.group != null) { const k = String(e.group); if (!best[k] || rank(e.moment) < rank(best[k].moment)) best[k] = e; } });
    const list = [], res = [];
    raw.forEach(e => { if (e.id != null) { if (seen[e.id]) return; seen[e.id] = 1; } if (e.group != null && best[String(e.group)] !== e) { res.push({ moment: e.moment, startMs: null, endMs: null, dropped: true, why: 'outranked' }); return; } list.push(e); });
    list.sort((x, y) => (+x.at || 0) - (+y.at || 0));
    let free = 0, lastMajorEnd = -1e9; const toasts = [];
    list.forEach(e => { const at = +e.at || 0, m = e.moment;
      if (m.tier === 'micro') { const live = toasts.filter(t => t.endMs > at); if (live.length >= 2) { live.sort((p, q) => p.startMs - q.startMs)[0].endMs = at; live[0].evicted = true; } const r = { moment: m, startMs: at, endMs: at + m.durationMs }; toasts.push(r); res.push(r); return; }
      let start = Math.max(at, free); if (m.tier === 'major') start = Math.max(start, lastMajorEnd + 3000);
      const end = e.endedAt != null && +e.endedAt >= start ? +e.endedAt : start + m.durationMs, r = { moment: m, startMs: start, endMs: end }; free = end; if (m.tier === 'major') lastMajorEnd = end; res.push(r); });
    return res; }
  const FIELDS = Object.freeze(['id', 'tier', 'beat', 'art', 'durationMs', 'skipAfterMs', 'blocks', 'gold', 'motion', 'matchPause', 'room', 'variant']);
  const API = { TIERS: T, MOMENTS: M, ART, DIR, FIELDS, CTX, RANK, forMoment, schedule, asset };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; if (root) root.TOPS_RWTIERS = API;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
