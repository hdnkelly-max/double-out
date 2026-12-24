// backlog 45: promotion ceremony venue preview + milestone record (tc/s4promo45.js). Pure node, no browser. usage: node tests/s4-promo45.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'), M = require(path.join(root, 'tc', 's4promo45.js'));
const src = fs.readFileSync(path.join(root, 'tc', 's4promo45.js'), 'utf8'), bld = fs.readFileSync(path.join(root, 'build.js'), 'utf8'), ci = fs.readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.error('FAIL: ' + m); } };
const store = () => { const d = {}; return { d, getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); } }; };

// kill switch: default on, per page load via sessionStorage, never localStorage
{ const s = store(); ck(M.readFlag('', s) === true, 'default on'); ck(M.readFlag('?promo45=0', s) === false, '?promo45=0 off'); ck(s.d.tops_promo45 === '0', 'held in session storage');
  ck(M.readFlag('?x=1', s) === false, 'off sticks for the tab'); ck(M.readFlag('?promo45=1', s) === true && s.d.tops_promo45 === '1', '?promo45=1 back on'); ck(M.readFlag('?promo45=0', null) === false, 'no storage still honours the query');
  ck(M.readFlag('', { getItem() { throw new Error('x'); } }) === true, 'a throwing store means on'); ck(!/localStorage/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'never localStorage'); }
// no audio, no haptics, no save writes
ck(!/AU\.|vibrate|persist\(|save\.|AudioContext|sfx/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'no audio, haptics or save access');
// tag colours: 2-3 red, 4 ivory outline, 5 thin red line, 6 gold; gold only at 6
[[0, 'plain'], [1, 'plain'], [2, 'red'], [3, 'red'], [4, 'ivory'], [5, 'line'], [6, 'gold']].forEach(([t, c]) => ck(M.tagClass(t) === c, 'tag ' + t + ' is ' + c));
// record: only known numbers
ck(M.record(null, 2, 1).join('|') === 'Level 3 of 7', 'no history: level only');
ck(M.record([], 1, 0).join('|') === 'Level 2 of 7', 'empty history: level only');
{ const h = [{ level: 0, fin: 'W' }, { level: 0, fin: 'QF' }, { level: 0, fin: 'W' }, null, 'junk', { level: 1, fin: 'W' }];
  ck(M.record(h, 1, 0).join('|') === 'Level 2 of 7|4 events played|2 wins at ' + 'the last level', 'record counts events and wins at the level left (no TIERS in node): ' + M.record(h, 1, 0).join('|'));
  ck(M.record([{ level: 0, fin: 'W' }], 1, 0).join('|') === 'Level 2 of 7|1 event played|1 win at the last level', 'singulars'); ck(M.record([{ level: 0, fin: 'W' }], 1, 0, [{ n: 'Pub league' }]).pop() === '1 win at Pub league', 'tier name from TIERS');
  ck(M.record([{ level: 0, fin: 'QF' }], 1, 0).length === 2, 'zero wins omitted'); }
ck(M.record([], 9, 8).length === 0 && M.record([], -1, 0).length === 0 && M.record([], 'x', 0).length === 0, 'unknown level gives nothing');
ck(M.rowsHtml({ tier: 3, venue: 'A<b>"x"', facts: [] }).indexOf('<b>"x"') < 0 && /&lt;b&gt;/.test(M.rowsHtml({ tier: 3, venue: 'A<b>"x"', facts: [] })), 'venue name escaped');
ck(M.rowsHtml({ tier: 3, venue: '', facts: [] }) === '', 'nothing known, nothing drawn');

// levels by the Circuit's names; no "Level n of 7" twice when the ceremony's crest already shows it
ck(M.record([{ level: 2, fin: 'W' }], 3, 2, [{}, {}, { n: 'Regional rep' }], [{}, {}, { n: 'Regional Opens' }]).pop() === '1 win at Regional Opens level', 'the card uses the Circuit level name, not the old league name');
ck(M.record([], 2, 1, null, null, true).length === 0 && M.record([{ level: 1, fin: 'W' }], 2, 1, null, null, true).join('|') === '1 event played|1 win at the last level', 'crest up: the level is not said twice');
// where the next event is: the real Circuit rules, on a copy, at every level a promotion can reach
{ const C = require(path.join(root, 'tc', 'circuit.js')), API = C.LEVELS ? C : C.TOPS_CIRCUIT || global.TOPS_CIRCUIT;
  ck(!!(API && API.LEVELS && API.calendar), 'circuit rules load in node');
  if (API && API.newCareer) { for (let i = 1; i < 7; i++) { const c = Object.assign(API.newCareer(), { level: i, week: 11, bank: 9000 }), before = JSON.stringify(c), s = M.nextStop(c, API, i);
      ck(s && s.where && API.LEVELS[i].events.some(e => e.where.replace('Henderson RSA', 'Tūī Downs RSA') === s.where), 'level ' + i + ' next stop is one of its own events: ' + JSON.stringify(s)); ck(JSON.stringify(c) === before, 'level ' + i + ': the circuit is not written'); ck(!s || !/Henderson RSA|Super League/.test(s.where + s.ev), 'no old venue names'); } }
  { const s = M.nextStop(Object.assign(API.newCareer(), { level: 6, week: 11, bank: 9000 }), API, 6); ck(s && /Palace/.test(s.where) && s.label === 'The stage', 'the Palace card names the Palace: ' + JSON.stringify(s)); }
  ck(M.nextStop({ level: 1 }, API, 3) === null && M.nextStop(null, API, 1) === null && M.nextStop({ level: 1 }, null, 1) === null, 'unknown next stop: null, never thrown'); }
ck(/p45-ev">Northland Open</.test(M.rowsHtml({ tier: 2, venue: 'Whangārei', ev: 'Northland Open', facts: [] })), 'event name under the venue');

// a fake card
function card(o = {}) {
  const cls = new Set(o.cls || ['s3-promo', 's5promo']), ev = {}, kids = [], lad = { children: [0, 1, 2, 3, 4, 5, 6].map(i => ({ classList: { contains: c => c === 'now' && i === (o.now == null ? 2 : o.now) } })), html: [], insertAdjacentHTML(w, h) { this.html.push([w, h]); } };
  const tag = { textContent: o.kick || 'Promoted', classList: { contains: c => c === 'k' && !!o.k } };
  const c = { dataset: {}, classList: { contains: x => cls.has(x), add: x => cls.add(x), remove: x => cls.delete(x) }, cls, lad, ev,
    querySelector: s => s === '.lad' ? (o.noLad ? null : lad) : s === '.tagp' ? (o.noTag ? null : tag) : s === '.s4pm-crest' ? (o.crest ? {} : null) : null,
    addEventListener: (n, f) => { ev[n] = f; }, removeEventListener: (n, f) => { if (ev[n] === f) delete ev[n]; } };
  return c;
}
const TI = [{ n: 'Pub league', venue: 'The Kauri Arms' }, { n: 'Club singles', venue: 'The RSA' }, { n: 'Regional rep', venue: 'Regional Super League' }, { n: 'DPNZ ProTour', venue: 'DPNZ ProTour' }, { n: 'T', venue: 'Trans-Tasman Championship' }, { n: 'P', venue: 'Players Championship · Wigan' }, { n: 'W', venue: 'Alexandra Palace · London' }];
const mkenv = (o = {}) => { const e = { reduce: !!o.reduce, tiers: o.noTiers ? null : TI, timers: [], imgs: [], circuit: () => o.circuit === undefined ? { history: [{ level: 1, fin: 'W' }, { level: 1, fin: 'SF' }] } : o.circuit,
  setTimer: (f, ms) => { e.timers.push({ f, ms }); return e.timers.length; }, clearTimer: () => {}, venueImg: (c, t) => e.imgs.push(t), observe: o.noObs ? undefined : (el, f) => { e.obsF = f; return { disconnect() { e.disc = true; } }; } }; return e; };

{ // promotion, no s4promo animation: rows at once
  const c = card({ now: 2 }), e = mkenv(), r = M.dress(c, e), h = c.lad.html[0] && c.lad.html[0][1] || '';
  ck(r === 'shown', 'plain promotion shows rows: ' + r); ck(c.lad.html[0][0] === 'afterend', 'rows go under the ladder'); ck(/Regional Super League/.test(h) && /p45-red/.test(h), 'venue and tier-2 red tag');
  ck(/Level 3 of 7/.test(h) && /2 events played/.test(h) && /1 win at Club singles/.test(h), 'record line: ' + h); ck(e.imgs.join() === '2', 'image asked for tier 2'); ck(!c.cls.has('p45-wait'), 'not held back');
  ck(M.dress(c, e) === 'skip' && c.lad.html.length === 1, 'dressing twice adds nothing'); }
{ const c = card({ now: 2, crest: true }), e = mkenv(); e.nextStop = i => ({ where: 'Whangārei', ev: 'Northland Open' }); M.dress(c, e); const h = c.lad.html[0][1]; ck(/Whangārei/.test(h) && !/Regional Super League/.test(h), 'the Circuit venue wins over the old league list'); ck(!/Level 3 of 7/.test(h) && /2 events played/.test(h), 'crest up: no second Level 3 of 7: ' + h); }
{ // with the existing animation running: held, then revealed on its end
  const c = card({ cls: ['s5promo', 's4pm'] }), e = mkenv(); ck(M.dress(c, e) === 'wait-shown' && c.cls.has('p45-wait'), 'held while the ceremony runs');
  ck(e.timers.some(t => t.ms === 2800), 'fallback reveal at 2.8 s'); ck(typeof c.ev.pointerdown === 'function', 'a tap reveals');
  c.cls.add('s4pm-end'); e.obsF(); ck(!c.cls.has('p45-wait') && e.disc && !c.ev.pointerdown, 'revealed at the end, listener and observer released'); }
{ const c = card({ cls: ['s5promo', 's4pm'] }), e = mkenv(); M.dress(c, e); e.timers.find(t => t.ms === 2800).f(); ck(!c.cls.has('p45-wait'), 'fallback timer reveals'); }
{ const c = card({ cls: ['s5promo', 's4pm'] }), e = mkenv(); M.dress(c, e); c.ev.pointerdown({}); ck(!c.cls.has('p45-wait'), 'tap reveals (and is not stopped: handler returns nothing)'); }
{ const c = card({ cls: ['s5promo', 's4pm'] }), e = mkenv({ noObs: true }); M.dress(c, e); e.timers.find(t => t.ms === 2800).f(); ck(!c.cls.has('p45-wait'), 'no observer: timer still reveals'); }
{ const c = card({ cls: ['s5promo', 's4pm'] }), e = mkenv({ reduce: true }); ck(M.dress(c, e) === 'shown' && !c.cls.has('p45-wait') && !e.timers.length, 'reduced motion: just there'); }
{ const c = card({ cls: ['s5promo', 's4pm', 's4pm-end'] }), e = mkenv(); ck(M.dress(c, e) === 'shown', 'ceremony already ended: shown'); }
{ const c = card({ kick: 'Moved down' }), e = mkenv(); ck(M.dress(c, e) === 'quiet' && !c.lad.html.length && !e.imgs.length, 'a demotion stays quiet'); }
{ const c = card({ k: true }), e = mkenv(); ck(M.dress(c, e) === 'quiet', 'the .k (demotion) tag stays quiet'); }
{ const c = card({ cls: ['s3-promo'] }); ck(M.dress(c, mkenv()) === 'wait', 'not yet dressed: look again'); ck(M.dress(card({ cls: ['x'] }), mkenv()) === 'skip', 'other sheets ignored'); }
{ ck(M.dress(card({ noLad: true }), mkenv()) === 'wait', 'no ladder yet: wait'); ck(M.dress(card({ noTag: true }), mkenv()) === 'wait', 'no tag yet: wait'); ck(M.dress(card({ now: -1 }), mkenv()) === 'noladder', 'no current rung: untouched'); }
{ const c = card(), e = mkenv({ noTiers: true }); M.dress(c, e); const h = c.lad.html[0][1]; ck(!/p45-v/.test(h) && /Level 3 of 7/.test(h), 'no TIERS: record only, no venue row'); }
{ const c = card(), e = mkenv({ circuit: null }); M.dress(c, e); ck(/Level 3 of 7/.test(c.lad.html[0][1]) && !/event/.test(c.lad.html[0][1]), 'no save: level only'); }
{ const c = card({ now: 6 }); M.dress(c, mkenv()); ck(/p45-gold/.test(c.lad.html[0][1]), 'Palace tag is gold'); }
{ // never throws into the game
  const bad = mkenv(); bad.circuit = () => { throw new Error('boom'); }; let t = 0; try { M.dress(card(), bad); bad.venueImg = () => { throw new Error('x'); }; M.dress(card(), bad); M.dress(null, bad); M.dress({ classList: { contains() { throw new Error('y'); } } }, bad); } catch (e) { t = 1; } ck(!t, 'dress never throws');
  const c = card(); c.lad.insertAdjacentHTML = () => { throw new Error('z'); }; ck(M.dress(c, mkenv()) === 'error' && !c.cls.has('p45-wait'), 'a failure leaves no hidden rows'); }

// wiring: one line in page0Mods, tests in ci, the existing module untouched, assets for every tier
{ const lines = bld.split('\n'), i = lines.findIndex(l => l.startsWith('const page0Mods=[')), j = lines.findIndex((l, k) => k > i && l.startsWith('];'));
  ck(lines.slice(i, j).filter(l => l.trim() === 's4p45,').length === 1, 'one s4p45 line in page0Mods'); ck(/const s4p45=fs\.existsSync\('tc\/s4promo45\.js'\)/.test(bld), 's4p45 defined'); }
ck(/FAST: "[^"]*\bs4-promo45\.js\b/.test(ci) && /TEST_SECS: "[^"]*\bs4-promo45\.js:\d+/.test(ci), 'in ci FAST and TEST_SECS');
for (let t = 0; t < 7; t++) ck(fs.existsSync(path.join(root, 's3', 'assets', 'rb', 'venue_t' + t + '.jpg')), 'venue_t' + t + '.jpg exists in the repo art');
try { cp.execFileSync('git', ['diff', '--quiet', 'origin/src', '--', 'tc/s4promo.js', 'tc/s4promo.css', 'tests/s4-promo.js'], { cwd: root }); } catch (e) { if (e.status === 1) ck(false, 'existing s4promo files must not change'); }
ck(/s4promo45\.css/.test(bld), 'css built in');
if (fail.length) { console.log('s4-promo45 FAIL (' + fail.length + ')'); process.exit(1); } console.log('s4-promo45 PASS');
