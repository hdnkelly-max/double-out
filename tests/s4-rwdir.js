// Reward director (doc 143 step 1): pure sequence checks with a hand-driven clock. Two Majors 3 s apart from the REAL end, a Micro during a Major, a third toast
// pushes the first off, the same id twice is one, and with the flag off nothing runs.
const fs = require('fs'), vm = require('vm'), path = require('path');
function load(flag) { const ctx = { console, setInterval: () => 1, clearInterval: () => {}, URLSearchParams, location: { search: flag ? '?rwdir=1' : '' }, matchMedia: () => ({ matches: false }) }; ctx.window = ctx; vm.createContext(ctx);
  ['tc/s4rwtiers.js', 'tc/s4rwdir.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx)); return ctx; }
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
{ const c = load(true), D = c.TOPS_RWDIR; let t = 0; D._clock(() => t); ok(D.live(), 'live with the flag');
  const log = []; const hA = D.request({ id: 'a', kind: 'promotion' }); hA.onStart(() => log.push('A@' + t));
  ok(log.join() === 'A@0', 'the first Major starts at once ' + log);
  t = 1000; const hB = D.request({ id: 'b', kind: 'promotion' }); hB.onStart(() => log.push('B@' + t));
  t = 1500; D._tick(); ok(log.length === 1, 'the second Major waits while the first is up');
  const hT = D.request({ id: 't1', kind: 'visit100' }); hT.onStart(() => log.push('T1@' + t)); ok(log.includes('T1@1500'), 'a Micro starts during a Major ' + log);
  t = 2000; hA.end(true); D._tick(); ok(log.length === 2, 'a skipped Major does not free the next one yet (3 s gap) ' + log);
  t = 5001; D._tick(); ok(log.includes('B@5001'), 'the next Major starts 3 s after the real end ' + log);
  const ev = []; const m1 = D.request({ id: 'm1', kind: 'visit100' }); m1.onStart(() => {}).onEvict(() => ev.push('m1')); const m2 = D.request({ id: 'm2', kind: 'visit100' }); m2.onStart(() => {}); const m3 = D.request({ id: 'm3', kind: 'visit100' }); m3.onStart(() => {});
  t += 10; D._tick(); ok(ev.includes('m1'), 'a third toast pushes the oldest off ' + ev);
  const n = D._list().length; D.request({ id: 'm3', kind: 'visit100' }); ok(D._list().length === n, 'the same id twice is one');
  ok(!D.request({ id: 'x', kind: 'nope' }).live, 'an unknown moment gives an inert handle'); }
{ const c = load(false), D = c.TOPS_RWDIR; ok(!D.live(), 'flag off: not live'); const h = D.request({ id: 'a', kind: 'promotion' }); let ran = false; h.onStart(() => { ran = true; }); ok(!ran && !h.live, 'flag off: nothing starts'); }
console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-rwdir'); process.exit(fail.length ? 1 : 0);
