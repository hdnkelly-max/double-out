// OPPFIX (Hayden 11 Dec, DPNZ ProTour: "Kayden Milne has been my only opponent in every match"). Node only, no browser.
// tc/s3.js oppName: an event booked after the fix (live.rot) keeps out anyone met in the last four matches, so no face comes back match after match.
//   1 Pub league, fresh save: 12 consecutive fixtures, no immediate repeat, nobody more than twice in any 5, for every result pattern
//   2 DPNZ ProTour, Hayden's save (level 3, 90 average, history already full): the same, and the stuck-week case (every event drawn from the same week)
//   3 the live bug: the last opponent of the previous event is not drawn again; a base draw of Kayden Milne is moved off him
//   5-8 (rel8): the draw ignores history logged mid-event; a pool smaller than the exclusion list; a repeated stuck week with the same event id; a reload mid-event shows the same fixture
//   4 an event already in progress (no rot) keeps exactly its old draw; an old save's history only feeds the exclusion, nothing is written
// usage: node tests/s4-opponents.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const g = fs.readFileSync(path.join(dir, 'game4.js'), 'utf8'), s3 = fs.readFileSync(path.join(dir, 'tc/s3.js'), 'utf8');
const grab = (re, src) => { const m = re.exec(src); if (!m) throw new Error('not found ' + re); return m[0]; };
global.window = global; global.save = { name: 'Hayden' }; let H2H = {}, CLOCK = 1.75e12; Date.now = () => CLOCK; global.career = () => ({ h2h: H2H });
eval(grab(/const AINAMES=.*/, g).replace('const AINAMES', 'global.AINAMES')); eval(grab(/const EXTRA_NAMES=.*/, g).replace('const EXTRA_NAMES', 'global.EXTRA_NAMES'));
eval(grab(/const DPNZ_FIELD=.*/, g).replace('const DPNZ_FIELD', 'global.DPNZ_FIELD')); eval(grab(/window\.TOPS_FIELD=.*/, g));
const C = require(path.join(dir, 'tc/circuit.js')); window.TOPS_CIRCUIT = C; const CC = () => C;
const a = s3.indexOf('const oppName=(k)=>'), b = s3.indexOf('// ---- a brand new Season 3 career');
if (!/OPPFIX/.test(s3)) { console.log('SKIP s4-opponents (this checkout has no OPPFIX in tc/s3.js)'); process.exit(0); }
if (a < 0 || b < 0) { console.log('FAIL s4-opponents: oppName block not found in tc/s3.js'); process.exit(1); }
const oppName = new Function('window', 'C', 'save', 'V', s3.slice(a, b) + '; return {oppName, fieldPick};')(global, CC, global.save, undefined);
const book = (k, id) => { CLOCK += 1000; const r = C.book(k, id); if (r.ok && k.live) k.live.rot = Date.now(); return r; };   // what TOPS_S3.book does
const logH2H = (n, w) => { const h = H2H[n] = H2H[n] || { w: 0, l: 0, res: [] }; h.res = h.res.concat({ won: !!w, when: CLOCK += 60000 }).slice(-8); };   // what careerAfterMatch logs
// play fixtures until `n` matches are drawn; pattern(i) says whether match i is won
function run(k, id, n, pattern, o) { o = o || {}; const names = []; let i = 0, guard = 0;
  while (names.length < n && guard++ < 400) { if (!k.live) { if (o.week) k.week = o.week; k.bank = 1e6; const r = book(k, id); if (!r.ok) { k.week++; continue; } }
    const nm = oppName.oppName(k); names.push(nm); logH2H(nm, pattern(i)); const x = C.result(k, !!pattern(i++)); if (x && x.up) k.level = x.up.to != null ? Math.min(k.level, o.level != null ? o.level : k.level) : k.level; }
  return names; }
const P = { 'lose every match': () => 0, 'win every match': () => 1, 'win one lose one': i => i % 2, 'win two lose one': i => i % 3 !== 2, 'lose two win one': i => i % 3 === 2, 'seeded mix': i => ((i * 2654435761) >>> 0) % 5 < 3 };
const check = (label, names, n) => { if (names.length < n) f.push(label + ': only ' + names.length + ' fixtures'); const z = names.slice(0, n);
  for (let i = 1; i < z.length; i++) if (z[i] === z[i - 1]) f.push(label + ': immediate repeat ' + z[i] + ' at ' + i);
  for (let i = 0; i + 5 <= z.length; i++) { const c = {}; z.slice(i, i + 5).forEach(x => c[x] = (c[x] || 0) + 1); Object.keys(c).forEach(x => { if (c[x] > 2) f.push(label + ': ' + x + ' x' + c[x] + ' in ' + z.slice(i, i + 5).join(', ')); }); } };
const fresh = (lvl) => { H2H = {}; const k = C.newCareer({ bank: 1e6 }); k.level = lvl; return k; };
// 1 Pub league, fresh save
for (const [pn, pf] of Object.entries(P)) { for (const w0 of [1, 7, 23]) { const k = fresh(0); k.week = w0; check('1 pub fresh (' + pn + ', from week ' + w0 + ')', run(k, 'pub_night', 12, pf), 12); } }
// 2 DPNZ, Hayden's save: level 3, a history of pre-fix events (no rot), then 12 fixtures
const ev3 = ['dpnz_wlg', 'dpnz_ham', 'dpnz_akl', 'dpnz_rot', 'dpnz_chc', 'dpnz_dun'];
const hayden = () => { const k = fresh(3); k.week = 1; for (let i = 0; i < 4; i++) { k.bank = 1e6; const r = C.book(k, ev3[i % 6]); if (!r.ok) { k.week++; i--; continue; } while (k.live) { logH2H(oppName.oppName(k), i % 2); const x = C.result(k, i % 2); if (x && x.done) break; } } return k; };
for (const [pn, pf] of Object.entries(P)) { const k = hayden(); const id = C.calendar(k).filter(e => e.level === 3 && !e.invite).map(e => e.id)[0] || 'dpnz_wlg'; check('2 DPNZ existing save (' + pn + ')', run(k, id, 12, pf), 12);
  const k2 = fresh(3); check('2 DPNZ fresh (' + pn + ')', run(k2, 'dpnz_wlg', 12, pf), 12);
  const k3 = hayden(); check('2 DPNZ stuck week (' + pn + ')', run(k3, 'dpnz_wlg', 12, pf, { week: 9 }), 12); }
// 3 the live bug: Kayden Milne at the head of the draw again and again
{ const F = TOPS_FIELD(3); const me = 'Hayden'; let hit = 0;
  for (let w = 1; w < 400 && hit < 5; w++) { const base = oppName.fieldPick({}, F, 'dpnz_wlg', w, 0, [me], []); if (base !== 'Kayden Milne') continue; hit++;
    const k = fresh(3); k.week = w - 1; k.bank = 1e6; book(k, 'dpnz_wlg'); k.week = w - 1; const prevName = oppName.oppName(k); logH2H(prevName, 0); C.result(k, false);   // lost round one of the event before; its draw goes in the history
    k.week = w; k.bank = 1e6; book(k, 'dpnz_wlg'); const nm = oppName.oppName(k); if (nm === prevName) f.push('3 week ' + w + ': ' + nm + ' drawn again straight after the last event');
 }
  if (hit < 3) f.push('3 test needs weeks where the old draw is Kayden Milne (' + hit + ')');
  // three events in a row from the same week (the stuck case): nobody three times in a row
  const k = fresh(3); const seq = run(k, 'dpnz_wlg', 9, P['lose every match'], { week: 5 }); if (new Set(seq).size < 5) f.push('3 stuck week, nine losses: only ' + new Set(seq).size + ' different opponents ' + seq.join(', ')); }
// 4 an event in progress keeps its old draw; the history is only read
{ const F = TOPS_FIELD(3), k = fresh(3); k.week = 6; k.bank = 1e6; C.book(k, 'dpnz_ham'); const old = []; for (let r = 0; r < 3; r++) { k.live.round = r; old.push(oppName.fieldPick(k, F, 'dpnz_ham', 6, r, ['Hayden'], [])); }
  const got = []; for (let r = 0; r < 3; r++) { k.live.round = r; got.push(oppName.oppName(k)); } if (JSON.stringify(old) !== JSON.stringify(got)) f.push('4 an event booked before the fix changed its draw: ' + old + ' vs ' + got);
  k.history = [{ week: 5, id: 'dpnz_wlg', level: 3, fin: 'L16' }]; const snap = JSON.stringify(k); k.live.rot = Date.now(); oppName.oppName(k); delete k.live.rot; if (JSON.stringify(k) !== snap) f.push('4 oppName wrote to the save'); }

// 5 the draw depends on the history before the event only (reviewer P2)
{ const F = TOPS_FIELD(3);
  // (a) a preview taken after C.result but before the h2h row is logged, (b) a side match logged mid-event, (c) a future-dated row
  for (const [lab, mid] of [['preview before the h2h row', 0], ['side match mid-event', 1], ['future-dated row', 2]]) {
    const mk = () => { const k = hayden(); k.week = 20; k.bank = 1e6; CLOCK += 1e6; book(k, 'dpnz_wlg'); return k; };
    const ref = mk(); const want = []; for (let r = 0; r < 4; r++) { ref.live.round = r; want.push(oppName.oppName(ref)); }
    const k = mk(), got = []; for (let r = 0; r < 4; r++) { k.live.round = r; const nm = oppName.oppName(k); got.push(nm);
      if (mid === 0) { C.result(k, true); k.live && (got[r] = got[r]); const pre = k.live ? oppName.oppName(k) : null; logH2H(nm, 1); const post = k.live ? oppName.oppName(k) : null; if (pre !== post) f.push('5 ' + lab + ': next opponent moved from ' + pre + ' to ' + post); }
      else { logH2H(nm, 1); if (mid === 1) { CLOCK += 1000; logH2H('Big Mal', 1); } if (mid === 2) { H2H['Future Man'] = { w: 1, l: 0, res: [{ won: true, when: CLOCK + 9e9 }] }; } C.result(k, true); } if (!k.live) break; }
    if (mid !== 0 && JSON.stringify(got) !== JSON.stringify(want.slice(0, got.length))) f.push('5 ' + lab + ': draw changed ' + got + ' vs ' + want); if (mid === 0 && JSON.stringify(got) !== JSON.stringify(want.slice(0, got.length))) f.push('5 ' + lab + ': draw changed ' + got + ' vs ' + want); }
  // P3: Hayden's live shape, week stuck at 1, one-round events. Old draw: same name every time. New draw: rotates.
  H2H = {}; const old = [], nw = []; for (let i = 0; i < 12; i++) { old.push(oppName.fieldPick({}, F, 'dpnz_wlg', 1, 0, ['Hayden'], []));
    const keep = H2H; const k = fresh(3); H2H = keep; k.week = 1; k.bank = 1e6; book(k, 'dpnz_wlg'); const nm = oppName.oppName(k); nw.push(nm); CLOCK += 60000; logH2H(nm, 1); }
  if (new Set(old).size !== 1) f.push('5 P3 the old draw should be one name every time with the week stuck: ' + old); check('5 P3 stuck week 1, one-round events', nw, 12); if (new Set(nw).size < 5) f.push('5 P3 new draw does not rotate: ' + nw);
  console.log('P3 old: ' + old[0] + ' x' + old.length + ' | new: ' + nw.join(', ')); }
// 6 (ChatGPT, rel8) a pool smaller than the exclusion list: never undefined, always a member of the field, same answer every time, for every round
{ const small = [['three names, four excluded', ['A1', 'B2', 'C3'], ['A1', 'B2', 'C3', 'D4']], ['two names, all excluded', ['A1', 'B2'], ['B2', 'A1']], ['one name', ['Solo'], ['Solo', 'X']], ['only the player in the field', ['Hayden'], []]];
  for (const [lab, F, ex] of small) for (let r = 0; r < 5; r++) { const x = oppName.fieldPick({}, F, 'dpnz_wlg', 3, r, ['Hayden'], ex), y = oppName.fieldPick({}, F, 'dpnz_wlg', 3, r, ['Hayden'], ex);
    if (!x || F.indexOf(x) < 0) f.push('6 ' + lab + ' round ' + r + ': got ' + x); if (x !== y) f.push('6 ' + lab + ' round ' + r + ': not stable ' + x + ' vs ' + y); } }
// 7 (ChatGPT, rel8) a repeated stuck week with the SAME event id, event after event: no name three times in a row and the draw is stable per event
{ H2H = {}; const seq = []; for (let i = 0; i < 12; i++) { const keep = H2H; const k = fresh(3); H2H = keep; k.week = 4; k.bank = 1e6; book(k, 'dpnz_wlg'); const nm = oppName.oppName(k); if (nm !== oppName.oppName(k)) f.push('7 the draw moved between two reads of one event'); seq.push(nm); CLOCK += 60000; logH2H(nm, 0); }
  for (let i = 2; i < seq.length; i++) if (seq[i] === seq[i - 1] || seq[i] === seq[i - 2]) f.push('7 stuck week 4, same id: ' + seq[i] + ' came back inside two matches at ' + i + ' (' + seq.join(', ') + ')'); }
// 8 (ChatGPT, rel8) a reload mid-event: a fresh load of the same code over the same save shows the same opponent for the displayed fixture, before and after, at every round
{ const k = hayden(); k.week = 11; k.bank = 1e6; CLOCK += 1e6; book(k, 'dpnz_wlg'); const reload = () => new Function('window', 'C', 'save', 'V', s3.slice(a, b) + '; return {oppName, fieldPick};')(global, CC, global.save, undefined);
  for (let r = 0; r < 4 && k.live; r++) { k.live.round = r; const before = oppName.oppName(k), snap = JSON.stringify(k); const after = reload().oppName(k); if (before !== after) f.push('8 reload at round ' + r + ': ' + before + ' became ' + after); if (JSON.stringify(k) !== snap) f.push('8 reading the fixture wrote to the save');
    logH2H(before, 1); const mid = reload().oppName(k); if (mid !== before) f.push('8 reload after the h2h row at round ' + r + ': ' + before + ' became ' + mid); C.result(k, true); } }
// the Pub's own first run: the markers are set by TOPS_S3.book
if (!/k\.live\.rot=Date\.now\(\)/.test(s3)) f.push('4 TOPS_S3.book does not mark new events with the booking time');
console.log(f.length ? f.slice(0, 20).join('\n') : ''); console.log(f.length ? 'FAIL s4-opponents (' + f.length + ')' : 'PASS s4-opponents'); process.exit(f.length ? 1 : 0);
