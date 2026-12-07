// Phone inbox model (doc 139 s5): add, dedupe, cap, state, expiry, no mutation. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const I = require(path.join(dir, 'tc/s4inbox.js')); const f = [];
const M = (id, at, o) => Object.assign({ id, at, kind: 'news', title: 'T' + id, body: 'b', from: { id: 'x', name: 'X' } }, o || {});
let l = []; const a1 = I.add(l, M('a', 100)); if (!a1.added || a1.list.length !== 1 || a1.list[0].state !== 'new') f.push('add'); l = a1.list;
if (I.add(l, M('a', 200)).added || I.add(l, M('a', 200)).list.length !== 1) f.push('same id twice is a no-op');
l = I.add(l, M('b', 300)).list; if (l[0].id !== 'b') f.push('newest first');
if (I.add(l, { id: 'z', kind: 'spam', title: 'x' }).added || I.add(l, { kind: 'news', title: 'x' }).added || I.add(l, M('e', 1, { title: '', body: '' })).added || I.add(l, null).added) f.push('bad messages are refused');
const long = I.make(M('c', 1, { title: 'x'.repeat(200), body: 'y'.repeat(900) })); if (long.title.length !== 60 || long.body.length !== 280) f.push('lengths capped');
const snap = JSON.stringify(l); const r = I.read(l, 'b'); if (JSON.stringify(l) !== snap) f.push('input mutated'); if (r.find(m => m.id === 'b').state !== 'read' || I.unread(r) !== 1) f.push('read');
const sp = M('s', 400, { kind: 'sponsor', action: { kind: 'offer', ref: 'sp1', label: 'View offer' }, expires: 1000 }); l = I.add(r, sp).list;
if (I.actionable(l, 500).length !== 1 || I.actionable(l, 1000).length !== 0) f.push('expired offer is not actionable'); if (I.view(l, 1500).find(m => m.id === 's').action !== null || !I.view(l, 1500).find(m => m.id === 's').expired) f.push('view drops expired action');
const d = I.done(l, 's'); if (d.find(m => m.id === 's').state !== 'done' || I.actionable(d, 500).length !== 0) f.push('done'); if (I.read(d, 's').find(m => m.id === 's').state !== 'done') f.push('done stays done');
if (I.view(d, 0).find(m => m.id === 's').action !== null) f.push('done drops the action');
// cap: 200, oldest finished goes first, an unread offer with an action stays
let big = []; const keep = M('keep', 1, { kind: 'rival', action: { kind: 'rival', ref: 'r', label: 'Open' } }); big = I.add(big, keep).list;
for (let i = 0; i < 260; i++) big = I.add(big, M('m' + i, 1000 + i)).list; if (big.length !== 200) f.push('cap ' + big.length); if (!big.some(m => m.id === 'keep')) f.push('an unread action is the last to go'); if (big[0].id !== 'm259') f.push('newest kept');
if (I.byKind(big, 'rival').length !== 1) f.push('byKind'); if (I.clean('nope').length !== 0 || I.clean([null, 5, {}]).length !== 0) f.push('clean junk');
if (I.matePreset(0) !== 'Rematch?' || I.matePreset(99) !== null || I.MATE_PRESETS.length !== 5) f.push('mate presets are a fixed list');
let fl = []; for (let i = 0; i < 8; i++) fl = I.add(fl, { id: 'ml' + i, at: 1000 + i, kind: 'mate', title: 'Rematch?', from: { id: 'joel', name: 'Joel' } }).list; if (fl.length !== 5) f.push('mate flood limited to 5 an hour ' + fl.length);
if (I.add(fl, { id: 'ml9', at: 1000 + 3600000 * 2, kind: 'mate', title: 'Rematch?', from: { id: 'joel', name: 'Joel' } }).list.length !== 6) f.push('limit is per hour'); if (I.add(fl, { id: 'o1', at: 1010, kind: 'mate', title: 'Rematch?', from: { id: 'phil', name: 'Phil' } }).list.length !== 6) f.push('limit is per sender');
const src = require('fs').readFileSync(path.join(dir, 'tc/s4inbox.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//, ''); if (/persist\(|localStorage|\bS\./.test(src)) f.push('inbox module must not touch saves');
if (f.length) { console.log('FAIL s4-inbox:\n- ' + f.join('\n- ')); process.exit(1); } console.log('PASS s4-inbox');
