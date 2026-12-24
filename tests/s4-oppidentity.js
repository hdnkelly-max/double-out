// backlog 22: opponent identity (tc/s4oppidentity.js). Pure node, no browser: pure line building, the kill switch, and the browser glue on a tiny fake DOM.
// usage: node tests/s4-oppidentity.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = path.join(__dirname, '..', 'tc', 's4oppidentity.js'), src = fs.readFileSync(file, 'utf8');
const M = require(file);
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.error('FAIL: ' + m); } };
const mk = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

// 1 flag: default on, ?opp22=0 off and held in sessionStorage only, ?opp22=1 back on, no storage = on
{ const ss = mk(); ck(M.readFlag({ search: '' }, ss) === true, 'default on');
  ck(M.readFlag({ search: '?opp22=0' }, ss) === false && ss.m.tops_opp22 === '0', 'kill switch off, held in sessionStorage');
  ck(M.readFlag({ search: '' }, ss) === false, 'held for the tab session');
  ck(M.readFlag({ search: '?opp22=1' }, ss) === true, 'turns back on');
  ck(M.readFlag({ search: '' }, null) === true, 'no sessionStorage: on');
  ck(!/localStorage/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'never uses localStorage'); }

// 2 the line
{ const l = M.line({ temper: 'Ice', row: { p: 12, w: 9, l: 3 } });
  ck(l === 'Ice · Slow, even breaths · 9–3 this season', 'full line: ' + l);
  ck(M.line({ temper: 'Hothead' }) === 'Hothead · Quick, snappy visits', 'no record yet: temperament and tempo only');
  ck(M.line({ temper: 'Ice', row: { p: 0, w: 0, l: 0 } }).indexOf('season') < 0, 'no matches played: no record shown');
  ck(M.line({ temper: 'Nope' }) === '', 'unknown temperament and nothing else: empty line, nothing drawn');
  ck(M.line({ temper: 'Grinder', row: { p: 2, w: NaN, l: 1 } }).indexOf('season') < 0, 'junk numbers never shown');
  const long = M.line({ temper: 'Showman', rival: 'emerging', row: { p: 30, w: 20, l: 10 } });
  ck(long.length <= M.MAXC, 'fits the budget: ' + long); ck(/^Rival in the making/.test(long) && /Showman/.test(long), 'rival tag and temperament kept when tempo goes: ' + long);
  ck(M.line({ temper: 'Ice', rival: 'nemesis', skipRival: true }).indexOf('nemesis') < 0, 'skipRival hides the tag');
  ck(M.line({ temper: 'Ice', rival: 'nemesis' }).startsWith('Your nemesis'), 'rival tag leads');
  const tiny = M.line({ temper: 'Showman', rival: 'emerging', row: { p: 3, w: 1, l: 2 } }, 12); ck(tiny === 'Showman', 'tight budget keeps only the temperament: ' + tiny);
  ['nemesis', 'banker', 'shadow', 'emerging'].forEach(k => ck(M.RIVAL[k], 'label for ' + k));
  ['Hothead', 'Ice', 'Grinder', 'Showman'].forEach(k => ck(M.TEMPO[k], 'tempo for ' + k)); }

// 3 browser glue on a fake window and DOM
function el(cls, text) { const e = { cls: cls ? cls.split(' ') : [], text: text || '', kids: [], parent: null, className: '', _q: {} };
  e.querySelector = s => e._q[s] || (s === '.oi22' ? (e.kids.find(k => k.className === 'oi22') || null) : null); e.closest = () => e; e.appendChild = k => { e.kids.push(k); k.parent = e; return k; };
  e.insertBefore = (k, ref) => { e.kids.splice(e.kids.indexOf(ref), 0, k); k.parent = e; return k; };
  e.after = k => { const p = e.parent; if (p) p.kids.splice(p.kids.indexOf(e) + 1, 0, k); k.parent = p; };
  Object.defineProperty(e, 'textContent', { get: () => e.text, set: v => { e.text = v; } }); return e; }
function world(o = {}) {
  const W = { logs: [], obs: [], handlers: {}, calls: [] };
  const card = el('card'), go = el('go'), fact = el('fact', o.fact || 'First meeting'), hdr = el('t', o.boss ? 'Mini boss' : 'Group match');
  card.kids = [fact, go]; card._q = { '.go': go, '.fact': fact, '.hdr .t': hdr }; W.card = card;
  const intro = el('intro'); intro._q = { '.card': card }; card.closest = () => intro;
  const chalk = el('chalk'), vs = el('vs'), sledge = el('sledge'), small = el('', 'Deano Marsh'); chalk.kids = [vs]; vs.parent = chalk; chalk.parentNode = { querySelector: s => (s === '.sledge small' ? small : null) };
  chalk._q = { '.vs': vs }; W.chalk = chalk;
  const doc = { body: {}, head: { appendChild: e => { W.css = e; } }, documentElement: {}, getElementById: () => null, createElement: () => el(''),
    querySelector: s => (s === '#s4Intro .card' ? (W.introUp ? card : null) : s === '#walkBox .chalk' ? (W.walkUp ? chalk : null) : null), addEventListener: () => {} };
  const orig = function () { W.calls.push([this, [].slice.call(arguments)]); if (o.throws) throw new Error('boom'); return 'ret'; };
  const win = { location: { search: o.search || '' }, sessionStorage: mk(), addEventListener: (n, f) => { W.handlers[n] = f; }, TOPS_LOG: { log: (e, d) => W.logs.push([e, d]) } };
  const sb = { URLSearchParams, window: win, document: doc, globalThis: win, console, MutationObserver: function (f) { W.obs.push(f); this.observe = () => {}; },
    introCard: orig, career: () => ({ season: { table: [{ name: 'You', you: true, p: 5, w: 5, l: 0 }, { name: 'Deano Marsh', p: 12, w: 9, l: 3 }] } }),
    oppProfile: n => ({ name: n, temper: 'Hothead', habit: 'Chalks his fingers between every dart.' }) };
  if (o.rival) win.TOPS_LIVING = { rivalFor: n => (n === 'Deano Marsh' ? { kind: o.rival } : null) };
  sb.__wrapGet = () => sb.introCard; vm.createContext(sb); vm.runInContext(src + '\n;globalThis.__ic = introCard;', sb); W.sb = sb; W.win = win; W.orig = orig; W.doc = doc; W.intro = intro; return W;
}
{ // flag off installs nothing
  const W = world({ search: '?opp22=0' }); ck(W.win.TOPS_OPPID && W.win.TOPS_OPPID.on === false, 'off: marker only'); ck(W.sb.introCard === W.orig, 'off: introCard not wrapped'); ck(W.obs.length === 0, 'off: no observer'); }
{ // wrap is fail-safe: original once, own this/args, return kept
  const W = world(); const wrapped = vm.runInContext('introCard', W.sb); ck(wrapped !== W.orig, 'on: wrapped');
  const self = { id: 1 }, p1 = { name: 'Deano Marsh', ai: true }, opts = { mode: 'career' };
  const r = wrapped.call(self, {}, p1, opts); ck(r === 'ret', 'return kept'); ck(W.calls.length === 1 && W.calls[0][0] === self && W.calls[0][1][1] === p1 && W.calls[0][1][2] === opts, 'original ran once with own this and args');
  const W2 = world({ throws: true }); const w2 = vm.runInContext('introCard', W2.sb); let thrown = null; try { w2.call(null, {}, p1, opts); } catch (e) { thrown = e; }
  ck(thrown && thrown.message === 'boom', 'exception rethrown'); ck(W2.win.TOPS_OPPID._pend() === null, 'no pending identity when the original threw'); }
{ // the intro card gets one line before TAP TO START; nothing for practice, money, online, friends
  const W = world({ rival: 'nemesis' }); const w = vm.runInContext('introCard', W.sb);
  w({}, { name: 'Deano Marsh', ai: true }, { mode: 'career' }); ck(W.win.TOPS_OPPID._pend() && W.win.TOPS_OPPID._pend().name === 'Deano Marsh', 'pending set for a career AI opponent');
  W.introUp = true; W.win.TOPS_OPPID.inject(); const ids = W.card.kids.filter(k => k.className === 'oi22');
  ck(ids.length === 1, 'one line added'); ck(W.card.kids.indexOf(ids[0]) === W.card.kids.length - 2, 'sits above TAP TO START (the .go row)');
  ck(ids[0].text === 'Your nemesis · Hothead · 9–3 this season', 'line text: ' + ids[0].text);
  W.win.TOPS_OPPID.inject(); ck(W.card.kids.filter(k => k.className === 'oi22').length === 1, 'never doubles'); ck(W.win.TOPS_OPPID._pend() === null, 'pending cleared');
  ck(W.logs.some(l => l[0] === 'opp22_intro'), 'logged'); }
[{ mode: 'career', practice: true }, { mode: 'career', money: true }, { mode: 'career', drill: true }, { mode: 'friend' }].forEach((op, i) => {
  const W = world(); const w = vm.runInContext('introCard', W.sb); w({}, { name: 'Deano Marsh', ai: true }, op); W.introUp = true; W.win.TOPS_OPPID.inject(); ck(!W.card.kids.some(k => k.className === 'oi22'), 'no line for excluded mode #' + i); });
{ const W = world(); const w = vm.runInContext('introCard', W.sb); w({}, { name: 'Mate', ai: false }, { mode: 'career' }); W.introUp = true; W.win.TOPS_OPPID.inject(); ck(!W.card.kids.some(k => k.className === 'oi22'), 'no line for a human opponent'); }
{ const W = world({ rival: 'nemesis', fact: 'Your nemesis · you trail 1–3' }); const w = vm.runInContext('introCard', W.sb); w({}, { name: 'Deano Marsh', ai: true }, { mode: 'career' }); W.introUp = true; W.win.TOPS_OPPID.inject();
  const l = W.card.kids.find(k => k.className === 'oi22'); ck(l && l.text.indexOf('nemesis') < 0, 'a key fact that already names the rivalry is not repeated'); }
{ const W = world({ rival: 'nemesis', boss: true }); const w = vm.runInContext('introCard', W.sb); w({}, { name: 'Deano Marsh', ai: true }, { mode: 'career' }); W.introUp = true; W.win.TOPS_OPPID.inject();
  const l = W.card.kids.find(k => k.className === 'oi22'); ck(l && l.text.indexOf('nemesis') < 0, 'mini boss card keeps its stakes: no rival tag'); }
{ const W = world(); const w = vm.runInContext('introCard', W.sb); w({}, { name: 'Deano Marsh', ai: true }, { mode: 'career' }); W.handlers['s4intro:done'](); ck(W.win.TOPS_OPPID._pend() === null, 's4intro:done drops a pending identity'); }
{ // a missing source costs only its own part
  const W = world(); W.sb.career = () => { throw new Error('no career'); }; const x = W.win.TOPS_OPPID.gather('Deano Marsh'); ck(x.temper === 'Hothead' && x.row === null, 'career throws: temperament still read, no record'); }
{ // tonight card: line and habit under the faces; once only
  const W = world(); W.walkUp = true; W.win.TOPS_OPPID.inject(); const k = W.chalk.kids.map(x => x.className);
  ck(k.join() === ',oi22,oi22h'.replace(/^,/, '') || k.join() === 'oi22,oi22h' || k.slice(1).join() === 'oi22,oi22h', 'tonight card gets line then habit: ' + k.join());
  W.win.TOPS_OPPID.inject(); ck(W.chalk.kids.filter(x => x.className === 'oi22').length === 1, 'tonight card once only'); }
// 4 presentation only: the file holds no write to the save and no AI hook
{ const code = src.replace(/\/\*[\s\S]*?\*\//g, ''); ck(!/\bsave\s*[.\[]/.test(code) && !/persist\s*\(/.test(code), 'never touches the save'); ck(!/\b(aiThrow|aiSigMult|aiPress|sigmaFor|S\.p\b)/.test(code), 'no AI or throw hook'); }
process.exitCode = fail.length ? 1 : 0; console.log(fail.length ? fail.length + ' failed' : 'ok: opponent identity');
