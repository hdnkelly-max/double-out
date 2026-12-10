/* S4 WIN-MOMENT EVENTS + DEBRIEF DATA (Engine, doc 154 M9 and L5; no UI, no save change, read-only wrappers).
   Experience listens; nothing here draws anything. Everything is S4 only (window.TOPS_S4FLAG) and every wrapper is try/catch: a failure here never stops a match.

   EVENTS (window CustomEvents; detail always has seq (1,2,3 ...) and at (ms). A page that loads late can replay with TOPS_EVENTS.recent()):
     tops-levelup     { from, to, levels:[n..], rewards:[{lv,k,n,v}], milestone:bool, milestoneLevels:[n..] }   the player's XP level rose (every 5th level is a milestone)
     tops-trophy      { id, name, level, levelName, fin:'W', prize, first:bool }                              a Circuit event was WON (the cabinet gets it too)
     tops-milestone   { kind, ... }                                                                           kind 'level' {level}, 'promotion' {to,name,msg,grant}, 'champion', 'first-title'
     (tops-retainer-paid { amount, sponsor, week, level, total } is fired by tc/s3.js, only with ?spret=1)
   Typical order for one big win: tops-trophy, tops-milestone(first-title), tops-milestone(promotion), tops-levelup (the XP is paid with the match).

   DEBRIEF (TOPS_DEBRIEF.data() -> one plain object, a copy, safe to keep): per-dart coordinates, double hit rate and the insight inputs, so the UI never reads S, S.log or player objects.
     { ok, final, won, mode, bestOf, tier, venue, me:{name, avg3, first9, darts, t180, tons, busts, bestVisit, highFinish, legs}, opp:{name, avg3, legs},
       darts:[{ i, leg, visit, dart, aim:'T20', ax, ay, x, y, errMm, hit, score, before, bust, dblTry, dblHit, trebTry, trebHit, relMs, timing, nerves }],
       summary:{ darts, doubles:{att,hit,pct,byTarget:{D16:{att,hit}}}, trebles:{att,hit,pct}, checkout:{att,hit,pct}, timing:{perfect,early,late,none}, avgErrMm, bias:{dx,dy},
                 misses:{left,right,high,low}, nervesAvg, nervesMax, busts },
       insightInputs:{ worstDouble:{target,att,hit}|null, bestDouble, biasWord:'left'|'right'|'high'|'low'|null, lateShare, earlyShare, avgErrMm, doublePct, treblePct, nervesAvg } }
   Units: board millimetres, y up is -y (the 20 is at y < 0); relMs is the release error in ms (+ late); errMm is the distance from the aim point.
   TOPS_DEBRIEF.data() reads the live match if there is one, else the snapshot taken when the last match ended. Never throws: { ok:false } when there is nothing. */
(function () {
  'use strict';
  const root = window;
  const on = () => !!root.TOPS_S4FLAG;
  const dev = e => { try { if (root.TOPS_DEV || /[?&]dev=1/.test(location.search)) console.warn('s4events', e); } catch (x) {} };
  const QUIET_MS = 350; /* contract for UI: tops-levelup arrives QUIET_MS after the last reward of a match; a reward more than QUIET_MS after the previous one is a new event (TOPS_EVENTS.levelQuietMs) */
  const RING = []; let seq = 0;
  function emit(name, detail) { if (!on()) return; const d = Object.assign({ seq: ++seq, at: Date.now() }, detail || {}); RING.push({ name, detail: d }); if (RING.length > 40) RING.shift(); try { root.dispatchEvent(new CustomEvent(name, { detail: d })); } catch (e) {} }
  root.TOPS_EVENTS = { levelQuietMs: QUIET_MS, names: ['tops-levelup', 'tops-trophy', 'tops-milestone', 'tops-retainer-paid'], recent: n => RING.slice(-(n || 40)).map(x => ({ name: x.name, detail: JSON.parse(JSON.stringify(x.detail)) })), last: name => { for (let i = RING.length - 1; i >= 0; i--) if (RING[i].name === name) return JSON.parse(JSON.stringify(RING[i].detail)); return null; }, _emit: emit };

  /* ---------- level up: gainLevels is private to the page, but it calls TOPS_LVREW.apply(r) once per level it grants; those calls inside one tick are one tops-levelup ---------- */
  let PEND = null, LVT = 0; /* the match XP and the achievement XP pay in separate calls a moment apart (15 to 17, then 17 to 18): one tops-levelup per burst, quiet for 350 ms */
  function flushLv(early) { clearTimeout(LVT); const q = PEND; PEND = null; if (!q || !q.length) return; try { const levels = Array.from(new Set(q.map(r => r.lv).filter(n => n > 0))).sort((a, b) => a - b), ms = levels.filter(l => l % 5 === 0);
    emit('tops-levelup', { from: Math.min.apply(null, levels) - 1, to: Math.max.apply(null, levels), levels, rewards: q.slice().sort((a, b) => a.lv - b.lv).map(r => ({ lv: r.lv, k: r.k, n: r.n == null ? '' : String(r.n), v: r.v == null ? null : r.v })), milestone: ms.length > 0, milestoneLevels: ms, flushed: early === true });
    ms.forEach(l => emit('tops-milestone', { kind: 'level', level: l })); } catch (e) {} }
  function hookLv() { const LR = root.TOPS_LVREW; if (!LR || LR.apply.__s4ev) return; const _a = LR.apply; LR.apply = function (r) { try { if (on() && r && r.lv > 0) { (PEND = PEND || []).push({ lv: r.lv, k: r.k, n: r.n, v: r.v }); clearTimeout(LVT); LVT = setTimeout(flushLv, QUIET_MS); } } catch (e) {} return _a.apply(this, arguments); }; LR.apply.__s4ev = 1; }
  hookLv(); root.addEventListener('DOMContentLoaded', hookLv); root.addEventListener('load', hookLv);

  /* ---------- trophy and promotion: from the Circuit result tc/s3.js already announces ---------- */
  let SEEN = '';
  root.addEventListener('tops:s3', ev => { try { if (!on()) return; const r = ev && ev.detail; if (!r || !r.done) return; { const k0 = career() && career().circuit, key = (k0 && k0.history ? k0.history.length : 0) + ':' + (S && S.s3 ? S.s3.id : ''); if (key === SEEN) return; SEEN = key; } const C = root.TOPS_CIRCUIT, id = S && S.s3 && S.s3.id, e = C && id ? C.eventOf(id) : null; if (!e) return;
    const lvName = (C.LEVELS[e.level] || {}).n || ''; const k = career() && career().circuit;
    if (r.fin === 'W') { const first = !!k && (k.history || []).filter(h => h && h.fin === 'W').length === 1;
      emit('tops-trophy', { id: e.id, name: e.n, level: e.level, levelName: lvName, fin: 'W', prize: r.prize || 0, first }); if (first) emit('tops-milestone', { kind: 'first-title', id: e.id, name: e.n }); }
    if (r.up && r.up.champion) emit('tops-milestone', { kind: 'champion', msg: r.up.msg || '' });
    else if (r.up && r.up.to > e.level) emit('tops-milestone', { kind: 'promotion', to: r.up.to, name: r.up.n || '', msg: r.up.msg || '', grant: r.up.grant || 0 }); } catch (x) { dev(x); } });

  /* ---------- debrief recorder: wraps land() read-only; one record per human dart in S.dbf ---------- */
  const r1 = n => Math.round(n * 10) / 10;
  if (typeof land === 'function' && !land.__s4ev) {
    const _l = land;
    land = function (x, y, far) { let pre = null;
      try { if (on() && S && !S.bull && !far && S.cur === 0 && S.p && S.p[0] && S.p[S.cur] === S.p[0] && !S.p[0].ai && !S.mateTurn && !S.online && !S.mp && S.aim) { const t = scoreAt(S.aim.x, S.aim.y), me = S.p[0];
        pre = { leg: (typeof legsPlayed === 'function' ? legsPlayed() : 0) + 1, dart: S.dart | 0, aim: t.label, ax: S.aim.x, ay: S.aim.y, dblTry: !!t.dbl, trebTry: t.m === 3, before: me.score, relMs: typeof S.relMs === 'number' ? S.relMs : null, timing: S.lastTiming || null, ln: S.log ? S.log.length : 0 }; } } catch (e) { pre = null; }
      const r = _l.apply(this, arguments);
      try { if (pre) { const last = S.log && S.log.length > pre.ln ? S.log[S.log.length - 1] : null, hit = last ? last.hit : scoreAt(x, y).label, isD = /^D\d|^BULL$/.test(hit), isT = /^T\d/.test(hit);
        const rec = { i: (S.dbf = S.dbf || []).length, leg: pre.leg, dart: pre.dart, aim: pre.aim, ax: r1(pre.ax), ay: r1(pre.ay), x: r1(x), y: r1(y), errMm: r1(Math.hypot(x - pre.ax, y - pre.ay)), hit, score: last ? last.score : 0, before: pre.before, bust: !!(last && last.score > 0 && S.p[0].score === pre.before), dblTry: pre.dblTry, dblHit: pre.dblTry && isD, trebTry: pre.trebTry, trebHit: pre.trebTry && isT, relMs: pre.relMs == null ? null : r1(pre.relMs), timing: pre.timing, nerves: last ? last.nerves : null };
        S.dbf.push(rec); } } catch (e) {}
      return r; };
    land.__s4ev = 1; try { window.land = land; } catch (e) {} }

  const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
  function build(s) {
    if (!s || !s.p || !s.p[0]) return { ok: false };
    const me = s.p[0], op = s.p[1] || {}, D = (s.dbf || []).map(d => Object.assign({}, d));
    const avg3 = p => p && p.darts ? r1(p.pts / p.darts * 3) : 0, f9 = p => p && p.f9darts ? r1(p.f9pts / p.f9darts * 3) : 0;
    const by = {}; let dA = 0, dH = 0, tA = 0, tH = 0, ex = 0, dx = 0, dy = 0, n = 0, nv = 0, nvN = 0, nvMax = 0; const tm = { perfect: 0, early: 0, late: 0, none: 0 }, ms = { left: 0, right: 0, high: 0, low: 0 };
    D.forEach(d => { if (d.dblTry) { dA++; if (d.dblHit) dH++; const b = by[d.aim] = by[d.aim] || { att: 0, hit: 0 }; b.att++; if (d.dblHit) b.hit++; } if (d.trebTry) { tA++; if (d.trebHit) tH++; }
      ex += d.errMm; dx += d.x - d.ax; dy += d.y - d.ay; n++; if (d.nerves != null) { nv += d.nerves; nvN++; nvMax = Math.max(nvMax, d.nerves); }
      if (d.timing === 'Perfect') tm.perfect++; else if (d.timing === 'Flush') tm.none++; else if (d.timing === 'Held' || /^Late|late$/.test(d.timing || '')) tm.late++; else if (/Early|early$/.test(d.timing || '')) tm.early++; else tm.none++;
      const ddx = d.x - d.ax, ddy = d.y - d.ay; if (Math.hypot(ddx, ddy) > 8) { if (Math.abs(ddx) >= Math.abs(ddy)) ms[ddx < 0 ? 'left' : 'right']++; else ms[ddy < 0 ? 'high' : 'low']++; } });
    const bias = { dx: n ? r1(dx / n) : 0, dy: n ? r1(dy / n) : 0 };
    const biasWord = n >= 6 && Math.hypot(bias.dx, bias.dy) >= 4 ? (Math.abs(bias.dx) >= Math.abs(bias.dy) ? (bias.dx < 0 ? 'left' : 'right') : (bias.dy < 0 ? 'high' : 'low')) : null;
    const dt = Object.entries(by).filter(([, v]) => v.att >= 2).map(([k, v]) => ({ target: k, att: v.att, hit: v.hit, pct: v.hit / v.att })); dt.sort((a, b) => a.pct - b.pct || b.att - a.att);
    const lateN = tm.late, earlyN = tm.early, tn = tm.perfect + tm.late + tm.early + tm.none;
    const co = me.coAtt ? { att: me.coAtt, hit: me.coHit, pct: pct(me.coHit, me.coAtt) } : { att: 0, hit: 0, pct: null };
    const summary = { darts: n, doubles: { att: dA, hit: dH, pct: pct(dH, dA), byTarget: by }, trebles: { att: tA, hit: tH, pct: pct(tH, tA) }, checkout: co, timing: tm, avgErrMm: n ? r1(ex / n) : null, bias, misses: ms, nervesAvg: nvN ? r1(nv / nvN) : null, nervesMax: r1(nvMax), busts: me.busts | 0 };
    const out = { ok: true, final: !!s.done, won: !!s.won, mode: (typeof ui !== 'undefined' && ui && ui.mode) || null, bestOf: s.bestOf | 0, tier: s.tier && s.tier.n != null ? s.tier.n : null, venue: s.venue || (s.tier && s.tier.venue) || null,
      me: { name: me.disp || me.name, avg3: avg3(me), first9: f9(me), darts: me.darts | 0, t180: me.t180 | 0, tons: me.tons | 0, busts: me.busts | 0, bestVisit: me.bestVisit | 0, highFinish: me.hf | 0, legs: me.legs | 0 },
      opp: { name: op.disp || op.name || '', avg3: avg3(op), legs: op.legs | 0 }, darts: D, summary,
      insightInputs: { worstDouble: dt.length ? { target: dt[0].target, att: dt[0].att, hit: dt[0].hit } : null, bestDouble: dt.length ? (({ target, att, hit }) => ({ target, att, hit }))(dt[dt.length - 1]) : null, biasWord, lateShare: tn ? Math.round(100 * lateN / tn) / 100 : null, earlyShare: tn ? Math.round(100 * earlyN / tn) / 100 : null, avgErrMm: summary.avgErrMm, doublePct: summary.doubles.pct, treblePct: summary.trebles.pct, nervesAvg: summary.nervesAvg } };
    return JSON.parse(JSON.stringify(out)); }
  let LAST = null;
  if (typeof beginMatch === 'function' && !beginMatch.__s4ev) { const _b = beginMatch; beginMatch = function () { LAST = null; flushLv(true); return _b.apply(this, arguments); }; beginMatch.__s4ev = 1; try { window.beginMatch = beginMatch; } catch (e) {} }
  if (typeof endMatch === 'function' && !endMatch.__s4ev) { const _e = endMatch; endMatch = function () { const r = _e.apply(this, arguments); try { if (on()) LAST = build(S); } catch (e) {} return r; }; endMatch.__s4ev = 1; try { window.endMatch = endMatch; } catch (e) {} }
  root.TOPS_DEBRIEF = { data() { try { const live = typeof S !== 'undefined' && S && S.p ? build(S) : null; if (live && live.ok && (live.darts.length || !LAST)) return live; return LAST ? JSON.parse(JSON.stringify(LAST)) : { ok: false }; } catch (e) { return { ok: false }; } }, _build: build };
})();
