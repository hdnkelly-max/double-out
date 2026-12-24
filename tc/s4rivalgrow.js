/* TOPS S4 · THE RIVAL WHO GROWS WITH YOU (Career: data, save field, rules). Hayden's feature 1, doc 112/113.
   Pure functions (Node-testable, no DOM, no randomness) + a small page glue behind ?s4=1. Nothing here touches a draw, a calendar or a throw.

   WHAT IT IS: one named opponent (the rival) that the game keeps for you. He is named after a CLOSE match, he keeps the head-to-head and
   the last checkout you hit on him, he follows you up a level when you go up, and he steps aside after you have beaten him three times in a row.
   Everything he "remembers" is read from your own match log (k.mlog, tc/living.js). It is a small save field, circuit.rival (about 300 bytes).

   IDENTITY ONLY (the rule that keeps the game fair):
     - opponent averages are fixed by Circuit.oppAvg(level, round, rounds, field). This file has no average anywhere: it never reads one to
       decide anything and never returns one. nameFor() returns a NAME for a round whose average the Circuit has already set.
     - the rival can stand in for ONE knockout round of an event (never round one, never a group game), about half of events, and only when
       he is not already coming up in that event. Same event + week = same answer on a reload.
     - no words are put in anyone's mouth: opponents can carry real players' names, so the rival's lines are third-person captions from the
       game (a score, a count, a checkout you hit), never a quote from him.

   SAVE FIELD  circuit.rival = { v:1, cur: R|null, hist: [{id,lvl,w,l}] (6 kept) }
     R = { id, lvl, up, since:{wk,ev,rd}, w, l, n, run, dw, co:{v,wk}|null, last:{won,wk,ev,lg}|null, cap }
         w/l  your wins and losses against him (from the log up to the naming, then every meeting)
         run  your current winning run against him; dw your wins that went to the last leg or set; co the biggest checkout you hit in your latest
         meeting where you hit one; last the latest meeting; up how many levels he has followed you; cap the last caption used (no repeat)
   Old saves have no field: everything here treats null as "no rival yet". Nothing writes on load: update() is called after a match (a persist
   already happens there), view()/intro()/nameFor() only read. */
(function (root) {
  'use strict';
  const VER = 1, HIST_MAX = 6, RETIRE_RUN = 3, APPEAR_PCT = 70;   // S5: 50 -> 70, and half the time in the first round he can be in: at 50 % and any round you met him about once in six events
  const H2H = { x01: 1, sets: 1, legs: 1, cricket: 1 };
  const LEVEL_NAME = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const int = (x, lo, hi, d) => { x = Math.round(+x); return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  const str = (x, n) => typeof x === 'string' ? x.slice(0, n || 40) : '';
  const isH2H = l => !!l && !!l.opp && l.opp !== 'Killer night' && !!H2H[l.fmt || 'x01'] && !/ & /.test(l.opp);
  // a close one: the winner took it by a single leg (or set) in a match that went past one leg
  const decider = l => l.sets ? Math.max(l.sets[0], l.sets[1]) > 1 && Math.abs(l.sets[0] - l.sets[1]) === 1
    : !!l.lg && Math.max(l.lg[0], l.lg[1]) > 1 && Math.abs(l.lg[0] - l.lg[1]) === 1;
  const BIG_RD = { F: 1, SF: 1, QF: 1 };

  /* ---------- the save field ---------- */
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const c = raw.cur && typeof raw.cur === 'object' ? raw.cur : null; let cur = null;
    if (c && str(c.id)) {
      const s = c.since && typeof c.since === 'object' ? c.since : {}, co = c.co && typeof c.co === 'object' && +c.co.v > 0 ? { v: int(c.co.v, 1, 170, 0), wk: int(c.co.wk, 0, 9999, 0) } : null;
      const la = c.last && typeof c.last === 'object' && Array.isArray(c.last.lg) ? { won: c.last.won ? 1 : 0, wk: int(c.last.wk, 0, 9999, 0), ev: str(c.last.ev, 24), lg: [int(c.last.lg[0], 0, 99, 0), int(c.last.lg[1], 0, 99, 0)] } : null;
      cur = { id: str(c.id), lvl: int(c.lvl, 0, 6, 0), up: int(c.up, 0, 6, 0), since: { wk: int(s.wk, 0, 9999, 0), ev: str(s.ev, 24), rd: str(s.rd, 6) },
        w: int(c.w, 0, 999, 0), l: int(c.l, 0, 999, 0), n: int(c.n, 0, 999, 0), run: int(c.run, 0, 999, 0), dw: int(c.dw, 0, 999, 0), co, last: la, cap: int(c.cap, -1, 99, -1) };
    }
    const hist = (Array.isArray(raw.hist) ? raw.hist : []).filter(h => h && str(h.id)).slice(-HIST_MAX)
      .map(h => ({ id: str(h.id), lvl: int(h.lvl, 0, 6, 0), w: int(h.w, 0, 999, 0), l: int(h.l, 0, 999, 0) }));
    return { v: VER, cur, hist };
  }
  // every meeting with one opponent in the log (head-to-heads only), oldest first
  const meetings = (log, id) => (log || []).filter(l => isH2H(l) && l.opp === id);
  function fromLog(log, id) {
    const ms = meetings(log, id); let run = 0, dw = 0, co = null, last = null;
    ms.forEach(l => { if (l.won) { run++; if (decider(l)) dw++; } else run = 0; if (l.hc > 0) co = { v: l.hc | 0, wk: l.wk | 0 }; last = { won: l.won ? 1 : 0, wk: l.wk | 0, ev: String(l.ev || '').slice(0, 24), lg: [l.lg[0] | 0, l.lg[1] | 0] }; });
    return { w: ms.filter(l => l.won).length, l: ms.filter(l => !l.won).length, n: ms.length, run, dw, co, last };
  }

  /* ---------- naming, remembering, stepping aside ---------- */
  // the rule for naming: a close match, in a quarter-final or later or against someone you have met before. One rival at a time, one per level.
  function qualifies(k, line) {
    if (!isH2H(line) || !decider(line)) return false;
    const met = meetings(k.mlog, line.opp).length > 1;   // the log already holds this line, so more than one means you had met before
    return !!BIG_RD[line.rd] || met;
  }
  // after a match: line is the match-log line just written (tc/living.js logMatch). Returns { kind: 'named'|'met'|'retired'|null, rival } and sets k.rival.
  function update(k, line) {
    if (!k || !isH2H(line)) return { kind: null, rival: view(k) };
    const f = normalize(k.rival) || { v: VER, cur: null, hist: [] }; let kind = null;
    const R = f.cur;
    if (R && R.id === line.opp) {
      R.n++; if (line.won) { R.w++; R.run++; if (decider(line)) R.dw++; } else { R.l++; R.run = 0; }
      if (line.hc > 0) R.co = { v: line.hc | 0, wk: line.wk | 0 };
      R.last = { won: line.won ? 1 : 0, wk: line.wk | 0, ev: String(line.ev || '').slice(0, 24), lg: [line.lg[0] | 0, line.lg[1] | 0] };
      if (R.lvl < (k.level | 0)) { R.up += (k.level | 0) - R.lvl; R.lvl = k.level | 0; }
      kind = 'met';
      if (R.run >= RETIRE_RUN) { f.hist = f.hist.concat({ id: R.id, lvl: R.lvl, w: R.w, l: R.l }).slice(-HIST_MAX); f.cur = null; kind = 'retired'; }
    } else if (!R && qualifies(k, line) && !f.hist.some(h => h.lvl === (line.lvl | 0) || h.id === line.opp)) {   // one per level, and a rival you have seen off does not come back
      const a = fromLog(k.mlog, line.opp);
      f.cur = { id: str(line.opp), lvl: line.lvl | 0, up: 0, since: { wk: line.wk | 0, ev: String(line.ev || '').slice(0, 24), rd: String(line.rd || '').slice(0, 6) },
        w: a.w, l: a.l, n: a.n, run: a.run, dw: a.dw, co: a.co, last: a.last, cap: -1 };
      kind = 'named';
    } else if (R && R.lvl < (k.level | 0)) { R.up += (k.level | 0) - R.lvl; R.lvl = k.level | 0; }   // he follows you up even on a match against someone else
    k.rival = f; return { kind, rival: f.cur };
  }

  /* ---------- reading (never writes) ---------- */
  // the rival as the screens should show him now: his level is never behind yours
  function view(k) {
    const f = k && normalize(k.rival); if (!f || !f.cur) return null; const R = JSON.parse(JSON.stringify(f.cur)), lv = Math.max(R.lvl, (k.level | 0));
    if (lv > R.lvl) { R.up += lv - R.lvl; R.lvl = lv; } R.levelName = LEVEL_NAME[R.lvl] || ''; R.tag = tag(R); return R;
  }
  // the tag the circuit gives you, from your own record against him (a label from the game, not words from him)
  function tag(R) {
    if (!R) return '';
    if (R.co && R.co.v >= 100) return 'Mr ' + R.co.v;
    if (R.dw >= 2) return 'Last Leg';
    if (R.w - R.l >= 2) return 'The Boss';
    if (R.l - R.w >= 2) return 'Challenger';
    return 'Even Stevens';
  }
  const lead = R => R.w > R.l ? 'you lead' : R.w < R.l ? 'he leads' : 'level';
  // the match intro: "Rival: Hone Rata, 2 to 1" with who leads, and one memory line from your own log
  function intro(k) {
    const R = view(k); if (!R) return null;
    const memo = R.co ? `Your ${R.co.v} against them still stands.` : R.last ? `${R.last.won ? 'You won' : 'They won'} last time, ${R.last.lg[0]} to ${R.last.lg[1]}.` : '';
    return { id: R.id, line: `Rival: ${R.id}, ${R.w} to ${R.l}`, lead: lead(R), w: R.w, l: R.l, tag: R.tag, level: R.lvl, levelName: R.levelName, up: R.up, memo, run: R.run };
  }
  // text captions for the walk-on strip: third person, from the game. Several per case, none twice in a row (pick() remembers the last in R.cap).
  const CAP = {
    won: ['{id} has not forgotten the last one.', 'The last one went your way. {id} will want it back.', '{id} is back for another go.', 'You have the edge, {id} knows it.'],
    lost: ['{id} took the last one. Time to even it up.', 'You owe {id} one.', '{id} fancies another go.', 'Last time went {id}’s way.'],
    co: ['{id} has a long memory for that {co}.', 'That {co} you hit is still the one to beat.', 'Your {co} is the shot {id} has not shaken.', 'It all goes back to that {co}.'],
    first: ['Your rivalry with {id} starts here.', '{id} is the name to beat at this level.', 'The circuit has put you and {id} together again.', 'Same two names on the board.'] };
  function caption(k) {
    const R = view(k); if (!R) return null;
    const key = R.co && (R.n % 3 === 0) ? 'co' : !R.last ? 'first' : R.last.won ? 'won' : 'lost', pool = CAP[key];
    let i = hash(R.id + '|' + R.n + '|' + key) % pool.length; if (i === R.cap) i = (i + 1) % pool.length;
    return { text: pool[i].replace('{id}', R.id).replace('{co}', R.co ? R.co.v : ''), key, i };
  }
  // call after showing a caption to record its index (no repeat). Returns true if it changed anything (the caller persists with its next write).
  function used(k, i) { const f = normalize(k && k.rival); if (!f || !f.cur || f.cur.cap === i) return false; f.cur.cap = i; k.rival = f; return true; }

  /* ---------- placement: a name for a round, never an average ----------
     ctx = { id: event id, week, level: the event's level, round: index in the event's rounds, rounds: [codes], def: the name the field gives this round,
             others: [the names the field gives the event's other rounds] (Engine builds it from the same seeded shuffle, so it is stable) }
     Returns a name. The Circuit has already set this round's average from (level, round, rounds); this changes the face and the name only. */
  function nameFor(k, ctx) {
    const def = ctx && ctx.def, R = view(k);
    if (!R || !ctx || !Array.isArray(ctx.rounds)) return def;
    if ((ctx.level | 0) !== R.lvl) return def;                                   // only at your level
    if ((ctx.others || []).indexOf(R.id) >= 0 || def === R.id) return def;        // he is already in this event: leave the draw as it is
    const cand = []; ctx.rounds.forEach((r, i) => { if (r !== 'G' && i >= 1) cand.push(i); });
    if (!cand.length) return def;
    const seed = R.id + '|' + ctx.id + '|' + (ctx.week | 0);
    if (hash(seed + '|on') % 100 >= APPEAR_PCT) return def;
    const at = hash(seed + '|near') % 100 < 50 ? cand[0] : cand[hash(seed + '|rd') % cand.length];
    return at === (ctx.round | 0) ? R.id : def;
  }

  const API = { VER, normalize, update, view, intro, caption, used, tag, nameFor, qualifies, fromLog, decider, isH2H, APPEAR_PCT, RETIRE_RUN, HIST_MAX };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- page glue (?s4=1 only) ----------
     One hook: after Living has logged the match (tc/living.js wraps careerAfterMatch first), take the newest log line and update the rival.
     The save is written by Living's own persist() in the same callback chain; this adds one more persist only if the rival changed. */
  if (!root.TOPS_S4FLAG) { root.TOPS_S4RIVALG = { off: true }; return; }
  const k0 = () => { try { const c = career(); return c && c.circuit ? c.circuit : null; } catch (e) { return null; } };
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    const k = k0(), n0 = k && k.mlog ? k.mlog.length : 0, tail0 = n0 ? k.mlog[n0 - 1] : null;
    const r = _cam.apply(this, arguments);
    try { const kk = k0(), n1 = kk && kk.mlog ? kk.mlog.length : 0, line = n1 ? kk.mlog[n1 - 1] : null;
      if (kk && line && (n1 !== n0 || line !== tail0)) { const u = update(kk, line); if (u.kind) { try { persist(); } catch (e) {} try { window.dispatchEvent(new CustomEvent('tops:rival', { detail: u })); } catch (e) {} } } } catch (e) { console.warn('rival', e); }
    return r; }; }
  root.TOPS_S4RIVALG = Object.assign({}, API, { get: () => view(k0()), intro: () => intro(k0()), caption: () => caption(k0()), used: i => used(k0(), i), nameFor: ctx => nameFor(k0(), ctx) });
})(typeof window !== 'undefined' ? window : globalThis);
