// Checkout pressure (tc/s4pressure.js, backlog 20), DEFAULT ON, kill switch ?pressure=0. Pure node, no browser (a browser case is skipped on purpose: the box and CI are slow, and the
// module is presentation only; the real-phone feel is unproven).  node tests/s4-pressure.js [dir]
//  1 level(): the rules table (reach x stakes), every refusal (done, practice, drill, bull-up, computer turn, remote seat, double-in not in, no darts left, bust visit), junk never throws
//  2 flag off installs nothing (run the module in a fake window with ?pressure=0), flag on installs wraps, a style and no element until a finish
//  3 source scan: never writes S or the save/network, no setInterval or animation-frame loop, every timer is a self-ending chain, no em dash, z-index below the banners
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ck = (c, m) => { if (!c) f.push(m); };
const srcRaw = fs.readFileSync(path.join(dir, 'tc/s4pressure.js'), 'utf8'), P = require(path.join(dir, 'tc/s4pressure.js'));
// the game's own route(): a finish exists when the score is on the table for d darts. A tiny stand-in with the same contract (null or a list no longer than d)
const route = (s, d) => (s >= 2 && s <= 40 && s % 2 === 0 && d >= 1) || (s === 50 && d >= 1) || (s <= 110 && d >= 2 && s > 40) || (s <= 170 && d >= 3 && s > 110) ? ['x'] : null;
const mk = (o = {}) => Object.assign({ done: false, practice: false, drill: null, bull: null, mateTurn: false, cur: 0, dart: 1, visit: [], bestOf: 3, din: false,
  p: [{ score: 100, legs: 0, ai: false, opened: true }, { score: 301, legs: 0, ai: true, opened: true }] }, o);
const lv = (s) => P.level(s, { route });
// 1 table
ck(JSON.stringify(P.LEVEL) === '[[0,0,0],[1,1,2],[1,2,3]]', 'level table is the documented one');
const cases = [
  ['routine leg, route in reach', mk({ p: [{ score: 100, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['routine leg, on a double', mk({ p: [{ score: 32, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['no finish in reach (score 301)', mk({ p: [{ score: 301, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 0],
  ['score 171 no finish', mk({ p: [{ score: 171, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 0],
  ['100 with one dart left: no route', mk({ dart: 3, p: [{ score: 100, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 0],
  ['match darts, route', mk({ p: [{ score: 100, legs: 1 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['match darts, on a double', mk({ p: [{ score: 40, legs: 1 }, { score: 301, legs: 0, ai: true }] }), 2],
  ['match darts on the bull', mk({ p: [{ score: 50, legs: 1 }, { score: 301, legs: 0, ai: true }] }), 2],
  ['deciding leg, route', mk({ p: [{ score: 100, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 2],
  ['deciding leg, on a double', mk({ p: [{ score: 16, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 3],
  ['single-leg match, on a double (the leg wins the match)', mk({ bestOf: 1, p: [{ score: 16, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 2],
  ['best of 5 at 1-1: routine', mk({ bestOf: 5, p: [{ score: 16, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 1],
  ['best of 5 at 2-2: deciding', mk({ bestOf: 5, p: [{ score: 16, legs: 2 }, { score: 301, legs: 2, ai: true }] }), 3],
  ['second dart, route in two', mk({ dart: 2, visit: [{ v: 20 }], p: [{ score: 80, legs: 0 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['sets: leg wins the leg only', mk({ s4: { sets: { legs: 3, toWin: 2, won: [0, 0] } }, p: [{ score: 32, legs: 2 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['sets: leg wins the set but not the match', mk({ s4: { sets: { legs: 3, toWin: 2, won: [0, 1] } }, p: [{ score: 32, legs: 2 }, { score: 301, legs: 0, ai: true }] }), 1],
  ['sets: match darts', mk({ s4: { sets: { legs: 3, toWin: 2, won: [1, 0] } }, p: [{ score: 32, legs: 2 }, { score: 301, legs: 0, ai: true }] }), 2],
  ['sets: deciding set and leg', mk({ s4: { sets: { legs: 3, toWin: 2, won: [1, 1] } }, p: [{ score: 32, legs: 2 }, { score: 301, legs: 2, ai: true }] }), 3],
  ['local two-human game, second human', mk({ cur: 1, p: [{ score: 301, legs: 0 }, { score: 32, legs: 0, ai: false }] }), 1],
  // refusals
  ['done', mk({ done: true, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['practice / drill', mk({ practice: true, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['drill object', mk({ drill: { id: 'x' }, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['bull-up', mk({ bull: { me: null }, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['computer turn', mk({ cur: 1, p: [{ score: 301, legs: 1 }, { score: 32, legs: 1, ai: true }] }), 0],
  ['remote seat', mk({ cur: 1, online: { seat: 0 }, p: [{ score: 301, legs: 1 }, { score: 32, legs: 1 }] }), 0],
  ['mate turn', mk({ mateTurn: true, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['double-in, not opened', mk({ din: true, p: [{ score: 32, legs: 1, opened: false }, { score: 301, legs: 1, ai: true }] }), 0],
  ['double-in, opened', mk({ din: true, p: [{ score: 32, legs: 0, opened: true }, { score: 301, legs: 0, ai: true }] }), 1],
  ['visit already three darts', mk({ dart: 3, visit: [{}, {}, {}], p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['busted visit', mk({ dart: 2, visit: [{ bust: true }], p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['no darts left (dart 4)', mk({ dart: 4, p: [{ score: 32, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['three players', mk({ p: [{ score: 32, legs: 1 }, { score: 301, legs: 1 }, { score: 301, legs: 1 }] }), 0],
  ['score 1', mk({ p: [{ score: 1, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
  ['score 0', mk({ p: [{ score: 0, legs: 1 }, { score: 301, legs: 1, ai: true }] }), 0],
];
for (const [n, s, want] of cases) { const r = lv(s); ck(r.level === want, `level "${n}": want ${want} got ${r.level}`); ck(r.level >= 0 && r.level <= 3, 'range ' + n); }
for (const bad of [undefined, null, {}, 5, 'x', { p: null }, { p: [] }, mk({ p: [null, null] }), mk({ cur: 9 }), mk({ dart: 'x' }), mk({ p: [{ score: NaN }, {}] })]) {
  try { const r = P.level(bad, { route }); ck(r && r.level === 0, 'junk gives 0: ' + JSON.stringify(bad)); } catch (e) { ck(false, 'level threw on ' + JSON.stringify(bad)); }
}
{ const before = JSON.stringify(mk({ p: [{ score: 16, legs: 1 }, { score: 301, legs: 1, ai: true }] })), s = JSON.parse(before); lv(s); ck(JSON.stringify(s) === before, 'level() does not change the state it reads'); }
// escalation is monotonic in stakes and reach
for (let r = 1; r <= 2; r++) for (let k = 0; k < 2; k++) ck(P.LEVEL[r][k] <= P.LEVEL[r][k + 1], `table rises with stakes at reach ${r}`);
for (let k = 0; k <= 2; k++) ck(P.LEVEL[1][k] <= P.LEVEL[2][k], `table rises with reach at stakes ${k}`);
ck(P.BEAT_MS[3] < P.BEAT_MS[2] && P.BEAT_MS[2] >= 1000 && P.BEAT_MS[3] >= 900, 'level 3 beats faster than level 2, neither frantic');

// more accuracy cases: remaining darts, sets, double-in, a set leg that is not match-deciding
const T2 = (n, s, w) => { const r = lv(s); ck(r.level === w, `level "${n}": want ${w} got ${r.level}`); };
const opp = (legs) => ({ score: 301, legs, ai: true });
T2('130 needs three darts: dart 1 yes', mk({ p: [{ score: 130, legs: 0 }, opp(0)] }), 1);
T2('130 on dart 2: only two left, no route', mk({ dart: 2, visit: [{}], p: [{ score: 130, legs: 0 }, opp(0)] }), 0);
T2('32 on dart 3 (last dart, double)', mk({ dart: 3, visit: [{}, {}], p: [{ score: 32, legs: 1 }, opp(0)] }), 2);
T2('sets, set leg for me, opponent one set off match: not match darts', mk({ s4: { sets: { legs: 3, toWin: 3, won: [0, 2] } }, p: [{ score: 32, legs: 2 }, opp(0)] }), 1);
T2('sets, I am one set off the match but one leg short of the set', mk({ s4: { sets: { legs: 3, toWin: 2, won: [1, 0] } }, p: [{ score: 32, legs: 1 }, opp(0)] }), 1);
T2('sets, both one set off and both one leg off the set = deciding', mk({ s4: { sets: { legs: 3, toWin: 2, won: [1, 1] } }, p: [{ score: 100, legs: 2 }, opp(2)] }), 2);
T2('sets, both one set off but only I am one leg off the set = match darts', mk({ s4: { sets: { legs: 3, toWin: 2, won: [1, 1] } }, p: [{ score: 32, legs: 2 }, opp(0)] }), 2);
T2('sets, I win the set but not match, opponent at match point (leg not deciding)', mk({ s4: { sets: { legs: 3, toWin: 2, won: [0, 1] } }, p: [{ score: 32, legs: 2 }, opp(2)] }), 1);
T2('double-in not opened on 32', mk({ din: true, p: [{ score: 32, legs: 1, opened: false }, opp(1)] }), 0);
T2('double-in opened and match darts on a double', mk({ din: true, p: [{ score: 32, legs: 1, opened: true }, opp(0)] }), 2);
// wrapper safety: our hook throws, the original still runs once, same this/args/return; an original that throws passes its exception through, hook still runs
{ let n = 0, seen = null; const orig = function (...a) { n++; seen = [this, a]; return 42; }; const me = {};
  let hookRan = 0; const w = P.wrapAfter(orig, () => { throw new Error('pre'); }, () => { hookRan++; throw new Error('post'); });
  const r = w.call(me, 1, 'x'); ck(r === 42 && n === 1 && seen[0] === me && seen[1].join() === '1,x' && hookRan === 1, 'wrapper: original ran once with this/args, return kept, hook errors swallowed');
  let n2 = 0; const boom = new Error('orig'); const w2 = P.wrapAfter(() => { n2++; throw boom; }, null, () => { hookRan++; throw new Error('post2'); });
  let got = null; try { w2(); } catch (e) { got = e; } ck(got === boom && n2 === 1 && hookRan === 2, 'wrapper: the original exception passes through untouched, once'); }
// the real install: land/startTurn/endMatch/showScreen keep return values; stale timers (old token) do nothing
{ const th = [], calls = []; const mkEl = () => ({ className: '', classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } }, setAttribute() {} });
  const doc = { hidden: false, body: { appendChild() {} }, head: { appendChild() {} }, createElement: mkEl, getElementById: () => null, querySelector: () => null, addEventListener() {} };
  const w = { document: doc, location: { search: '' }, sessionStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, URLSearchParams, setTimeout: (fn, m) => { th.push({ fn, m, live: true }); return th.length; }, clearTimeout: id => { if (th[id - 1]) th[id - 1].live = false; }, calls };
  w.window = w; const ctx = vm.createContext(w);
  vm.runInContext(`var S={p:[{score:40,legs:1},{score:301,legs:1,ai:true}],cur:0,dart:1,visit:[],bestOf:3};var AU={ctx:1,master:1,on:true};function thump(){calls.push('t')}function sfxSwell(){calls.push('s')}
    function route(s,d){return s<=40&&s%2===0?['D']:null}function oneDart(s){return s%2===0&&s<=40?'D':null}
    var startTurn=function(){return 'st'};var land=function(a){return a+1};var endMatch=function(){};var showScreen=function(){return 'sc'};` + srcRaw, ctx);
  ck(vm.runInContext('startTurn()', ctx) === 'st' && vm.runInContext('land(4)', ctx) === 5 && vm.runInContext('showScreen()', ctx) === 'sc', 'real wrappers keep return values');
  vm.runInContext('startTurn()', ctx); ck(vm.runInContext('TOPS_PRESSURE.cur()', ctx) === 3, 'level 3 up on a deciding double');
  const stale = th.filter(x => x.live).map(x => x.fn); ck(stale.length >= 2, 'guard and beat chains are scheduled (' + stale.length + ')');
  vm.runInContext('endMatch()', ctx); ck(th.every(x => !x.live), 'endMatch clears both chains');
  const before = th.length; calls.length = 0; stale.forEach(fn => fn()); ck(th.length === before && calls.length === 0, 'old callbacks do nothing after the token moved (no new timer, no beat)');
  // a new turn: old callbacks captured from the previous turn must not act
  vm.runInContext('startTurn()', ctx); const old2 = th.filter(x => x.live).map(x => x.fn); vm.runInContext('startTurn()', ctx); const n1 = th.filter(x => x.live).length; calls.length = 0; old2.forEach(fn => fn());
  ck(th.filter(x => x.live).length === n1 && calls.length === 0, 'a callback from an earlier turn cannot act on the next one');
  vm.runInContext('S.done=true', ctx); vm.runInContext('startTurn()', ctx); ck(vm.runInContext('TOPS_PRESSURE.cur()', ctx) === 0, 'done match: level 0'); }
// the bust cue hides the vignette like the other moments
ck(/bustCue/.test(code0()) && /s4py,\.s4max,#decBanner/.test(code0()), 'busyUi covers .s4py .s4max #decBanner and #bustCue');
ck(/will-change:opacity/.test(srcRaw) && !/@keyframes prBeat\d\{[^}]*(shadow|filter|background|transform)/.test(srcRaw), 'pulse animates opacity only, on a fixed will-change element');
function code0() { return srcRaw.replace(/\/\*[\s\S]*?\*\//g, ''); }
// 2 flag handling in a fake window
function run(search, store) {
  const log = { styles: 0, nodes: 0, timers: 0, wraps: 0 }; const mkEl = () => ({ id: '', className: '', classList: { add() {}, remove() {}, contains() { return false; } }, setAttribute() {}, set textContent(v) {} });
  const doc = { hidden: false, body: { appendChild() { log.nodes++; } }, head: { appendChild() { log.styles++; } }, createElement: () => mkEl(), getElementById: () => null, querySelector: () => null, addEventListener() {} };
  const win = { document: doc, location: { search }, sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, addEventListener() {} };
  win.window = win; win.self = win; win.globalThis = win; win.URLSearchParams = URLSearchParams; win.setTimeout = () => { log.timers++; return 1; }; win.clearTimeout = () => {}; win.setInterval = () => { log.timers++; return 1; };
  const ctx = vm.createContext(Object.assign(win, { location: win.location, sessionStorage: win.sessionStorage, document: doc, URLSearchParams, setTimeout: win.setTimeout, clearTimeout: win.clearTimeout, setInterval: win.setInterval, addEventListener() {} }));
  vm.runInContext('var startTurn=function(){};var land=function(){};var endMatch=function(){};var showScreen=function(){};' + srcRaw + ';this.__w=[startTurn,land,endMatch,showScreen];', ctx);
  return { win, log, ctx };
}
{ const st = {}; const r = run('?pressure=0', st); ck(r.win.TOPS_PRESSURE && r.win.TOPS_PRESSURE.on === false, 'flag off: TOPS_PRESSURE.on false'); ck(st.tops_pressure === '0', 'flag off is kept for the tab');
  ck(r.log.styles === 0 && r.log.nodes === 0 && r.log.timers === 0, 'flag off installs no style, node or timer'); ck(r.ctx.__w.every(fn => fn.toString() === 'function(){}'), 'flag off wraps nothing'); }
{ const st = { tops_pressure: '0' }; const r = run('', st); ck(r.win.TOPS_PRESSURE.on === false, 'the tab remembers ?pressure=0'); }
{ const st = { tops_pressure: '0' }; const r = run('?pressure=1', st); ck(r.win.TOPS_PRESSURE.on === true && st.tops_pressure === '1', '?pressure=1 turns it back on'); }
{ const st = {}; const r = run('', st); ck(r.win.TOPS_PRESSURE.on === true, 'default is ON'); ck(r.log.nodes === 0 && r.log.timers === 0, 'on: no element and no timer until a finish is in reach'); ck(r.ctx.__w.every(fn => fn.toString() !== 'function(){}'), 'on: the four hooks are wrapped'); }
// 3 source scan
const code = srcRaw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ck(!/\bS\.[A-Za-z_$][\w$.\[\]]*\s*(=(?!=)|\+\+|--|\+=|-=)/.test(code) && !/\bs\.[A-Za-z_$][\w$.]*\s*=(?!=)/.test(code), 'writes nothing to S');
ck(!/localStorage|indexedDB|fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|supabase|\bsave\b|persist|saveGame|sbPush/i.test(code), 'no save, storage or network word in the code');
ck(!/setInterval|requestAnimationFrame/.test(code), 'no setInterval and no animation-frame loop');
ck(!/localStorage/.test(code) && /sessionStorage/.test(code), 'only sessionStorage, only for the kill switch');
{ const timers = (code.match(/setTimeout\s*\(/g) || []).length, chained = (code.match(/(beatT|guardT)\s*=\s*setTimeout\s*\(/g) || []).length; ck(timers > 0 && timers === chained, 'every setTimeout feeds a chain handle: ' + chained + '/' + timers);
  ck(/function stopChains\(\)\s*\{\s*tok\+\+;\s*clearTimeout\(guardT\);\s*clearTimeout\(beatT\)/.test(code), 'one stop for both chains');
  ck(/if \(cur < 1\) return/.test(code) && /cur < 2/.test(code), 'each chain ends when the level falls below its own'); }
ck(!/—|–/.test(srcRaw.replace(/\/\*[\s\S]*?\*\//g, '')), 'no em dash in the code');
{ const z = +(code.match(/z-index:(\d+)/) || [])[1]; ck(z > 0 && z < 34, 'z-index ' + z + ' is below the checkout pill (34), the bust cue (47), #dcdAtm (58) and banners'); }
ck(/pointer-events:none/.test(code) && /contain:strict/.test(code), 'overlay takes no taps');
ck(/prefers-reduced-motion:reduce/.test(code) && /animation:none/.test(code), 'reduced motion switches the pulse off');
ck(/AU\.on\s*!==\s*false/.test(code) && /AU\.ctx/.test(code), 'sound follows AU.on and AU.ctx');
ck(!/engine\.js|applyDart\s*\(|scoreAt\s*\(/.test(code), 'never touches scoring');
{ const m = /clear to|66%/.test(srcRaw); ck(m, 'centre stays clear (gradient clear to 66%)'); }
const bj = fs.readFileSync(path.join(dir, 'build.js'), 'utf8').split('\n');
ck(bj.filter(l => l.trim() === 's4pr,').length === 1, 'build.js lists s4pr once on its own line'); ck(/tc\/s4pressure\.js/.test(bj.join('\n')), 'build.js reads tc/s4pressure.js');
{ const i = bj.findIndex(l => l.trim() === 's4pr,'), a = bj.findIndex(l => l.trim() === 's4bu,'), b = bj.findIndex(l => l.trim() === 's4co,'); ck(i > a && i > b, 's4pr loads after s4bust (wraps land) and s4checkout'); }
console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-pressure (' + cases.length + ' level cases)'); process.exit(f.length ? 1 : 0);
