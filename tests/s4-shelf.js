// Shelf rules (tc/s4tview.js shelfSlots / shelfSplit). Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, 'tc/s4tview.js'), 'utf8'))(m, m.exports); const V = m.exports; const f = [];
const want = [3, 5, 7, 9, 11, 13, 15, 15]; want.forEach((w, u) => { if (V.shelfSlots(u) !== w) f.push('slots(' + u + ')=' + V.shelfSlots(u) + ' want ' + w); });
if (V.shelfSlots(-2) !== 3 || V.shelfSlots(NaN) !== 3 || V.shelfSlots('x') !== 3 || V.shelfSlots(99) !== 15) f.push('slots clamps');
const mk = n => Array.from({ length: n }, (_, i) => ({ id: 'ev_t' + i }));
for (let u = 0; u <= 6; u++) for (const n of [0, 1, 3, 5, 12, 30]) { const r = mk(n), s = V.shelfSplit(r, u), all = [...s.plinth, ...s.wall, ...s.cabinet];
  if (all.length !== n || new Set(all).size !== n) f.push('each trophy once: u' + u + ' n' + n); if (s.wall.length !== Math.min(n, V.shelfSlots(u))) f.push('wall size u' + u + ' n' + n);
  if (n && s.wall[0] !== r[0]) f.push('newest first'); if (s.cabinet.length && s.cabinet[0] !== r[s.wall.length]) f.push('cabinet keeps order'); }
const w = [{ id: 'ev_a' }, { id: 'worlds' }, { id: 'ev_b' }], s = V.shelfSplit(w, 0);
if (s.plinth.length !== 1 || s.plinth[0].id !== 'worlds' || s.wall.some(g => g.id === 'worlds') || s.wall.length !== 2) f.push('World Champion on the plinth, off the shelf');
if (JSON.stringify(V.shelfSplit(null, 2)) !== '{"plinth":[],"wall":[],"cabinet":[]}') f.push('null input');
if (f.length) { console.log('s4-shelf FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-shelf PASS');
