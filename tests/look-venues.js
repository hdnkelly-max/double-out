// The Blender rooms (s4/look/venues): every room that ships is complete, matches CONTRACT.md, keeps its size caps, and the old painted plate gives way to it. No browser.
const fs = require('fs'), vm = require('vm'), D = 's4/look/venues/'; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const size = f => { const b = fs.readFileSync(f), t = b.toString('latin1', 12, 16); if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; };
const files = fs.existsSync(D) ? fs.readdirSync(D) : [], KB = f => fs.statSync(D + f).size / 1024;
const want = { opens: 1, dpnz: 1 };
for (const k of Object.keys(want)) {
  const need = ['walk', 'oche', 'pane', 'card', 'env'].map(v => `${k}_${v}.webp`); need.push(k + '.json'); for (const v of ['walk', 'oche', 'pane']) for (const l of ['a', 'b', 'd']) need.push(`${k}_${v}_${l}.webp`);
  for (const f of need) ok(files.includes(f), 'missing ' + f); if (need.some(f => !files.includes(f))) continue;
  const dim = { walk: [1290, 2293], oche: [1290, 2293], pane: [1290, 1130], card: [1290, 726], env: [512, 256] }, cap = { walk: 420, oche: 420, pane: 420, card: 160, env: 40, a: 90, b: 90, d: 40 };
  for (const v in dim) { const f = `${k}_${v}.webp`, s = size(D + f); ok(s[0] === dim[v][0] && s[1] === dim[v][1], f + ' is ' + s); ok(KB(f) <= cap[v] + .5, f + ' ' + KB(f).toFixed(0) + ' KB'); }
  for (const v of ['walk', 'oche', 'pane']) for (const l of ['a', 'b', 'd']) ok(KB(`${k}_${v}_${l}.webp`) <= cap[l] + .5, `${k}_${v}_${l} too big`);
  const j = JSON.parse(fs.readFileSync(D + k + '.json', 'utf8')); ok(j.curve && j.curve.type === 'exp' && j.curve.p === .5, k + ' curve'); ok(j.groups && j.groups.rest === 'full' && j.groups.a && j.groups.b, k + ' groups');
  for (const l of ['key', 'rim', 'fill']) { const x = j[l]; ok(x && Math.abs(Math.hypot(...x.dir) - 1) < .02 && x.intensity > 0 && x.color.length === 3, k + ' ' + l); } ok(j.key.dir[2] > 0 && j.rim.dir[2] < 0, k + ': key in front of the player, rim behind him'); ok(j.white > .3 && j.white < 1, k + ' white ' + j.white);
}
const run = (look, list) => { const w = { TOPS_LOOK: look, TOPS_LOOK_FILES: list, TOPS_MBP: p => 'old:' + p }; vm.runInNewContext(fs.readFileSync('tc/look/11venues.js', 'utf8'), { window: w, Set, String }); return w.TOPS_MBP; };
const L = ['venues/dpnz_walk.webp']; ok(run(true, L)('s3/plates/dpnz_walk.webp?v=1') === 's4/look/venues/dpnz_walk.webp?v=1', 'new plate not used'); ok(run(true, L)('s3/plates/tt_walk.webp') === 'old:s3/plates/tt_walk.webp', 'a room that has not landed must keep the old plate'); ok(run(false, L)('s3/plates/dpnz_walk.webp') === 'old:s3/plates/dpnz_walk.webp', '?look=0 must keep the old plate'); ok(run(true, [])('x.png') === 'old:x.png', 'other pictures untouched');
console.log(bad ? bad + ' failed' : 'look-venues: all passed'); process.exit(bad ? 1 : 0);
