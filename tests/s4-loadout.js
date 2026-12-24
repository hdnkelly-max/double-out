// backlog 18: loadout station / Kit rack (tc/s4loadout.js). Pure node, no browser, no network. usage: node tests/s4-loadout.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = path.join(__dirname, '..', 'tc', 's4loadout.js'), src = fs.readFileSync(file, 'utf8'), M = require(file);
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.error('FAIL: ' + m); } };
const mk = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
// 1 flag: default on, per-tab sessionStorage, never localStorage
{ const ss = mk(); ck(M.readFlag({ search: '' }, ss) === true, 'default on');
  ck(M.readFlag({ search: '?load18=0' }, ss) === false && ss.m.tops_load18 === '0', '?load18=0 off, held in sessionStorage');
  ck(M.readFlag({ search: '' }, ss) === false, 'held for the tab session'); ck(M.readFlag({ search: '?load18=1' }, ss) === true, '?load18=1 back on');
  ck(M.readFlag({ search: '' }, null) === true, 'no sessionStorage: on'); ck(!/localStorage/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'code never touches localStorage'); }
// 2 model
const B = [{ id: 'assassin', n: 'Harrows Club Brass 22g' }, { id: 'neutron', n: 'Winmau Neutron 23g' }, { id: 'zen', n: 'Shot Zen Jutsu 23g' }];
const S = [{ id: 'short', n: 'Short', price: 0 }, { id: 'med', n: 'Medium', price: 0 }, { id: 'carbon', n: 'Carbon', price: 60 }];
const F = [{ id: 'standard', n: 'Standard', price: 0 }, { id: 'slim', n: 'Slim', price: 30 }];
const COS = { hat1: { n: 'Flat cap' }, wo1: { n: 'Walk-on' }, t1: { n: 'Champion' } };
const base = o => Object.assign({ save: {}, barrels: B, shafts: S, flights: F, cos: COS, unl: {} }, o);
{ let m = M.model(base({ save: { barrel: 'zen', owned: ['assassin', 'zen'], setup: { shaft: 'carbon' }, ownedSetup: ['shaft:carbon'], look: { wear: { hat: 'hat1' } } }, unl: { hat1: 1, wo1: 1 } }));
  const by = k => m.tiles.find(t => t.k === k);
  ck(m.tiles.map(t => t.k).join() === 'darts,shaft,flight,looks', 'four tiles: ' + m.tiles.map(t => t.k));
  ck(by('darts').name === 'Shot Zen Jutsu' && by('darts').total === 2 && by('darts').pegs.join() === 'false,true', 'darts: equipped lit, owned muted: ' + JSON.stringify(by('darts')));
  ck(by('shaft').name === 'Carbon' && by('shaft').total === 3 && by('shaft').pegs.filter(Boolean).length === 1, 'shaft owned = free + bought, one lit');
  ck(by('flight').name === 'Standard' && by('flight').total === 1, 'flight: unowned slim not counted');
  ck(by('looks').name === 'Flat cap' && by('looks').total === 2 && by('looks').pegs.join() === 'true,false', 'looks: one on of two unlocked');
  ck(M.sig(m) === M.sig(M.model(base({ save: { barrel: 'zen', owned: ['assassin', 'zen'], setup: { shaft: 'carbon' }, ownedSetup: ['shaft:carbon'], look: { wear: { hat: 'hat1' } } }, unl: { hat1: 1, wo1: 1 } }))), 'same save = same signature (no needless redraw)');
  const h = M.html(m); ck(/data-s4ld="shop"/.test(h) && /data-s4ld="setup"/.test(h) && /data-s4ld="looks"/.test(h), 'tiles open shop, setup, looks'); ck(!/data-hh=/.test(h), 'does not borrow the house hub data-hh hooks'); }
{ const m = M.model(base({ save: {} })); ck(m.tiles.length === 3 && m.tiles[0].name === 'Harrows Club Brass', 'thin save: starter darts, free parts, no looks tile'); }
{ const m = M.model(base({ save: { look: { title: 't1' } }, unl: {} })); const l = m.tiles.find(t => t.k === 'looks'); ck(l && l.name === 'Champion' && l.total === 1, 'an equipped look counts even if unl is empty'); }
{ for (const bad of [null, undefined, {}, { save: null }, { save: { owned: 'x', setup: 5, look: 3 } }]) { let ok = true; try { M.model(bad); } catch (e) { ok = false; } ck(ok, 'model never throws on ' + JSON.stringify(bad)); } }
{ const many = Array.from({ length: 20 }, (_, i) => ({ id: 'b' + i, n: 'B' + i })); const m = M.model(base({ barrels: many, save: { owned: many.map(b => b.id), barrel: 'b15' } })); ck(m.tiles[0].pegs.length === 8 && m.tiles[0].pegs.filter(Boolean).length === 1, 'pegs capped at 8 with one lit'); }
{ const m = M.model(base({ barrels: [{ id: 'razor', n: '<b>x</b> 24g' }], save: { barrel: 'razor' } })); ck(/ds_razor\.jpg/.test(M.html(m)) && /onerror/.test(M.html(m)), 'photo with a text fallback'); ck(!/<b>x<\/b>/.test(M.html(m)), 'names are escaped'); }
// 3 flag off installs nothing; flag on installs a station that survives a redraw and wraps UI.wire fail-safe
function page(q, withUI) {
  const ss = mk(), listeners = [], obs = [], styles = [];
  let h = null; const doc = { body: {}, documentElement: {}, head: { appendChild: e => styles.push(e) }, getElementById: id => (id === 'rbMain' ? main : id === 's4ld-css' ? styles[0] || null : null), createElement: t => makeEl(t), addEventListener: (n, f, c) => listeners.push([n, f, c]),
    querySelector: s => (s === '#rbApp .s4hh' ? h : null) }; const main = {};
  function makeEl(t) { const e = { tag: t, dataset: {}, className: '', children: [], attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, replaceWith(n) { const i = h.children.indexOf(this); if (i >= 0) h.children[i] = n; }, remove() { const i = h.children.indexOf(this); if (i >= 0) h.children.splice(i, 1); } }; return e; }
  const calls = []; const UI = withUI ? { wire: function () { calls.push([this, [...arguments]]); if (withUI === 'throw') throw new Error('boom'); return 'R'; } } : undefined;
  const win = { location: { search: q }, sessionStorage: ss, document: doc, addEventListener() {}, setTimeout, requestAnimationFrame: f => f(), MutationObserver: function (f) { this.observe = () => obs.push(f); }, TOPS_S3UI: UI, TC_API: { st: () => ({ unl: {} }), D: { COS: {} } }, console };
  win.window = win; const ctx = vm.createContext(Object.assign({ document: doc, URLSearchParams, console, setTimeout, save: { barrel: 'assassin', owned: ['assassin'] }, BARRELS: B, SHAFTS: S, FSHAPES: F }, { window: win }));
  Object.assign(ctx, win, { window: win });
  h = { children: [], querySelector(s) { return this.children.find(c => c.className === 's4ld') || null; }, appendChild(e) { this.children.push(e); } };
  doc.querySelector = s => (s === '#rbApp .s4hh' ? h : null); h.querySelector = function () { return this.children.find(c => c.className === 's4ld') || null; };
  vm.runInContext(src.replace(/\}\)\(typeof window !== 'undefined'[^\n]*$/, '})(window);'), ctx);
  return { win: ctx.window, listeners, obs, h, UI, calls, ss };
}
{ const p = page('?load18=0', true); ck(p.win.TOPS_LOADOUT && p.win.TOPS_LOADOUT.on === false, 'flag off: on=false'); ck(p.listeners.length === 0 && p.obs.length === 0, 'flag off: no listener, no observer'); ck(!p.h.children.length, 'flag off: nothing drawn'); }
{ const p = page('', true); ck(p.win.TOPS_LOADOUT && p.win.TOPS_LOADOUT.on === true, 'flag on');   p.h.children.length || p.win.TOPS_LOADOUT.paint(); ck(p.h.children.length === 1 && p.h.children[0].className === 's4ld', 'station drawn once into the hub');
  p.win.TOPS_LOADOUT.paint(); ck(p.h.children.length === 1, 'paint is idempotent');
  // hub redraw: the old .s4hh is replaced by a fresh one; UI.wire hook draws the station again
  p.h.children.length = 0; const r = p.win.TOPS_S3UI.wire.call({ me: 1 }, 'a', 'b'); ck(r === 'R', 'wire return kept'); ck(p.calls.length === 1 && p.calls[0][0].me === 1 && p.calls[0][1].join() === 'a,b', 'original ran once with its this and args');
  ck(p.h.children.length === 1, 'station re-attached after a redraw'); }
{ const p = page('', 'throw'); let err = null; try { p.win.TOPS_S3UI.wire(); } catch (e) { err = e; } ck(err && err.message === 'boom', 'a throwing original is rethrown'); ck(p.calls.length === 1, 'and ran once'); }
// 4 each tile asks the Shop for its own segment (the Shop remembers the last one): Darts opens on Darts even when it was left on Setup
{ const fnSrc = src.slice(src.indexOf('function go(kind)'), src.indexOf("doc.addEventListener('click'")); const run = (kind, cur) => { const hits = []; const win = { TOPS_RB: { open: t => hits.push('open ' + t) }, setTimeout: f => f() }, doc = { querySelector: s => { const m = /data-sub="(\w+)"/.exec(s); return { getAttribute: () => String(m[1] === cur), click: () => hits.push(m[1]) }; } }; new Function('win', 'doc', fnSrc + ';go(' + JSON.stringify(kind) + ')')(win, doc); return hits.join(); };
  ck(run('shop', 'setup') === 'open shop,darts', 'Darts tile leaves Setup: ' + run('shop', 'setup')); ck(run('shop', 'darts') === 'open shop', 'already on Darts: no second draw'); ck(run('setup', 'darts') === 'open shop,setup', 'Shaft and Flight tiles open Setup'); }
if (fail.length) { console.error(fail.length + ' failed'); process.exit(1); } console.log('s4-loadout ok');
