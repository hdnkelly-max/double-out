// Match intro length (tc/s4introlen.js, backlog 23), DEFAULT ON, kill switch ?intro23=0.
// node tests/s4-introlen.js [dir]      Pure node, no browser (about 35 s of real timers).
//  P  rules table: which match kinds get a short or a long intro, for every kind and boundary
//  C  counter logic: parse junk, bump, caps, "seen N times" turns big and standard intros short, first-time kinds never wear down
//  K  skippability contract: short = one tap from 0.25 s and closes by itself at 1.3 s; long = the old 1.2 s tap, no auto close
//  W  wiring in a fake page (vm): short matches reuse the FASTINTRO switch and restore it, long matches pass through untouched,
//     the card closes itself, an early tap does and a too-early one does not, the walk-on skip, online/resume/drill left alone,
//     the save and S are never written (both frozen), the counter lives in localStorage tops_introseen only
//  F  flag off (?intro23=0, held per tab, ?intro23=1 back on): nothing wrapped, nothing stored, no observer, no listener
//  S  source rules: no em dashes, no save writes, one storage key, build.js lists the module on one line
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const file = path.join(dir, 'tc/s4introlen.js'); const SRC = fs.readFileSync(file, 'utf8');
const M = require(file); const fail = [];
const ck = (c, m) => { if (!c) fail.push(m); };

// ---------- P: the rules table ----------
const base = { mode: 'career', tier: 2, level: 2, round: 'QF', jump: false, boss: false, decider: false, rival: false, oppKey: 'Gus', meetings: 0 };
const t0 = M.parse({ t: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 } });   // every tier already visited, nobody met
const dec = (c, s) => M.decide(Object.assign({}, base, c), s || t0);
const TABLE = [
  // [name, ctx, kind, len]
  ['practice', { mode: 'career', practice: true }, 'practice', 'short'],
  ['money match', { mode: 'career', money: true }, 'money', 'short'],
  ['local night', { mode: 'career', local: true }, 'local', 'short'],
  ['plain friend match', { mode: 'friend', tier: 0, level: 0 }, 'friend', 'short'],
  ['friend with a rival flag is still a friend match', { mode: 'friend', rival: true }, 'friend', 'short'],
  ['early career league night, group', { tier: 0, level: 0, round: 'G' }, 'league', 'short'],
  ['early career league night, QF at level 1', { tier: 1, level: 1, round: 'QF' }, 'league', 'short'],
  ['group stage at level 3', { tier: 3, level: 3, round: 'G' }, 'league', 'short'],
  ['repeat opponent (met before)', { meetings: 2 }, 'repeat', 'short'],
  ['repeat opponent seen in the counter', { oppKey: 'Moe' }, 'repeat', 'short', M.parse({ t: { 2: 1 }, o: { Moe: 1 } })],
  ['repeat rival', { rival: true, meetings: 3 }, 'repeat', 'short'],
  ['stranger at level 2, round of 16 (first intros)', { round: 'L16' }, 'standard', 'long'],
  ['semi-final', { round: 'SF' }, 'semi', 'long'],
  ['final', { round: 'F' }, 'final', 'long'],
  ['final at level 0 (the pub final is a final)', { tier: 0, level: 0, round: 'F' }, 'final', 'long'],
  ['promotion: mini boss', { boss: true }, 'promo', 'long'],
  ['promotion: decider', { decider: true }, 'promo', 'long'],
  ['promotion beats final', { boss: true, round: 'F' }, 'promo', 'long'],
  ['championship: jump event semi-final', { jump: true, round: 'SF' }, 'champ', 'long'],
  ['championship: jump event final', { jump: true, round: 'F' }, 'champ', 'long'],
  ['jump event early round is not a championship', { jump: true, round: 'QF', tier: 0, level: 0 }, 'league', 'short'],
  ['first time facing a rival', { rival: true }, 'rival1', 'long'],
  ['first rival at level 0', { rival: true, tier: 0, level: 0, round: 'G' }, 'rival1', 'long'],
  ['new venue tier (level 3 never seen)', { tier: 3, level: 3, round: 'QF' }, 'newtier', 'long', M.parse({ t: { 0: 2, 1: 3, 2: 4 } })],
  ['new venue tier beats league night', { tier: 1, level: 1, round: 'G' }, 'newtier', 'long', M.parse({ t: { 0: 9 } })],
  ['a tier seen before is not new', { tier: 3, level: 3, round: 'L16' }, 'standard', 'long', M.parse({ t: { 3: 1 } })],
  ['the Palace', { tier: 6, level: 6, round: 'QF' }, 'palace', 'long'],
  ['the opening story match', { intro: true, tier: 0, level: 0 }, 'story', 'long'],
];
for (const [name, c, kind, len, s] of TABLE) { const r = dec(c, s); ck(r.kind === kind && r.len === len, `P ${name}: wanted ${kind}/${len}, got ${r.kind}/${r.len}`); ck(r.big === !!M.BIG[kind], `P ${name}: big flag`); }
// left alone: online, resume, drill, no mode
for (const [name, c] of [['online', { online: true }], ['resume', { resume: true }], ['drill', { drill: true }], ['no mode', { mode: '' }]]) { const r = dec(c); ck(r.len === null && r.kind === null, `P ${name} must be left alone: ${JSON.stringify(r)}`); }
ck(M.decide(null, null).len === null, 'P decide(null) leaves the match alone');
ck(M.decide(undefined, undefined).kind === null, 'P decide(undefined) does not throw');
// the brief's four routine kinds are all short, its six big kinds all long
for (const k of ['practice', 'league', 'repeat', 'friend']) ck(TABLE.some(r => r[2] === k && r[3] === 'short'), 'P routine kind missing from the table: ' + k);
for (const k of ['final', 'promo', 'semi', 'champ', 'rival1', 'newtier']) ck(TABLE.some(r => r[2] === k && r[3] === 'long'), 'P big kind missing from the table: ' + k);

// ---------- C: counter logic ----------
ck(JSON.stringify(M.parse(null)) === JSON.stringify({ v: 1, k: {}, t: {}, o: {}, w: 0 }), 'C parse(null)');
for (const junk of ['', 'x', '{', '[]', '5', 'null', '{"k":5}', '{"k":{"final":"a"}}', '{"k":{"final":-3}}', '{"w":"zz"}', undefined, 12, []]) { let ok = true, r; try { r = M.parse(junk); } catch (e) { ok = false; } ck(ok && r && r.v === 1 && Object.keys(r.k).length === 0 && r.w === 0, 'C parse junk ' + JSON.stringify(junk)); }
{ const r = M.parse('{"k":{"final":4,"semi":2.9},"t":{"2":1},"o":{"Moe":3},"w":5}'); ck(r.k.final === 4 && r.k.semi === 2 && r.t[2] === 1 && r.o.Moe === 3 && r.w === 5, 'C parse keeps good data ' + JSON.stringify(r)); }
{ let s = null; for (let i = 0; i < 5; i++) s = M.bump(s, 'final', { level: 2, oppKey: 'Gus' }); ck(s.k.final === 5 && s.t[2] === 5 && s.o.Gus === 5, 'C bump counts ' + JSON.stringify(s));
  const b = M.bump(s, null, { level: 3 }); ck(JSON.stringify(b) === JSON.stringify(s), 'C bump(null kind) changes nothing');
  const n = JSON.stringify(s); M.bump(s, 'final', {}); ck(JSON.stringify(s) === n, 'C bump does not mutate its input'); }
{ let s = M.parse({ k: { final: 998 } }); s = M.bump(s, 'final', {}); s = M.bump(s, 'final', {}); ck(s.k.final === 999, 'C counter caps at 999'); }
{ let s = null; for (let i = 0; i < 200; i++) s = M.bump(s, 'k' + i, { level: i, oppKey: 'o' + i }); ck(Object.keys(s.k).length <= 80 && Object.keys(s.o).length <= 80 && Object.keys(s.t).length <= 80, 'C maps stay bounded'); ck(JSON.stringify(s).length < 5000, 'C record stays small'); }
// "seen N times": a big, repeatable kind goes short after BIG_MAX; a standard one after STD_MAX; first-time kinds never
for (const [kind, ctx, max] of [['final', { round: 'F' }, M.BIG_MAX], ['semi', { round: 'SF' }, M.BIG_MAX], ['promo', { boss: true }, M.BIG_MAX], ['champ', { jump: true, round: 'F' }, M.BIG_MAX], ['standard', { round: 'L16' }, M.STD_MAX]]) {
  let s = t0; for (let i = 0; i < max; i++) { const r = dec(Object.assign({}, ctx, { oppKey: 'o' + i }), s); ck(r.kind === kind && r.len === 'long', `C ${kind} intro ${i + 1} must be long: ${JSON.stringify(r)}`); s = M.bump(s, kind, Object.assign({}, base, ctx, { oppKey: 'o' + i })); }
  const r = dec(Object.assign({}, ctx, { oppKey: 'new' }), s); ck(r.len === 'short' && /seen/.test(r.why), `C ${kind} after ${max} intros must be short: ${JSON.stringify(r)}`); }
ck(M.BIG_MAX === 6 && M.STD_MAX === 3 && M.WALK_AUTO === 3, 'C documented limits');
for (const [kind, ctx] of [['rival1', { rival: true }], ['palace', { tier: 6, level: 6 }], ['story', { intro: true }]]) { const s = M.parse({ k: { [kind]: 500 }, t: { 2: 1, 6: 1, 0: 1 } }); const r = dec(ctx, s); ck(r.len === 'long' && r.kind === kind, `C ${kind} is never worn down: ${JSON.stringify(r)}`); }
{ const s = M.parse({ k: { newtier: 500 } }); const r = dec({ tier: 4, level: 4 }, s); ck(r.kind === 'newtier' && r.len === 'long', 'C a new venue tier stays long however often "newtier" was seen'); }
{ // a rival met once is a repeat from then on (the counter by name), and the first meeting is long exactly once
  let s = t0; let r = dec({ rival: true, oppKey: 'Deano' }, s); ck(r.kind === 'rival1' && r.len === 'long', 'C first rival meeting long'); s = M.bump(s, r.kind, { level: 2, oppKey: 'Deano' });
  r = dec({ rival: true, oppKey: 'Deano' }, s); ck(r.kind === 'repeat' && r.len === 'short', 'C second rival meeting short ' + JSON.stringify(r)); }
// walk-on skipping: only short, only after WALK_AUTO views, never online
ck(M.walkSkip(M.parse({ w: 3 }), 'short', {}) && !M.walkSkip(M.parse({ w: 2 }), 'short', {}) && !M.walkSkip(M.parse({ w: 9 }), 'long', {}) && !M.walkSkip(M.parse({ w: 9 }), 'short', { online: true }) && !M.walkSkip(null, 'short', {}), 'C walkSkip rules');

// ---------- K: skippability contract ----------
{ const s = M.skip('short'), l = M.skip('long');
  ck(s.tapMs <= 300 && s.tapMs > 0 && s.autoMs > 0 && s.autoMs <= 1500, 'K short: one tap from <= 0.3 s, closes by itself by 1.5 s ' + JSON.stringify(s));
  ck(l.tapMs === 1200 && l.autoMs === 0, 'K long keeps the old rules (tap counts from 1.2 s, no auto close) ' + JSON.stringify(l));
  ck(M.CARD_MS + 500 <= 2000, 'K short intro waits well under 2 s once the card is up (card ' + M.CARD_MS + ' ms + the 0.5 s start window)'); }

// ---------- W / F: wiring in a fake page ----------
function page(search, pre) {
  pre = pre || {};
  const store = (o) => { const m = new Map(Object.entries(o || {})); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); w.writes.push(k); }, removeItem: k => m.delete(k), _m: m }; };
  const w = { writes: [], observers: [], listeners: [], logs: [], closes: [], calls: [] };
  const ctx = { console, setTimeout, clearTimeout, performance: require('perf_hooks').performance, URLSearchParams };
  ctx.window = ctx; ctx.location = { search }; ctx.localStorage = store(pre.ls); ctx.sessionStorage = store(pre.ss);
  ctx.document = { body: { _: 1 }, addEventListener() {} };
  ctx.MutationObserver = function (cb) { this.cb = cb; this.observe = () => { w.observers.push(cb); }; };
  ctx.addEventListener = (t, f, c) => { w.listeners.push([t, f, c]); }; ctx.removeEventListener = (t, f) => { const i = w.listeners.findIndex(l => l[0] === t && l[1] === f); if (i >= 0) w.listeners.splice(i, 1); };
  ctx.TOPS_LOG = { log: (e, d) => w.logs.push([e, d]) };
  ctx.TOPS_FASTINTRO = pre.fast === undefined ? false : pre.fast;
  ctx.save = Object.freeze({ name: 'x', lessonDone: pre.lesson ? false : true, totThrows: pre.lesson ? 0 : 99, career: Object.freeze({ h2h: {} }) });
  ctx.S = Object.freeze({ done: false, p: [] });
  ctx.career = () => pre.career || ctx.save.career;
  ctx.TOPS_S4INTRO = { active: () => !!w.card, close: why => { w.closes.push([why, Date.now()]); w.card = false; } };
  vm.createContext(ctx); w.ctx = ctx;
  vm.runInContext(`function fastIntroOK(o){ return !!(o && o.first); } function beginMatch(o){ globalThis.__seen = { fast: window.TOPS_FASTINTRO, ok: fastIntroOK(o), o }; return 'bm'; } function showScreen(id){ return id; } window.__bm0 = beginMatch; window.__fo0 = fastIntroOK;`, ctx);
  vm.runInContext(SRC, ctx, { filename: 'tc/s4introlen.js' });
  w.begin = o => { const r = vm.runInContext('beginMatch', ctx)(o); return { r, seen: ctx.__seen }; };
  w.stored = () => { const j = ctx.localStorage.getItem('tops_introseen'); return j ? JSON.parse(j) : null; };
  w.mut = (id, extra) => { const n = Object.assign({ id, isConnected: true, classList: { contains: () => false }, hasAttribute: () => false, querySelector: () => null }, extra); w.els = w.els || {}; w.els[id] = n; ctx.document.getElementById = i => w.els[i] || null; w.observers.forEach(cb => cb([{ addedNodes: [n] }])); return n; };
  w.press = (type, code) => { w.listeners.filter(l => l[0] === type).forEach(l => l[1]({ type, code, timeStamp: ctx.performance.now() })); };
  w.evt = (type, code) => { const e = { type, code, timeStamp: ctx.performance.now(), defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.stopped = true; } }; w.listeners.filter(l => l[0] === type).forEach(l => l[1](e)); return e; };
  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // F: flag off installs nothing
  { const w = page('?intro23=0'); const c = w.ctx;
    ck(c.TOPS_INTROLEN && c.TOPS_INTROLEN.on === false && Object.keys(c.TOPS_INTROLEN).length === 1, 'F off: TOPS_INTROLEN is only {on:false}');
    ck(vm.runInContext('beginMatch === window.__bm0 && fastIntroOK === window.__fo0', c), 'F off: beginMatch and fastIntroOK are the very same functions');
    ck(w.observers.length === 0 && w.listeners.length === 0, 'F off: no observer, no listener');
    const r = w.begin({ mode: 'career', practice: true, tier: 0 }); ck(r.seen.fast === false && r.seen.ok === false, 'F off: a practice match gets no short start');
    ck(w.stored() === null && !w.writes.includes('tops_introseen'), 'F off: nothing stored'); ck(c.sessionStorage.getItem('tops_intro23') === '0', 'F off: the switch is held for the tab (sessionStorage)');
    ck(c.localStorage.getItem('tops_intro23') === null, 'F off: never in localStorage'); }
  // held per tab: no query, sessionStorage says 0 -> still off; ?intro23=1 turns it back on
  { const w = page('', { ss: { tops_intro23: '0' } }); ck(w.ctx.TOPS_INTROLEN.on === false && w.observers.length === 0, 'F held per tab: stays off without the query'); }
  { const w = page('?intro23=1', { ss: { tops_intro23: '0' } }); ck(w.ctx.TOPS_INTROLEN.on === true && w.ctx.sessionStorage.getItem('tops_intro23') === '1', 'F ?intro23=1 turns it back on'); }
  { const w = page(''); ck(w.ctx.TOPS_INTROLEN.on === true, 'F default is ON'); ck(w.observers.length === 1 && w.listeners.length === 0, 'W on: one observer, no listener until a card is up'); }
  // not the game page: nothing to wrap, no throw
  { const c = { window: null, location: { search: '' }, sessionStorage: { getItem: () => null, setItem() {} }, document: { body: {}, addEventListener() {} }, URLSearchParams }; c.window = c; vm.createContext(c); let ok = true; try { vm.runInContext(SRC, c); } catch (e) { ok = false; } ck(ok, 'W no game functions: loads without throwing'); }

  // W: short matches reuse the FASTINTRO switch and put it back
  for (const fast of [false, true]) {
    const w = page('', { fast }); const r = w.begin({ mode: 'career', practice: true, tier: 0 });
    ck(r.r === 'bm', 'W the match still starts (return value passes through)'); ck(r.seen.fast === true && r.seen.ok === true, `W short match: FASTINTRO on and fastIntroOK true inside beginMatch (start ${fast})`);
    ck(w.ctx.TOPS_FASTINTRO === fast, 'W the FASTINTRO switch is put back to ' + fast); ck(vm.runInContext('fastIntroOK({})', w.ctx) === false && vm.runInContext('fastIntroOK({first:1})', w.ctx) === true, 'W fastIntroOK is the old function outside a short start'); }
  { const w = page(''); const o = { mode: 'friend', p1: 'Mate', tier: 0 }; const r = w.begin(o); ck(r.seen.o === o && r.seen.fast === true, 'W the opts object reaches the game unchanged (same object)'); ck(Object.keys(o).join() === 'mode,p1,tier', 'W opts not written'); }
  // W: a match that is short only because of this module says so, so 'a new player's first match' (tc/s4firstdart.js) stays that one match
  { const w = page(''), I = () => w.ctx.TOPS_INTROLEN.shortened(); ck(I() === false, 'W no match yet: not shortened'); w.begin({ mode: 'career', practice: true, tier: 0 }); ck(I() === true, 'W a routine short match says it was shortened here');
    w.begin({ mode: 'career', practice: true, tier: 0, first: true }); ck(I() === false, 'W the game\'s own first match is not one this module shortened'); w.begin({ mode: 'career', practice: true, tier: 0 }); w.begin({ mode: 'career', tier: 0, online: true }); ck(I() === false, 'W cleared by the next match, one left alone included'); }
  // W: a start the game holds for a fresh page is not counted; the same start on the new page is
  { const mk = busy => { const w = page('', { career: { h2h: {}, rivalW: 0, rivalL: 0 } }); w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.ctx.TOPS_RESET = { state: () => ({ busy }) }; w.begin({ mode: 'career', tier: 2, rival: true, oppName: 'Deano', oppKey: 'Deano' }); return w; };
    const h = mk(true); ck(!h.stored().o || !h.stored().o.Deano, 'W a held start leaves the counter alone ' + JSON.stringify(h.stored())); const n = mk(false); ck(n.stored().o.Deano === 1 && n.stored().k.rival1 === 1, 'W a real start is counted once ' + JSON.stringify(n.stored())); }
  // W: a long match passes through untouched; the counter moves
  { const w = page('', { career: { h2h: {}, circuit: { live: { id: 'pub_night', rounds: ['QF', 'SF', 'F'], round: 2 } } } }); w.ctx.TOPS_CIRCUIT = { eventOf: () => ({ level: 0, jump: false }) };
    const r = w.begin({ mode: 'career', tier: 0, circuit: true, oppName: 'Gus', oppKey: 'Gus' }); ck(r.seen.fast === false && r.seen.ok === false, 'W final: long, no short start ' + JSON.stringify(r.seen));
    const s = w.stored(); ck(s && s.k.final === 1 && s.t[0] === 1 && s.o.Gus === 1, 'W final: counter written to tops_introseen ' + JSON.stringify(s)); ck(w.logs.some(l => l[0] === 'introlen_plan' && l[1].kind === 'final' && l[1].len === 'long'), 'W final: logged'); }
  // W: the live context: round from the circuit, promotion from the run, meetings from h2h
  { const mk = (career, ev) => { const w = page('', { career }); w.ctx.TOPS_CIRCUIT = { eventOf: () => ev || { level: 2, jump: false } }; return w; };
    let w = mk({ h2h: { Gus: { w: 1, l: 0 } }, circuit: { live: { id: 'x', rounds: ['G'], round: 0 } } }); w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.begin({ mode: 'career', tier: 2, circuit: true, oppName: 'Gus' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'repeat', 'W h2h meeting reads as a repeat opponent');
    w = mk({ h2h: {}, run: 1, next: { boss: true, oppName: 'Boss' }, circuit: null }); w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.begin({ mode: 'career', tier: 2, oppName: 'Boss' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'promo', 'W a run mini boss is a promotion match');
    w = mk({ h2h: {}, circuit: { live: { id: 'kc', rounds: ['SF', 'F'], round: 0 } } }, { level: 0, jump: true }); w.begin({ mode: 'career', tier: 0, circuit: true, oppName: 'Z' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'champ', 'W a jump event semi-final is a championship');
    w = mk({ h2h: {}, rivalW: 0, rivalL: 0 }); w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.begin({ mode: 'career', tier: 2, rival: true, oppName: 'Deano', oppKey: 'Deano' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'rival1', 'W first rival meeting');
    w = mk({ h2h: {}, rivalW: 1, rivalL: 0 }); w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.begin({ mode: 'career', tier: 2, rival: true, oppName: 'Deano', oppKey: 'Deano' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'repeat', 'W a rival met before is a repeat');
    w = mk({ get h2h() { throw new Error('boom'); } }); let ok = true; try { w.begin({ mode: 'career', tier: 2, oppName: 'Q' }); } catch (e) { ok = false; } ck(ok, 'W a broken career object never stops a match'); }
  // W: left alone: online, resume, drill
  for (const o of [{ mode: 'career', online: {}, tier: 1 }, { mode: 'career', resume: true, tier: 1 }, { mode: 'career', drill: true, tier: 0 }]) { const w = page(''); const r = w.begin(o); ck(r.seen.fast === false && r.seen.ok === false && !w.writes.includes('tops_introseen'), 'W left alone: ' + JSON.stringify(o)); }
  // W: the counter wears a big kind down through the real wrapper
  { const w = page('', { career: { h2h: {}, circuit: { live: { id: 'pub_night', rounds: ['F'], round: 0 } } }, ls: { tops_introseen: JSON.stringify({ t: { 0: 1 } }) } }); w.ctx.TOPS_CIRCUIT = { eventOf: () => ({ level: 0, jump: false }) };
    const lens = []; for (let i = 0; i < 8; i++) lens.push(w.begin({ mode: 'career', tier: 0, circuit: true, oppName: 'Gus' }).seen.fast ? 's' : 'L'); ck(lens.join('') === 'LLLLLLss', 'W a final is long six times, then short: ' + lens.join('')); }
  // W: the card closes itself at about 1.3 s; an early tap closes it; a too-early tap does not; long matches are left to the card
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); const t0 = Date.now();
    await sleep(60); w.press('pointerdown'); ck(w.closes.length === 0, 'W short card: a tap at 60 ms (before the card could be read) does not skip');
    await sleep(260); w.press('pointerdown'); ck(w.closes.length === 1 && w.closes[0][0] === 'introlen-tap', 'W short card: one tap after 0.25 s closes it ' + JSON.stringify(w.closes)); await sleep(1300); ck(w.closes.length === 1, 'W short card: no second close after the tap (timer cleared)'); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); const t0 = Date.now(); await sleep(1100); ck(w.closes.length === 0, 'W short card: still up at 1.1 s'); await sleep(450); const d = w.closes.length && w.closes[0][1] - t0;
    ck(w.closes.length === 1 && w.closes[0][0] === 'introlen' && d >= 1200 && d <= 1700, 'W short card: closes by itself at about 1.3 s, took ' + d); ck(w.logs.some(l => l[0] === 'introlen_auto'), 'W auto close logged'); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); await sleep(300); w.press('keydown', 'KeyA'); ck(w.closes.length === 0, 'W a stray key does not close it'); w.press('keydown', 'Space'); ck(w.closes.length === 1, 'W Space closes it'); }
  { const w = page('', { career: { h2h: {}, circuit: { live: { id: 'p', rounds: ['SF'], round: 0 } } } }); w.ctx.TOPS_CIRCUIT = { eventOf: () => ({ level: 0, jump: false }) }; w.begin({ mode: 'career', tier: 0, circuit: true, oppName: 'A' }); w.card = true; w.mut('s4Intro'); await sleep(350); w.press('pointerdown'); await sleep(1500); ck(w.closes.length === 0, 'W long card: this module never closes it (tc/s4intro.js keeps its own 1.2 s tap rule)'); }
  // W: the card of a match that has ended is not touched
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); vm.runInContext('S = Object.freeze({done:true,p:[]})', w.ctx); await sleep(1500); ck(w.closes.length === 0, 'W a finished match: the card is not touched'); }
  // W: the player's walk-on: counted always, skipped on a short match after 3 views, never on long, never online
  { const seenW = n => { const w = page('', { ls: { tops_introseen: JSON.stringify({ w: n }) } }); w.begin({ mode: 'friend', tier: 0 }); let clicks = 0; const ov = w.mut('tcWalk'); ov.onclick = () => { clicks++; }; return { w, ov, get clicks() { return clicks; } }; };
    let x = seenW(2); await sleep(1250); ck(x.clicks === 0 && x.w.stored().w === 3, 'W walk-on seen twice: not skipped, counter 3 ' + x.clicks + JSON.stringify(x.w.stored()));
    x = seenW(3); await sleep(500); ck(x.clicks === 0, 'W walk-on skip waits about 1 s (the banner shows first)'); await sleep(750); ck(x.clicks === 1 && x.w.stored().w === 4, 'W walk-on seen 3 times: skipped once on a short match');
    const w = page('', { ls: { tops_introseen: JSON.stringify({ w: 9, t: { 0: 1 } }) }, career: { h2h: {}, circuit: { live: { id: 'p', rounds: ['F'], round: 0 } } } }); w.ctx.TOPS_CIRCUIT = { eventOf: () => ({ level: 0 }) }; w.begin({ mode: 'career', tier: 0, circuit: true, oppName: 'A' }); let c = 0; w.mut('tcWalk').onclick = () => { c++; }; await sleep(1250); ck(c === 0, 'W a long match keeps its walk-on');
    const wo = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); wo.begin({ mode: 'career', online: {}, tier: 1 }); let co = 0; wo.mut('tcWalk').onclick = () => { co++; }; await sleep(1250); ck(co === 0, 'W online keeps its walk-on');
    const wd = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); wd.begin({ mode: 'friend', tier: 0 }); const ov = wd.mut('tcWalk'); ov.onclick = () => { throw new Error('x'); }; let ok = true; try { await sleep(1250); } catch (e) { ok = false; } ck(ok, 'W a throwing walk-on handler never escapes'); }
  // W: no storage writes except tops_introseen; save and S frozen (a write would have thrown in strict mode and failed a check above)
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); w.mut('tcWalk'); await sleep(1450); ck(w.writes.every(k => k === 'tops_introseen'), 'W writes only tops_introseen: ' + w.writes.join()); }


  // ---------- H: hardening (round 2) ----------
  // H1 listeners: inert during play, only live while a short card is up, never swallow anything, gone after the card closes
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); ck(w.listeners.length === 0, 'H1 play, no card: no listener installed');
    for (const [t, c] of [['pointerdown'], ['keydown', 'Space'], ['keydown', 'Enter'], ['keydown', 'Escape']]) { const e = w.evt(t, c); ck(!e.defaultPrevented && !e.stopped, `H1 ${t} ${c || ''} in play passes through untouched`); }
    w.card = true; const card = w.mut('s4Intro'); ck(w.listeners.length === 2, 'H1 card up: the two listeners exist');
    const fn = w.listeners[0][1]; await sleep(300);
    { const e = w.evt('keydown', 'KeyA'); ck(!e.defaultPrevented && !e.stopped, 'H1 a stray key on the card is not touched'); }
    ck(w.closes.length === 0, 'H1 a stray key left the card up');
    const e = w.evt('keydown', 'Enter'); ck(w.closes.length === 1 && !e.defaultPrevented && !e.stopped, 'H1 Enter closes the card without swallowing the event');
    ck(w.listeners.length === 0, 'H1 listeners removed once the card is closed');
    const stale = fn; const e2 = { type: 'pointerdown', timeStamp: w.ctx.performance.now(), defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; } }; stale(e2); ck(w.closes.length === 1 && !e2.defaultPrevented && !e2.stopped, 'H1 the old handler is inert after the card closed');
    // card gone from the page (disconnected / hidden): inert
    const w2 = page(''); w2.begin({ mode: 'friend', tier: 0 }); w2.card = true; const c2 = w2.mut('s4Intro'); await sleep(300); c2.isConnected = false; w2.evt('pointerdown'); ck(w2.closes.length === 0, 'H1 a disconnected card is never closed');
    const w3 = page(''); w3.begin({ mode: 'friend', tier: 0 }); w3.card = true; const c3 = w3.mut('s4Intro'); await sleep(300); c3.classList.contains = x => x === 'out'; w3.evt('pointerdown'); ck(w3.closes.length === 0, 'H1 a card that is fading out is not closed again');
    const w4 = page('?intro23=0'); ck(w4.listeners.length === 0, 'H1 flag off: no listener'); }
  // H2 a card that holds something to acknowledge is never closed; pairs and coached new players are long (card untouched)
  for (const [name, extra] of [['data-required', { hasAttribute: a => a === 'data-required' }], ['data-ack', { hasAttribute: a => a === 'data-ack' }], ['inner .req', { querySelector: () => ({}) }]]) {
    const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro', extra); await sleep(1500); w.evt('pointerdown'); ck(w.closes.length === 0 && w.listeners.length === 0, 'H2 required card (' + name + ') stays open, nothing armed'); }
  { const w = page(''); w.begin({ mode: 'career', tier: 0, pairs: true, mateName: 'Jonno' }); w.card = true; w.mut('s4Intro'); await sleep(1500); ck(w.closes.length === 0 && w.logs.find(l => l[0] === 'introlen_plan')[1].len === 'long', 'H2 pairs match (rule line) stays long'); }
  { const w = page('', { lesson: true }); w.begin({ mode: 'career', tier: 0, oppName: 'A' }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].kind === 'guided', 'H2 a player still being coached gets the full intro'); }
  // H3 stale timers: quit then new match; double notification; showScreen away
  { const w = page(''); const o = { mode: 'friend', tier: 0 }; w.begin(o); w.card = true; const c = w.mut('s4Intro'); w.mut('s4Intro'); ck(w.listeners.length === 2, 'H3 a double notification adds no second listener'); await sleep(1500); ck(w.closes.length === 1, 'H3 a double notification closes once, got ' + w.closes.length); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); vm.runInContext('S = Object.freeze({done:false,p:[],n:2})', w.ctx); await sleep(1500); ck(w.closes.length === 0, 'H3 quit and a new match: the old card timer does nothing'); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); w.begin({ mode: 'career', tier: 3, oppName: 'Z', rival: true }); ck(w.listeners.length === 0, 'H3 beginMatch clears the old card (no listener)'); await sleep(1500); ck(w.closes.length === 0, 'H3 beginMatch clears the old close timer'); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; w.mut('s4Intro'); vm.runInContext('showScreen("hub")', w.ctx); await sleep(1500); ck(w.closes.length === 0 && w.listeners.length === 0, 'H3 showScreen away clears the timer and listeners'); vm.runInContext('showScreen(null)', w.ctx); }
  { const w = page(''); w.begin({ mode: 'friend', tier: 0 }); w.card = true; const c = w.mut('s4Intro'); const c2 = w.mut('s4Intro'); w.els.s4Intro = c2; await sleep(1500); ck(w.closes.length <= 1, 'H3 only one close for one card'); }
  { const w = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); w.begin({ mode: 'friend', tier: 0 }); let n = 0; const ov = w.mut('tcWalk'); ov.onclick = () => { n++; }; vm.runInContext('S = Object.freeze({done:false,p:[],n:2})', w.ctx); await sleep(1250); ck(n === 0, 'H3 walk-on skip timer does nothing after the match changed');
    const w2 = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); w2.begin({ mode: 'friend', tier: 0 }); let n2 = 0; const ov2 = w2.mut('tcWalk'); ov2.onclick = () => { n2++; }; const other = { id: 'tcWalk', isConnected: true, onclick: () => { n2 += 10; } }; w2.els.tcWalk = other; await sleep(1250); ck(n2 === 0, 'H3 walk-on skip does nothing when a different overlay has replaced it');
    const w3 = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); w3.begin({ mode: 'friend', tier: 0 }); let n3 = 0; const ov3 = w3.mut('tcWalk'); ov3.onclick = () => { n3++; }; ov3.isConnected = false; await sleep(1250); ck(n3 === 0, 'H3 walk-on skip does nothing on a disconnected overlay');
    const w4 = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); w4.begin({ mode: 'friend', tier: 0 }); let n4 = 0; w4.mut('tcWalk').onclick = () => { n4++; }; w4.begin({ mode: 'friend', tier: 0 }); await sleep(1250); ck(n4 === 0, 'H3 a new beginMatch clears the walk-on skip timer'); }
  // H4 walk-on skip calls the handler safely: with an event argument, this = the overlay
  { const w = page('', { ls: { tops_introseen: JSON.stringify({ w: 9 }) } }); w.begin({ mode: 'friend', tier: 0 }); let got = null; const ov = w.mut('tcWalk'); ov.onclick = function (ev) { got = { t: ev.type, tg: ev.target === ov, same: this === ov }; ev.stopPropagation(); ev.preventDefault(); }; await sleep(1250);
    ck(got && got.t === 'click' && got.tg && got.same, 'H4 handler that reads its event argument gets a click-like event and this ' + JSON.stringify(got)); }
  // H5 classification fails to long on any uncertainty; real shapes read right
  { const C = (career, ev, opts) => { const w = page('', { career }); w.ctx.TOPS_CIRCUIT = ev === undefined ? { eventOf: () => ({ level: 2 }) } : ev; w.ctx.localStorage.setItem('tops_introseen', JSON.stringify({ t: { 2: 1 } })); w.begin(Object.assign({ mode: 'career', tier: 2, circuit: true, oppName: 'Q', oppKey: 'Q' }, opts)); return w.logs.find(l => l[0] === 'introlen_plan')[1]; };
    const live = (o) => ({ h2h: {}, circuit: { live: Object.assign({ id: 'x', rounds: ['QF', 'SF', 'F'], round: 2 }, o) } });
    const bads = { 'no career': null, 'career is a string': 'x', 'circuit match, no live event': { h2h: {}, circuit: {} }, 'live without rounds': live({ rounds: undefined }), 'rounds not an array': live({ rounds: 'F' }), 'round index out of range': live({ round: 9 }), 'round index missing': live({ round: undefined }), 'round entry not a string': live({ rounds: [null], round: 0 }), 'circuit is a number': { h2h: {}, circuit: 5 }, 'h2h is a string': Object.assign(live({}), { h2h: 'x' }) };
    for (const [n, cr] of Object.entries(bads)) { const r = C(cr); ck(r.len === 'long' && r.kind === 'unsure', 'H5 malformed career data (' + n + ') fails long: ' + JSON.stringify(r)); }
    for (const [n, ev] of [['eventOf returns null', { eventOf: () => null }], ['eventOf throws', { eventOf: () => { throw new Error('x'); } }], ['TOPS_CIRCUIT missing', null], ['eventOf not a function', { eventOf: 1 }]]) { const r = C(live({}), ev); ck(r.len === 'long' && r.kind === 'unsure', 'H5 ' + n + ' fails long: ' + JSON.stringify(r)); }
    { const w = page('', { career: { get circuit() { throw new Error('boom'); }, h2h: {} } }); w.begin({ mode: 'career', tier: 2, oppName: 'Q', circuit: true }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].len === 'long', 'H5 a throwing getter fails long'); }
    // a final stays long even when opts.circuit is missing (the live event decides)
    { const r = C(live({ rounds: ['F'], round: 0 }), undefined, { circuit: false }); ck(r.kind === 'final' && r.len === 'long', 'H5 live final without opts.circuit still a final: ' + JSON.stringify(r)); }
    { const r = C(live({ rounds: ['SF', 'F'], round: 0 }), { eventOf: () => ({ level: 2, jump: true }) }); ck(r.kind === 'champ', 'H5 real jump shape'); }
    // non-career matches never depend on career data
    { const w = page('', { career: null }); w.begin({ mode: 'friend', tier: 0 }); ck(w.logs.find(l => l[0] === 'introlen_plan')[1].len === 'short', 'H5 a friend match does not need career data'); }
    // good data still gives a short for a routine match
    { const r = C(live({ rounds: ['G'], round: 0 })); ck(r.kind === 'league' && r.len === 'short', 'H5 well-formed group match is short: ' + JSON.stringify(r)); } }
  // H6 TOPS_FASTINTRO is read only inside beginMatch (synchronously)
  { const g = fs.readFileSync(path.join(dir, 'game4.js'), 'utf8'); const hits = g.split('\n').map((l, i) => [i, l]).filter(([, l]) => /TOPS_FASTINTRO/.test(l)).map(([i, l]) => (/^ ?\/\* FASTINTRO/.test(l) || /^window\.TOPS_FASTINTRO=/.test(l)) ? 'ok' : 'other:' + (i + 1));
    ck(!hits.some(h => h.startsWith('other')) && hits.length === 2, 'H6 TOPS_FASTINTRO read sites in game4.js: ' + hits.join());
    ck(!fs.readdirSync(path.join(dir, 'tc')).some(f => f.endsWith('.js') && f !== 's4introlen.js' && /TOPS_FASTINTRO/.test(fs.readFileSync(path.join(dir, 'tc', f), 'utf8'))), 'H6 no tc module reads TOPS_FASTINTRO'); }

  // ---------- S: source rules ----------
  ck(!/[\u2014\u2013]/.test(SRC) && !/[\u2014\u2013]/.test(fs.readFileSync(__filename, 'utf8')), 'S no em or en dashes');
  ck(!/\bsave\s*\.\w+\s*=[^=]/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')) && !/\bpersist\s*\(/.test(SRC) && !/\bS\s*\.\w+\s*=[^=]/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'S never touches save, persist() or writes S');
  ck((SRC.match(/localStorage\.setItem\(([^,]+),/g) || []).every(x => /KEY/.test(x)), 'S localStorage is written with the one key only');
  ck(/tops_introseen/.test(SRC), 'S key name present');
  const bj = fs.readFileSync(path.join(dir, 'build.js'), 'utf8').split('\n');
  const def = bj.filter(l => /^const s4il=/.test(l)), ent = bj.filter(l => /^\s*s4il,\s*$/.test(l));
  ck(def.length === 1 && /tc\/s4introlen\.js/.test(def[0]) && ent.length === 1, 'S build.js: one definition and one list line for the module');
  { const i = bj.findIndex(l => /^\s*s4in,\s*$/.test(l)), j = bj.findIndex(l => /^\s*s4il,\s*$/.test(l)); ck(i > 0 && j > i, 'S build.js: loads after tc/s4intro.js'); }
  const ci = fs.readFileSync(path.join(dir, '.github/workflows/ci.yml'), 'utf8'); ck(/TEST_SECS: "[^"]*\bs4-introlen\.js:\d+/.test(ci) && /FAST: "[^"]*\bs4-introlen\.js\b/.test(ci), 'S ci.yml lists the test in TEST_SECS and FAST');

  if (fail.length) { console.log('FAIL\n- ' + fail.join('\n- ')); process.exit(1); }
  console.log('PASS s4-introlen');
})();
