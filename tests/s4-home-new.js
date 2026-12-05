// New homes (Shed, Penthouse, Lodge; doc 101). Node only. usage: node tests/s4-home-new.js [dir]
//  - a pick (career().home.alt) only chooses the painted room: tier, bank, items, repairs and the save shape are untouched; bad values read as none
//  - Shack and Flat (and every ladder stage) keep their plates and hotspot sidecars
//  - per-home anchors (s3/town/art/home/home_new.json): the 3x2 frames are a clean grid inside the plate, the cabinet / shelves / door / rug are
//    boxes in the plate, the Card Room arrow sits on the door, the verified upgrade zones sit in the plate and clear of the objects
//  - the sidecar hot.json files, the data file and the inline first-paint table in tc/s4house.js say the same numbers
//  - plates: webp, 1280x853 (3:2), about the size of the existing plates; the flag is OFF unless ?homenew=1 was set (read in tc/s4house.js)
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const ok = (c, m, d) => { if (!c) f.push(m + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
const C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')); C.setS4(true); H.useCircuit(C);
const car = (bank, o) => Object.assign({ bank, circuit: C.newCareer({ week: 3, bank }) }, o || {});
// the pick
let c = car(5000); ok(H.altOf(c) === null, 'a new career has no pick'); const snap = JSON.stringify([c.bank, H.view(c).tier, H.view(c).items.map(i => i.now), H.repairs(c).length]);
['shed', 'penthouse', 'lodge'].forEach(k => { const r = H.setAlt(c, k); ok(r.ok && H.altOf(c) === k && c.home.alt === k, 'pick ' + k, r); ok(JSON.stringify([c.bank, H.view(c).tier, H.view(c).items.map(i => i.now), H.repairs(c).length]) === snap, 'a pick changes no money, tier, items or repairs (' + k + ')'); });
ok(!H.setAlt(c, 'manor').ok && H.altOf(c) === 'lodge', 'an unknown home (manor) is refused and keeps the pick'); ok(!H.setAlt(c, 7).ok, 'junk refused');
ok(H.setAlt(c, null).ok && H.altOf(c) === null && !('alt' in c.home), 'null clears the pick');
c = car(500, { home: { tier: 2, alt: 'bogus' } }); ok(H.altOf(c) === null, 'a bad stored pick reads as none'); c = car(500, { home: { tier: 2, alt: 'penthouse' } }); ok(H.altOf(c) === 'penthouse' && H.view(c).tier === 2, 'a stored pick reads back, the stage stays');
ok(JSON.stringify(H.NEWHOMES) === '["shed","penthouse","lodge"]', 'the three new homes, in order', H.NEWHOMES);
// the ladder's own art is untouched
const A = 's3/town/art/home/'; H.HOMES.forEach(h => { ok(fs.existsSync(path.join(dir, A + 'home_int_' + h.id + '.webp')) && fs.existsSync(path.join(dir, A + 'home_int_' + h.id + '.hot.json')), 'ladder stage keeps its plate and hotspots: ' + h.id); });
// anchors
const D = JSON.parse(fs.readFileSync(path.join(dir, A + 'home_new.json'), 'utf8')).homes; const S = fs.readFileSync(path.join(dir, 'tc/s4house.js'), 'utf8');
const in01 = b => b.every(v => v >= 0 && v <= 1) && b[0] < b[2] && b[1] < b[3]; const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const inline = JSON.parse(S.match(/const NH = (\{.*?\}), NH_CR = /)[1]), inCR = JSON.parse(S.match(/NH_CR = (\{.*?\}), NH_FO = /)[1]), inFO = JSON.parse(S.match(/NH_FO = (\{.*?\}), NH_FG = /)[1]), inFR = JSON.parse(S.match(/NH_FR = (\{.*?\});\n/)[1]), inTZ = JSON.parse(S.match(/NH_TZ = (\{.*?\}), NH_FR = /)[1]), inFG = JSON.parse(S.match(/NH_FG = (\{.*?\}), NH_TZ = /)[1]);
H.NEWHOMES.forEach(id => { const h = D[id]; if (!h) return ok(0, 'data for ' + id); const a = h.anchors;
  ok(a.frames.boxes.length === 6 && a.frames.boxes.every(in01), id + ': six frames in the plate'); const B = a.frames.boxes;
  ok([0, 1, 2].every(i => Math.abs(B[i][1] - B[0][1]) < .006 && Math.abs(B[3 + i][1] - B[3][1]) < .006 && Math.abs(B[i][0] - B[3 + i][0]) < .006), id + ': frames in a 3 x 2 grid');
  ok(B.every((b, i) => B.every((q, j) => i === j || !hit(b, q))), id + ': frames do not overlap'); ok(a.frames.inner.length === 6 && a.frames.inner.every((b, i) => b[0] > B[i][0] && b[2] < B[i][2]), id + ': inner frame boxes');
  ['cabinet', 'door', 'rug', 'oche', 'window'].forEach(k => ok(in01(a[k]), id + ': ' + k + ' box in the plate', a[k])); ok(a.shelves.length === 2 && a.shelves.every(in01), id + ': two shelves');
  ok(a.board.d > .08 && a.board.d < .16 && a.board.c[0] > .3 && a.board.c[0] < .5, id + ': board centre and size', a.board); ok(a.floor_join > .6 && a.floor_join < .8, id + ': wall/floor join', a.floor_join);
  const cr = h.cardroom.at; ok(cr[0] >= a.door[0] && cr[0] <= a.door[2] && cr[1] >= a.door[1] && cr[1] <= a.door[3], id + ': the Card Room arrow sits on the door', cr);
  ok(JSON.stringify(inCR[id]) === JSON.stringify(cr.concat([h.cardroom.pin_y])) && JSON.stringify(inFO[id]) === JSON.stringify(h.focus_x) && h.focus_x[1] >= h.trophy.zone[2] - .02 && h.cardroom.pin_y < a.floor_join - .3 && h.cardroom.pin_y <= h.cardroom.at[1] && JSON.stringify(inFR[id]) === JSON.stringify(a.frames.inner), id + ': inline arrow and frames = data');
  const hot = JSON.parse(fs.readFileSync(path.join(dir, A + 'home_int_' + id + '.hot.json'), 'utf8')).spots; ok(JSON.stringify(hot) === JSON.stringify(h.spots) && JSON.stringify(inline[id]) === JSON.stringify(h.spots), id + ': hot.json = data = inline first-paint table');
  ['board', 'cards', 'shelf', 'phone'].forEach(k => { const s = hot[k]; ok(s && in01(s.box) && s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1 && s.c[0] > 0 && s.c[1] > 0, id + ': spot ' + k, s); });
  ok(JSON.stringify(hot.cards.box) === JSON.stringify(a.frames.grid) && B.every(b => b[0] >= a.frames.grid[0] && b[2] <= a.frames.grid[2] && b[1] >= a.frames.grid[1] && b[3] <= a.frames.grid[3]), id + ': card hotspot is the frame grid');
  ok(JSON.stringify(inFG[id]) === JSON.stringify(h.figure) && h.figure.h < .5 && h.figure.x > B[0][0] && h.figure.x < h.trophy.zone[0], id + ': the player still stands under the frames, left of the trophy zone', h.figure);
  ok(h.trophy && in01(h.trophy.zone) && JSON.stringify(inTZ[id]) === JSON.stringify(h.trophy) && JSON.stringify(hot.shelf.box) === JSON.stringify(h.trophy.zone), id + ': the trophy zone is one data rectangle, shared by the data, hot spot and inline table', h.trophy);
  { const T = h.trophy, I = T.boxes.inner, cab = T.slots.filter(q => q.k === 'cab'), wal = T.slots.filter(q => q.k === 'wall'); ok(cab.length >= 12 && (id === 'penthouse' ? wal.length >= 3 : wal.length === 0), id + ': slots on the open shelves (+ the penthouse wall ledge)', [cab.length, wal.length]);
    ok(T.boxes.rows.length >= 4 && T.boxes.rows.every((r, i) => r.base > r.top && (i === 0 || r.top > T.boxes.rows[i - 1].base)), id + ': shelf rows descend, each with a gap');
    ok(cab.every(q => { const r = T.boxes.rows[q.row], pn = T.boxes.panes[q.pane]; return q.base <= r.base && q.base > r.base - .004 && q.base - q.h >= r.top - .0001 && q.x - q.w / 2 >= pn[0] && q.x + q.w / 2 <= pn[1]; }), id + ': every cabinet slot sits ON its shelf line, under the shelf above, inside its pane');
    ok(wal.every(q => { const r = T.boxes.wall[q.row]; return q.base <= r.base && q.base > r.base - .004 && q.base - q.h >= r.top - .0001 && q.x - q.w / 2 >= r.x[0] && q.x + q.w / 2 <= r.x[1]; }), id + ': every wall slot sits ON its shelf line and inside the shelf');
    ok(T.slots.every(q => ['standard', 'premier', 'major'].includes(q.cls)) && T.plinth && T.plinth.cls === 'world' && in01([T.plinth.x, T.plinth.base - T.plinth.h, T.plinth.x + T.plinth.w, T.plinth.base]), id + ': size classes and one lit plinth slot for World trophies');
    ok(I[0] < I[2] && I[1] < I[3] && T.overflow === 'chip', id + ': inner box and the overflow chip'); }
  ok(h.trophy.zone[2] - h.trophy.zone[0] > .09 && h.trophy.zone[3] - h.trophy.zone[1] > .25, id + ': the trophy zone is a big focal rectangle');
  const objs = [a.cabinet, a.door, a.rug, a.board.plaque].concat(a.shelves, B); Object.entries(h.zones).forEach(([k, z]) => { ok(in01(z), id + ': zone ' + k + ' in the plate', z); ok(!objs.some(o => hit(z, o)), id + ': zone ' + k + ' is clear of painted objects', z); });
  const p = path.join(dir, A + 'home_int_' + id + '.webp'), w = fs.readFileSync(p); ok(w.slice(0, 4).toString() === 'RIFF' && w.slice(8, 12).toString() === 'WEBP', id + ': webp');
  const kb = w.length / 1024; ok(kb > 60 && kb < 220, id + ': plate size like the existing ones (60-220 KB)', Math.round(kb));
  // VP8 (lossy) frame: 14-bit width and height at bytes 26..29
  const fmt = w.slice(12, 16).toString(); if (fmt === 'VP8 ') { const W = w.readUInt16LE(26) & 0x3fff, Hh = w.readUInt16LE(28) & 0x3fff; ok(W === 1280 && Hh === 853, id + ': 1280 x 853', [W, Hh]); }
});
ok(/tops_homenew/.test(S) && /localStorage\.getItem\('tops_homenew'\) === '1'/.test(S) && /catch \(e\) \{ return false; \}/.test(S.split("const NH_FLAG")[1].split('\n')[0]), 'the flag is off unless ?homenew=1 was set (and off when storage is unavailable)');
ok(/nhId = \(\) => \{ if \(!NH_FLAG\) return null;/.test(S), 'no new home is drawn while the flag is off');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: new homes: the pick changes only the room; the ladder keeps its art; per-home anchors, hot spots, arrow and plates agree');
process.exit(f.length ? 1 : 0);
