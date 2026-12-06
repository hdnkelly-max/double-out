// Commentary captions (walk-on strip): five triggers, four lines each, chosen from the match log, rules on the words. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const L = require(path.join(dir, 'tc/living.js')); const CAP = L.CAP, cf = L.captionFor;
const trigs = ['rival', 'avenge', 'streak', 'slump', 'repeat'];
if (JSON.stringify(Object.keys(CAP).sort()) !== JSON.stringify(trigs.slice().sort())) f.push('want exactly the 5 triggers');
trigs.forEach(t => { if (!CAP[t] || CAP[t].length !== 4) f.push(t + ' needs 4 lines'); });
const lines = [].concat(...trigs.map(t => CAP[t] || [])); if (new Set(lines).size !== lines.length) f.push('duplicate line');
lines.forEach(s => { if (/\d|[$£€%]/.test(s)) f.push('number or money in: ' + s); if (/[—–]|--/.test(s)) f.push('dash in: ' + s); if (/["'‘’“”]/.test(s)) f.push('quote in: ' + s); if (s.length > 34) f.push('too long (' + s.length + '): ' + s); if (!/[.!?]$/.test(s)) f.push('no full stop: ' + s); });
const m = (opp, won) => ({ wk: 1, ev: 'e', rd: 'G', opp, won, lg: [3, 1] });
const k0 = { mlog: [], rivals: null };
const T = (k, opp, want, label) => { const r = cf(k, opp, null); if (want === null ? r !== null : (!r || r.trig !== want)) f.push(label + ': want ' + want + ' got ' + (r && r.trig)); };
if (cf(k0, 'Rangi', null) !== null) f.push('never met and no run: no caption (the intro card says it)');
T({ mlog: [m('Rangi', false)] }, 'Rangi', 'avenge', 'lost last time');
T({ mlog: [m('Rangi', true)] }, 'Rangi', 'repeat', 'won last time');
T({ mlog: [m('A', false), m('B', false)] }, 'Rangi', 'slump', 'lost two in a row');
T({ mlog: [m('A', true), m('B', false)] }, 'Rangi', null, 'one loss is not a slump');
T({ mlog: [m('A', true), m('B', true)] }, 'Rangi', null, 'two wins is not a streak');
T({ mlog: [m('A', true), m('B', true), m('C', true)] }, 'Rangi', 'streak', 'three wins');
T({ mlog: [m('A', true), m('B', true), m('C', true)] }, 'A', 'streak', 'streak outranks repeat');
T({ mlog: [m('Rangi', false), m('Rangi', true)] }, 'Rangi', 'repeat', 'lost then won');
T({ mlog: [m('Rangi', true), m('Rangi', false)] }, 'Rangi', 'avenge', 'won then lost');
T({ mlog: [m('A', true)], rivals: { nemesis: { oppId: 'Rangi' } } }, 'Rangi', 'rival', 'nemesis');
T({ mlog: [m('Rangi', false)], rivals: { banker: { oppId: 'Rangi' } } }, 'Rangi', 'rival', 'rival outranks avenge');
if (cf(k0, 'Rangi & Moana', null) !== null || cf(k0, '', null) !== null || cf(null, 'x', null) !== null || cf({ mlog: 'junk' }, 'x', null) !== null) f.push('pairs, empty names, no state and junk logs');
/* no line twice in a row: the same opponent and log, last shown line passed back in */
trigs.forEach(t => { const k = t === 'slump' ? { mlog: [m('A', false), m('B', false)] } : t === 'avenge' ? { mlog: [m('Z', false)] } : t === 'repeat' ? { mlog: [m('Z', true), m('Y', false)] } : t === 'rival' ? { mlog: [], rivals: { nemesis: { oppId: 'Z' } } } : { mlog: [m('A', true), m('B', true), m('C', true)] }; const a = cf(k, 'Z', null); const b = cf(k, 'Z', a.key); if (a.key === b.key) f.push(t + ' repeated its line'); if (a.text.length < 5) f.push(t + ' empty'); });
/* it never writes the save or the log */
const k1 = { mlog: [m('Rangi', true)], rivals: null }, snap = JSON.stringify(k1); cf(k1, 'Rangi', null); if (JSON.stringify(k1) !== snap) f.push('captionFor must not write the save');
const core = require('fs').readFileSync(path.join(dir, 'tc/core.js'), 'utf8');
if (!/tc-wk-cap/.test(core) || !/TOPS_LIVING\.caption\(/.test(core)) f.push('walk-on strip must carry the caption');
if (!/opts\.mode === 'career' && !opts\.online && !opts\.tcExh/.test(core)) f.push('captions are Circuit singles only (not exhibitions, not online)');
if (f.length) { console.log('s4-commentary FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-commentary PASS');
