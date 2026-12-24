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
  const BIG = { promo: 1, champ: 1, final: 1, semi: 1, rival1: 1, newtier: 1, palace: 1, story: 1, unsure: 1, guided: 1 };
  const STICKY = { rival1: 1, newtier: 1, palace: 1, story: 1, unsure: 1, guided: 1 };   /* first-time and one-off kinds: never worn down by the counter */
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
    if (c.unsure) return 'unsure';   /* a lookup failed or the data is malformed: fail to the existing behaviour */
    if (c.pairs || c.lesson) return 'guided';   /* a rule line the player must read, or a new player still being coached */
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
    const o = opts || {}, x = { mode: o.mode, practice: !!o.practice, money: !!o.money, local: !!o.local, online: !!o.online, drill: !!o.drill, resume: !!o.resume, intro: !!o.intro, pairs: !!o.pairs, lesson: false, tier: o.tier | 0, level: o.tier | 0, decider: !!o.decider, rival: !!o.rival, oppKey: o.oppKey || o.oppName || '', round: '', jump: false, boss: false, meetings: 0, unsure: false };
    if (o.mode !== 'career') return x;
    try {
      const c = career(); if (!c || typeof c !== 'object') { x.unsure = true; return x; }
      try { x.lesson = !save.lessonDone && (save.totThrows | 0) < 30; } catch (e) { x.lesson = true; }
      const k = c.circuit, lv = k && typeof k === 'object' ? k.live : null;
      if (o.circuit && !lv) x.unsure = true;   /* a circuit match with no live event: cannot tell the round */
      if (lv) {
        const E = root.TOPS_CIRCUIT, e = E && typeof E.eventOf === 'function' ? E.eventOf(lv.id) : null;
        if (!e || typeof e !== 'object' || !Array.isArray(lv.rounds) || !(lv.round >= 0) || typeof lv.rounds[lv.round] !== 'string') x.unsure = true;
        else { x.round = lv.rounds[lv.round]; x.jump = !!e.jump; if (e.level != null && isFinite(+e.level)) x.level = e.level | 0; }
      }
      x.boss = !!(c.run && c.next && c.next.boss && c.next.oppName === o.oppName);
      if (c.h2h != null && typeof c.h2h !== 'object') x.unsure = true;
      const h = c.h2h && c.h2h[o.oppName]; x.meetings = h ? (num(h.w) + num(h.l)) : 0;
      if (o.rival) x.meetings += num(c.rivalW) + num(c.rivalL);
    } catch (e) { x.unsure = true; }
    return x;
  }

  const fo = typeof fastIntroOK === 'function' ? fastIntroOK : null, bm0 = typeof beginMatch === 'function' ? beginMatch : null;
  if (!fo || !bm0) return;   /* not the game page: nothing to wrap */
  /* Nothing reads TOPS_FASTINTRO after beginMatch returns (only game4.js line "if(window.TOPS_FASTINTRO&&fastIntroOK(opts))" inside beginMatch, synchronously); the later waits read S.fastIntro. */
  /* S.fastIntro used to mean "a new player's first match" and tc/s4firstdart.js reads it that way (it removes that match's opening crowd cut and closes its card).
     TOPS_INTROLEN.shortened() says when the current match is short only because of this module, so match one stays the only match one (S itself is never written here). */
  let borrowed = false;
  fastIntroOK = function () { const own = fo.apply(this, arguments); if (!pending) return own; if (!own) borrowed = true; return true; };

  /* the card: one pending close per card element; the listeners exist only while a short card is up */
  let cardEl = null, cardAt = 0, cardTm = 0, armed = false;
  const closeCard = why => { try { if (root.TOPS_S4INTRO && TOPS_S4INTRO.active()) TOPS_S4INTRO.close(why); } catch (e) {} };
  const shown = el => { try { if (!el || !el.isConnected) return false; if (el.classList && el.classList.contains('out')) return false; if (typeof root.getComputedStyle === 'function') { const cs = getComputedStyle(el); if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false; } return true; } catch (e) { return false; } };
  /* a card that hosts something the player must acknowledge is never closed for them */
  const required = el => { try { return !!(el && (el.hasAttribute && (el.hasAttribute('data-required') || el.hasAttribute('data-ack')) || el.querySelector && el.querySelector('[data-required],[data-ack],.s4-ack,.req'))); } catch (e) { return true; } };
  const disarm = () => { clearTimeout(cardTm); cardTm = 0; cardEl = null; cardAt = 0; if (armed) { armed = false; try { window.removeEventListener('pointerdown', tap, true); window.removeEventListener('keydown', tap, true); } catch (e) {} } };
  function tap(ev) {
    /* returns at once, touching nothing, unless every condition holds; never preventDefault or stopPropagation (the card's own handler already owns the event) */
    try { const p = cur, el = cardEl; if (!p || p.len !== 'short' || !el || !cardAt || !live(p.S) || !shown(el) || required(el) || !root.TOPS_S4INTRO || !TOPS_S4INTRO.active()) return;
      if (!ev || (ev.type !== 'pointerdown' && !(ev.type === 'keydown' && /^(Space|Enter|Escape)$/.test(ev.code)))) return;
      const at = ev.timeStamp > 0 && ev.timeStamp < performance.now() + 50 ? ev.timeStamp : performance.now();
      if (at - cardAt < TAP_MS) return;
      disarm(); closeCard('introlen-tap'); } catch (e) {}
  }
  function onCard(el) {
    const p = cur; if (!p || p.len !== 'short' || !live(p.S) || required(el)) return;
    if (el === cardEl && cardTm) return;   /* a repeat notification for the same card */
    disarm(); cardEl = el; cardAt = performance.now(); const S0 = p.S;
    try { window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', tap, true); armed = true; } catch (e) {}
    cardTm = setTimeout(() => { try { const ok = cur === p && live(S0) && cardEl === el && el.isConnected && shown(el) && !required(el) && document.getElementById('s4Intro') === el; disarm(); if (ok) { LOG('introlen_auto', { kind: p.kind }); closeCard('introlen'); } } catch (e) {} }, CARD_MS);
  }
  /* the player's own walk-on: counted every time; a short match skips it once seen WALK_AUTO times, through its own handler */
  function onWalk(ov) {
    const p = cur, s = load(); store(Object.assign(s, { w: Math.min(999, s.w + 1) }));
    if (!p || !p.walkSkip || !live(p.S)) return; const S0 = p.S;
    p.walkTm = setTimeout(() => { try { if (cur === p && live(S0) && ov.isConnected && root.document.getElementById('tcWalk') === ov && typeof ov.onclick === 'function') { LOG('introlen_walkskip', { kind: p.kind }); ov.onclick.call(ov, { type: 'click', target: ov, currentTarget: ov, isTrusted: false, preventDefault() {}, stopPropagation() {} }); } } catch (e) {} }, WALK_SKIP_MS);
  }
  const clearAll = () => { disarm(); try { if (cur && cur.walkTm) clearTimeout(cur.walkTm); } catch (e) {} };

  beginMatch = function (opts) {
    clearAll(); cur = null; borrowed = false;
    let d = null, ctx = null, seen = null;
    try { ctx = ctxOf(opts); seen = load(); d = decide(ctx, seen); } catch (e) { d = null; }
    /* counted once the match has really begun: a start the game holds for a fresh page (v16: TOPS_RESET busy, the same call is made again on the new page) is not an intro anyone saw. Counting it
       made a first rival or a new venue read as 'seen' on the new page, so its long intro was cut short. */
    const count = () => { try { const R = root.TOPS_RESET; if (R && R.state && R.state().busy) return; if (d && d.kind) { const s = load(); store(Object.assign(bump(s, d.kind, ctx), { w: s.w })); } } catch (e) {} };
    if (!d || !d.len) { const r = bm0.apply(this, arguments); count(); return r; }
    const plan = { S: null, len: d.len, kind: d.kind, walkSkip: walkSkip(seen, d.len, ctx), walkTm: 0 };
    LOG('introlen_plan', { kind: d.kind, len: d.len, why: d.why, n: d.count });
    if (d.len === 'long') { const r = bm0.apply(this, arguments); count(); try { plan.S = S; cur = plan; } catch (e) {} return r; }
    const flag = root.TOPS_FASTINTRO; pending = true; root.TOPS_FASTINTRO = true;   /* the same switch FASTINTRO uses, whether or not ?fastintro=0 is set */
    try { return bm0.apply(this, arguments); }
    finally { pending = false; root.TOPS_FASTINTRO = flag; count(); try { plan.S = S; cur = plan; } catch (e) {} }
  };
  if (typeof showScreen === 'function') { const ss0 = showScreen; showScreen = function (id) { if (id) { try { clearAll(); } catch (e) {} } return ss0.apply(this, arguments); }; }

  function watch() {
    try { new MutationObserver(ms => { try { for (const m of ms) for (const n of m.addedNodes) { if (!n) continue; if (n.id === 's4Intro') onCard(n); else if (n.id === 'tcWalk') onWalk(n); } } catch (e) {} }).observe(document.body, { childList: true }); } catch (e) {}
  }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch, { once: true });
  root.TOPS_INTROLEN = Object.assign({ on: true, seen: load, shortened: () => borrowed, plan: () => cur && { len: cur.len, kind: cur.kind, walkSkip: cur.walkSkip } }, API);
})(typeof window !== 'undefined' ? window : this);
