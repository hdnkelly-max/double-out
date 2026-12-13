/* TOPS match intro length (Polish, backlog 23). DEFAULT ON, kill switch ?intro23=0 (kept for the tab in sessionStorage; ?intro23=1 turns it back on).
   Off = src: the module installs nothing (no wrap, no observer, no listener, no storage write) and every intro plays exactly as before.
   Presentation only: who wins, scoring, turn order, timers during play and the save are not touched. The long walk-on is never removed, this only decides when it plays.

   WHAT THE PLAYER WAITS ON TODAY. A match start has up to three waits: (1) the player's own 3D walk-on (tc/core.js, 6.5 s, once a session, tap to skip),
   (2) the S4 intro card (tc/s4intro.js: event, you v them, format, one fact; it holds until a tap that lands at 1.2 s or later), (3) the start delay (3.4 s) before the
   first turn. game4.js already has a short start for a brand-new player's first match (FASTINTRO: card 1.25 s, start 1.5 s); this module reuses that same switch.

   SHORT (routine): the same FASTINTRO start (card gone by 1.25 s, first turn at 1.5 s, held while the opponent figure loads, never later than 3.4 s), and the S4 card
     closes itself 1.3 s after it appears; ONE tap closes it from 0.25 s (a tap that began before the card cannot skip it). A player who has seen their own walk-on 3 times
     gets it skipped about 1 s in on a short match (never online, never a long match).
   LONG (big): nothing changes. Today's walk-on, card (taps count from 1.2 s) and start delay.
   Online matches and anything this module cannot classify are left alone (their start is agreed between two phones, so it is not shortened).

   WHICH MATCH GETS WHICH (decide(), pure, tested in node):
     practice, money, local night, plain friend (not career)      short, always
     career, opponent met before (not a first rival)              short ("repeat")
     career, group stage, or early career (level 0 or 1) league night   short
     career, a stranger at level 2+ that is none of the below ("standard")   long for its first 3 intros, then short
     BIG (long, until that kind has been seen 6 times, then short):  promotion (mini boss, decider), championship (a jump event's semi-final or final),
                final, semi-final
     BIG and never worn down: first meeting with a rival, first match at a venue tier, the Palace, the opening story match
   "Seen" is a counter in localStorage 'tops_introseen' (never the save): { k: {kind: n}, t: {level: n}, o: {opponent: n}, w: walk-ons seen }. */
(function (root) {
  'use strict';
  const KEY = 'tops_introseen', V = 1;
  const BIG_MAX = 6, STD_MAX = 3, WALK_AUTO = 3, CARD_MS = 1300, TAP_MS = 250, LONG_TAP_MS = 1200, WALK_SKIP_MS = 1000, CAP = 80;
  const BIG = { promo: 1, champ: 1, final: 1, semi: 1, rival1: 1, newtier: 1, palace: 1, story: 1 };
  const STICKY = { rival1: 1, newtier: 1, palace: 1, story: 1 };   /* first-time and one-off kinds: never worn down by the counter */
  const num = v => { v = +v; return isFinite(v) && v > 0 ? Math.floor(v) : 0; };

  /* pure: a seen record from whatever was stored (junk gives an empty record) */
  function parse(raw) {
    const e = { v: V, k: {}, t: {}, o: {}, w: 0 };
    try { const j = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!j || typeof j !== 'object') return e;
      ['k', 't', 'o'].forEach(f => { const s = j[f]; if (s && typeof s === 'object' && !Array.isArray(s)) Object.keys(s).slice(0, CAP).forEach(x => { const n = num(s[x]); if (n) e[f][x] = Math.min(999, n); }); });
      e.w = Math.min(999, num(j.w)); } catch (x) {}
    return e;
  }
  /* pure: the kind of a match. ctx = { mode, practice, money, local, online, drill, resume, intro, tier, level, round, jump, boss, decider, rival, oppKey, meetings }
     -> kind string, or null when the module must leave the match alone */
  function classify(ctx, seen) {
    const c = ctx || {}, s = seen || parse(null);
    if (!c.mode || c.resume || c.drill || c.online) return null;
    if (c.practice) return 'practice';
    if (c.money) return 'money';
    if (c.local) return 'local';
    if (c.mode !== 'career') return 'friend';
    const level = num(c.level != null ? c.level : c.tier), round = String(c.round || '');
    if (c.intro) return 'story';
    if (level >= 6) return 'palace';
    if (c.boss || c.decider) return 'promo';
    if (c.jump && (round === 'SF' || round === 'F')) return 'champ';
    if (round === 'F') return 'final';
    if (round === 'SF') return 'semi';
    const met = num(c.meetings) > 0 || !!(c.oppKey && s.o[c.oppKey]);
    if (c.rival && !met) return 'rival1';
    if (!s.t[level] && !(num(c.meetings) > 0)) return 'newtier';
    if (met) return 'repeat';
    if (round === 'G' || level <= 1) return 'league';
    return 'standard';
  }
  /* pure: short or long. -> { kind, len: 'short' | 'long' | null, big, count, why } (len null = leave the match alone) */
  function decide(ctx, seen) {
    const s = seen || parse(null), kind = classify(ctx, s);
    if (!kind) return { kind: null, len: null, big: false, count: 0, why: 'untouched' };
    const count = s.k[kind] || 0, big = !!BIG[kind];
    if (STICKY[kind]) return { kind, len: 'long', big, count, why: 'first-time or one-off' };
    if (big) return count >= BIG_MAX ? { kind, len: 'short', big, count, why: 'seen ' + count + ' times' } : { kind, len: 'long', big, count, why: 'big match' };
    if (kind === 'standard') return count >= STD_MAX ? { kind, len: 'short', big, count, why: 'seen ' + count + ' times' } : { kind, len: 'long', big, count, why: 'new stranger, first intros' };
    return { kind, len: 'short', big, count, why: 'routine' };
  }
  /* pure: the record after one intro of this kind. Keeps the oldest-first trim bounded */
  function bump(seen, kind, ctx) {
    const s = parse(seen), c = ctx || {}; if (!kind) return s;
    const add = (o, k) => { if (k == null || k === '') return; k = String(k).slice(0, 40); if (!(k in o) && Object.keys(o).length >= CAP) delete o[Object.keys(o)[0]]; o[k] = Math.min(999, (o[k] || 0) + 1); };
    add(s.k, kind); add(s.t, num(c.level != null ? c.level : c.tier)); if (c.oppKey) add(s.o, c.oppKey);
    return s;
  }
  /* pure: should a short match skip the player's own walk-on? (they have seen it WALK_AUTO times or more) */
  function walkSkip(seen, len, ctx) { const s = seen || parse(null); return len === 'short' && !(ctx && ctx.online) && s.w >= WALK_AUTO; }
  /* pure: the skip contract. How soon after the card appears a single tap closes it, and when it closes by itself (0 = waits for the tap) */
  function skip(len) { return len === 'short' ? { tapMs: TAP_MS, autoMs: CARD_MS } : { tapMs: LONG_TAP_MS, autoMs: 0 }; }

  const API = { KEY, BIG_MAX, STD_MAX, WALK_AUTO, CARD_MS, TAP_MS, LONG_TAP_MS, WALK_SKIP_MS, BIG, STICKY, parse, classify, decide, bump, walkSkip, skip };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (typeof window === 'undefined' || !root.document) return;
  if (root.TOPS_INTROLEN) return;

  const readFlag = () => { try { const q = new URLSearchParams(location.search).get('intro23'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_intro23', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_intro23'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return true; };
  if (!readFlag()) { root.TOPS_INTROLEN = { on: false }; return; }

  const LOG = (e, d) => { try { root.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const load = () => { try { return parse(localStorage.getItem(KEY)); } catch (e) { return parse(null); } };
  const store = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  let pending = false;   /* true only inside the synchronous beginMatch call of a short match */
  let cur = null;        /* the current match's plan: { S, len, kind, walkSkip } */
  const live = S0 => { try { return typeof S !== 'undefined' && !!S && S === S0 && !S.done; } catch (e) { return false; } };

  /* the live context, read from the game's own state before beginMatch builds S (S.s3 is set after it, so the round comes from the circuit) */
  function ctxOf(opts) {
    const o = opts || {}, x = { mode: o.mode, practice: !!o.practice, money: !!o.money, local: !!o.local, online: !!o.online, drill: !!o.drill, resume: !!o.resume, intro: !!o.intro, tier: o.tier | 0, level: o.tier | 0, decider: !!o.decider, rival: !!o.rival, oppKey: o.oppKey || o.oppName || '', round: '', jump: false, boss: false, meetings: 0 };
    try { const c = career(); if (c && o.mode === 'career') {
      const k = c.circuit, lv = k && k.live;
      if (o.circuit && lv && root.TOPS_CIRCUIT) { const e = TOPS_CIRCUIT.eventOf(lv.id); x.round = (lv.rounds && lv.rounds[lv.round]) || ''; x.jump = !!(e && e.jump); if (e && e.level != null) x.level = e.level | 0; }
      x.boss = !!(c.run && c.next && c.next.boss && c.next.oppName === o.oppName);
      const h = c.h2h && c.h2h[o.oppName]; x.meetings = h ? (num(h.w) + num(h.l)) : 0;
      if (o.rival) x.meetings += num(c.rivalW) + num(c.rivalL);
    } } catch (e) {}
    return x;
  }

  const fo = typeof fastIntroOK === 'function' ? fastIntroOK : null, bm0 = typeof beginMatch === 'function' ? beginMatch : null;
  if (!fo || !bm0) return;   /* not the game page: nothing to wrap */
  fastIntroOK = function () { if (pending) return true; return fo.apply(this, arguments); };
  beginMatch = function (opts) {
    let d = null, ctx = null, seen = null;
    try { ctx = ctxOf(opts); seen = load(); d = decide(ctx, seen); if (d.kind) store(Object.assign(bump(seen, d.kind, ctx), { w: seen.w })); } catch (e) { d = null; }
    cur = null;
    if (!d || !d.len) return bm0.apply(this, arguments);
    const plan = { S: null, len: d.len, kind: d.kind, walkSkip: walkSkip(seen, d.len, ctx) };
    LOG('introlen_plan', { kind: d.kind, len: d.len, why: d.why, n: d.count });
    if (d.len === 'long') { const r = bm0.apply(this, arguments); try { plan.S = S; cur = plan; } catch (e) {} return r; }
    const flag = root.TOPS_FASTINTRO; pending = true; root.TOPS_FASTINTRO = true;   /* the same switch FASTINTRO uses, whether or not ?fastintro=0 is set */
    try { return bm0.apply(this, arguments); }
    finally { pending = false; root.TOPS_FASTINTRO = flag; try { plan.S = S; cur = plan; } catch (e) {} }
  };

  /* the S4 intro card: a short match closes it by itself and takes one early tap; a long match is left to tc/s4intro.js */
  let cardAt = 0, cardTm = 0;
  const closeCard = why => { try { if (root.TOPS_S4INTRO && TOPS_S4INTRO.active()) TOPS_S4INTRO.close(why); } catch (e) {} };
  function onCard() {
    const p = cur; if (!p || p.len !== 'short' || !live(p.S)) return;
    cardAt = performance.now(); clearTimeout(cardTm); const my = cardAt;
    cardTm = setTimeout(() => { if (cardAt === my && live(p.S)) { LOG('introlen_auto', { kind: p.kind }); closeCard('introlen'); } }, CARD_MS);
  }
  /* the player's own walk-on: counted every time; a short match skips it once seen WALK_AUTO times (the same tap its own "Tap to skip" takes) */
  function onWalk(ov) {
    const p = cur, s = load(); store(Object.assign(s, { w: Math.min(999, s.w + 1) }));
    if (!p || !p.walkSkip || !live(p.S)) return;
    setTimeout(() => { try { if (ov.isConnected && live(p.S) && typeof ov.onclick === 'function') { LOG('introlen_walkskip', { kind: p.kind }); ov.onclick(); } } catch (e) {} }, WALK_SKIP_MS);
  }
  const tap = ev => {
    try { const p = cur; if (!p || p.len !== 'short' || !cardAt || !live(p.S) || !root.TOPS_S4INTRO || !TOPS_S4INTRO.active()) return;
      if (ev.type !== 'pointerdown' && !(ev.type === 'keydown' && /^(Space|Enter|Escape)$/.test(ev.code))) return;
      const at = ev.timeStamp > 0 && ev.timeStamp < performance.now() + 50 ? ev.timeStamp : performance.now();
      if (at - cardAt >= TAP_MS) { clearTimeout(cardTm); cardAt = 0; closeCard('introlen-tap'); } } catch (e) {}
  };
  function watch() {
    try { new MutationObserver(ms => { try { for (const m of ms) for (const n of m.addedNodes) { if (!n) continue; if (n.id === 's4Intro') onCard(); else if (n.id === 'tcWalk') onWalk(n); } } catch (e) {} }).observe(document.body, { childList: true }); } catch (e) {}
    try { window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', tap, true); } catch (e) {}
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch, { once: true });
  root.TOPS_INTROLEN = Object.assign({ on: true, seen: load, plan: () => cur && { len: cur.len, kind: cur.kind, walkSkip: cur.walkSkip } }, API);
})(typeof window !== 'undefined' ? window : this);
