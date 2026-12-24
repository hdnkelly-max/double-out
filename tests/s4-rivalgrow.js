// S4 rival who grows with you, Career's data and rules (tc/s4rivalgrow.js). Node, no browser.
//   1 NAMING: only a close match (decider), and only in a QF or later or against someone already met; pairs, killer, no decider never name him; one rival at a time
//   2 REMEMBERING: head-to-head, run, last-leg wins, the checkout you hit, last meeting: all equal what the log says
//   3 GROWING: he follows you up a level (view without writing; update records it); one rival per level; steps aside after 3 straight wins
//   4 IDENTITY ONLY: nameFor returns a name, never an average; frozen inputs are not touched; never a group game or round one; at most one round
//     an event; same answer on a reload; about half of events; never when he is already in the event
//   5 SAVE: old saves (no field) untouched by every read; garbage in the field is normalised; worst case stays small; 400 random careers keep the invariants
//   6 TEXT: captions and the intro come from the log only, no repeat in a row, no quote marks (nobody real is quoted)
//   7 BUILD: build.js inlines the module and the page still builds
// usage: node tests/s4-rivalgrow.js [dir]
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const load = file => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
const L = load('tc/living.js'), G = load('tc/s4rivalgrow.js');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let W = 1;
const mk = (level) => ({ mlog: [], level: level || 0 });
// log a match the way the page does (tc/living.js logMatch) and let the rival module see it
const M = (k, opp, won, o) => { const b = Object.assign({ wk: W, ev: 'pub_night', evn: 'night', lvl: k.level, rd: 'QF', opp, oa: 50, ma: 50, lg: won ? [2, 1] : [1, 2], won: !!won, hc: 0, co: 0, bl: 0, t180: 0, fmt: 'x01' }, o || {}); W++;
  const line = L.logMatch(k, b); return G.update(k, line); };

// ---- 1 naming ----
{ W = 1; const k = mk(0);
  let u = M(k, 'Hone Rata', 1, { rd: 'G' }); if (u.kind || k.rival && k.rival.cur) f.push('1 a close group game against a stranger does not name a rival');
  u = M(k, 'Pita Lelei', 1, { rd: 'QF', lg: [2, 0] }); if (u.kind || (k.rival && k.rival.cur)) f.push('1 a 2-0 is not close');
  u = M(k, 'Pita Lelei', 1, { rd: 'QF', lg: [1, 0] }); if (k.rival && k.rival.cur) f.push('1 a single leg is not a decider');
  u = M(k, 'Killer night', 1, { rd: 'F', fmt: 'killer' }); if (k.rival && k.rival.cur) f.push('1 killer never names');
  u = M(k, 'A & B', 1, { rd: 'F', fmt: 'pairs' }); if (k.rival && k.rival.cur) f.push('1 pairs never name');
  u = M(k, 'Scott Mabey', 0, { rd: 'SF' }); if (u.kind !== 'named' || k.rival.cur.id !== 'Scott Mabey') f.push('1 a lost close semi names him ' + JSON.stringify(u));
  if (k.rival.cur.w !== 0 || k.rival.cur.l !== 1) f.push('1 h2h at naming from the log: ' + JSON.stringify(k.rival.cur));
  u = M(k, 'Josh Teddy', 1, { rd: 'F' }); if (u.kind || k.rival.cur.id !== 'Scott Mabey') f.push('1 only one rival at a time');
  const j = mk(0); W = 1; M(j, 'Cody Harwood', 1, { rd: 'G', lg: [2, 0] }); u = M(j, 'Cody Harwood', 0, { rd: 'G' }); if (u.kind !== 'named') f.push('1 a close one against someone you have met names him ' + JSON.stringify(u));
  if (!j.rival.cur || j.rival.cur.w !== 1 || j.rival.cur.l !== 1 || j.rival.cur.n !== 2) f.push('1 earlier meeting counted ' + JSON.stringify(j.rival.cur));
  const s = mk(0); W = 1; u = M(s, 'Kane Lister', 1, { rd: 'SF', lg: [0, 0], sets: [3, 2], fmt: 'sets' }); if (u.kind !== 'named') f.push('1 a deciding set names him');
  const c = mk(0); W = 1; u = M(c, 'Ben Robb', 0, { rd: 'F', fmt: 'cricket' }); if (u.kind !== 'named') f.push('1 cricket singles count'); }

// ---- 2 remembering ----
{ W = 1; const k = mk(1); M(k, 'Hone Rata', 0, { rd: 'SF', hc: 64 }); let R = k.rival.cur;
  if (R.co.v !== 64) f.push('2 the checkout you hit is kept ' + JSON.stringify(R.co));
  M(k, 'Hone Rata', 1, { rd: 'G', lg: [3, 2], hc: 0 }); M(k, 'Other Bloke', 1, { rd: 'G' }); R = k.rival.cur;
  if (R.co.v !== 64) f.push('2 a match without a checkout keeps the last one');
  M(k, 'Hone Rata', 1, { rd: 'QF', lg: [2, 1], hc: 112 }); R = k.rival.cur;
  const a = G.fromLog(k.mlog, 'Hone Rata');
  if (R.w !== a.w || R.l !== a.l || R.n !== a.n || R.run !== a.run || R.dw !== a.dw || !eq(R.co, a.co) || !eq(R.last, a.last)) f.push('2 incremental record equals the log: ' + JSON.stringify([R, a]));
  if (R.co.v !== 112 || R.run !== 2 || R.dw !== 2) f.push('2 numbers ' + JSON.stringify(R));
  const iv = G.intro(k); if (!iv || iv.line !== 'Rival: Hone Rata, 2 to 1' || iv.lead !== 'you lead' || iv.tag !== 'Mr 112') f.push('2 intro ' + JSON.stringify(iv)); }

// ---- 3 growing ----
{ W = 1; const k = mk(1); M(k, 'Hone Rata', 0, { rd: 'F' });
  k.level = 3; const before = JSON.stringify(k); const v = G.view(k);
  if (!v || v.lvl !== 3 || v.up !== 2 || v.levelName !== 'DPNZ') f.push('3 he follows you up in the view ' + JSON.stringify(v));
  if (JSON.stringify(k) !== before) f.push('3 view wrote to the save');
  if (G.nameFor(k, { id: 'dpnz', week: 1, level: 1, round: 2, rounds: ['G', 'QF', 'SF', 'F'], def: 'X', others: [] }) !== 'X') f.push('3 he is not placed at a level you have left');
  M(k, 'Hone Rata', 1, { lvl: 3, rd: 'F' }); if (k.rival.cur.lvl !== 3 || k.rival.cur.up !== 2) f.push('3 update records the climb ' + JSON.stringify(k.rival.cur));
  M(k, 'Hone Rata', 1, { lvl: 3, rd: 'SF' }); const u = M(k, 'Hone Rata', 1, { lvl: 3, rd: 'QF' });
  if (u.kind !== 'retired' || k.rival.cur !== null || k.rival.hist.length !== 1 || k.rival.hist[0].id !== 'Hone Rata') f.push('3 steps aside after 3 straight wins ' + JSON.stringify(k.rival));
  const u2 = M(k, 'Pita Lelei', 1, { lvl: 3, rd: 'F' }); if (u2.kind === 'named') f.push('3 one rival per level: nobody new at the level he left');
  k.level = 4; const u3 = M(k, 'Pita Lelei', 1, { lvl: 4, rd: 'F' }); if (u3.kind !== 'named' || k.rival.cur.lvl !== 4) f.push('3 a new rival at the next level ' + JSON.stringify(u3)); }

// ---- 4 identity only ----
{ const deepFreeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
  W = 1; const k = mk(3); M(k, 'Hone Rata', 0, { lvl: 3, rd: 'F' }); deepFreeze(k);
  const rounds = ['G', 'L16', 'QF', 'SF', 'F']; let on = 0, bad = 0, n = 0;
  for (let wk = 1; wk <= 2000; wk++) {
    const picks = rounds.map((r, i) => G.nameFor(k, { id: 'dpnz_open', week: wk, level: 3, round: i, rounds, def: 'D' + i, others: ['D0', 'D1', 'D2', 'D3', 'D4'].filter((_, j) => j !== i) }));
    const hits = picks.map((p, i) => p === 'Hone Rata' ? i : -1).filter(i => i >= 0);
    n++; if (hits.length > 1) bad++; if (hits.length) { on++; if (hits[0] < 1 || rounds[hits[0]] === 'G') bad++; }
    const again = rounds.map((r, i) => G.nameFor(k, { id: 'dpnz_open', week: wk, level: 3, round: i, rounds, def: 'D' + i, others: [] }));
    if (!eq(picks, again)) bad++;
    picks.forEach((p, i) => { if (typeof p !== 'string' || (p !== 'Hone Rata' && p !== 'D' + i)) bad++; }); }
  if (bad) f.push('4 placement broke a rule ' + bad + ' times');
  const pct = on / n * 100; if (pct < 60 || pct > 80) f.push('4 he stands in ' + pct.toFixed(1) + '% of events (want about 70, S5)');
  if (G.nameFor(k, { id: 'e', week: 5, level: 3, round: 2, rounds, def: 'Hone Rata', others: [] }) !== 'Hone Rata') f.push('4 already the default: unchanged');
  if (G.nameFor(k, { id: 'e', week: 5, level: 3, round: 2, rounds, def: 'D', others: ['Hone Rata'] }) !== 'D') f.push('4 already elsewhere in the event: unchanged');
  if (G.nameFor(k, { id: 'e', week: 5, level: 3, round: 0, rounds: ['G', 'G', 'G'], def: 'D', others: [] }) !== 'D') f.push('4 an all-group event never gets him');
  if (G.nameFor(mk(3), { id: 'e', week: 5, level: 3, round: 1, rounds, def: 'D', others: [] }) !== 'D') f.push('4 no rival: the default');
  // the module has no average: no API member that takes or gives one, and the source never mentions the Circuit's average function
  const src = fs.readFileSync(path.join(dir, 'tc/s4rivalgrow.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  if (/oppAvg|\.avg\b|\boa\b|\bma\b/.test(src.replace(/line\.oa|l\.ma/g, ''))) f.push('4 the rival module touches an average: ' + (src.match(/oppAvg|\.avg\b|\boa\b|\bma\b/) || [])[0]); }

// ---- 5 save ----
{ const old = { level: 2, bank: 5, mlog: [], history: [], titles: [] }, snap = JSON.stringify(old);
  G.view(old); G.intro(old); G.caption(old); G.nameFor(old, { id: 'e', week: 1, level: 2, round: 1, rounds: ['G', 'QF'], def: 'D' }); if (JSON.stringify(old) !== snap) f.push('5 reads wrote to an old save');
  [null, undefined, 0, 'x', [], {}, { cur: 'x' }, { cur: { id: 5 } }, { cur: { id: 'A', lvl: 99, w: -3, n: 'z', co: { v: 'q' }, last: { lg: 'bad' } }, hist: 'no' }, { cur: { id: 'B'.repeat(500), lvl: 3, hist: 1 }, hist: [null, { id: 'C' }, { id: '' }] }].forEach((g, i) => {
    try { const n = G.normalize(g); const v = G.view({ rival: g, level: 2 }); if (n && n.cur && (n.cur.id.length > 40 || n.cur.lvl > 6 || n.cur.w < 0)) f.push('5 garbage ' + i + ' not clamped'); if (v && typeof v.id !== 'string') f.push('5 garbage view ' + i); } catch (e) { f.push('5 garbage ' + i + ' threw ' + e.message); } });
  const worst = { v: 1, cur: { id: 'N'.repeat(40), lvl: 6, up: 6, since: { wk: 9999, ev: 'e'.repeat(24), rd: 'L128' }, w: 999, l: 999, n: 999, run: 999, dw: 999, co: { v: 170, wk: 9999 }, last: { won: 1, wk: 9999, ev: 'e'.repeat(24), lg: [99, 99] }, cap: 99 }, hist: Array.from({ length: 6 }, () => ({ id: 'H'.repeat(40), lvl: 6, w: 999, l: 999 })) };
  const sz = JSON.stringify(G.normalize(worst)).length; if (sz > 900) f.push('5 worst case is ' + sz + ' bytes');
  // 400 random careers: invariants
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; let bad = 0;
  const names = ['Ben Robb', 'Haupai Puha', 'Kayden Milne', 'Jonny Tata', 'Hone Rata', 'Blair Simmons', 'Pita Lelei', 'Scott Mabey']; const rds = ['G', 'L16', 'QF', 'SF', 'F'];
  for (let c = 0; c < 400; c++) { W = 1; const k = mk(0); k.rival = null;
    for (let i = 0; i < 120; i++) { if (rnd() < 0.04 && k.level < 6) k.level++;
      const won = rnd() < 0.55, close = rnd() < 0.5, fmt = rnd() < 0.1 ? 'pairs' : 'x01', opp = fmt === 'pairs' ? 'A & B' : names[Math.floor(rnd() * (3 + k.level))] ;
      const u = M(k, opp, won, { fmt, rd: rds[Math.floor(rnd() * 5)], lg: won ? (close ? [2, 1] : [2, 0]) : (close ? [1, 2] : [0, 2]), hc: rnd() < 0.3 ? 40 + Math.floor(rnd() * 100) : 0, lvl: k.level });
      const r = k.rival; if (!r) continue; if (r.v !== 1) { bad++; continue; }
      if (r.cur) { const a = G.fromLog(k.mlog, r.cur.id); if (r.cur.w < 0 || r.cur.l < 0 || r.cur.lvl > k.level || r.cur.w + r.cur.l !== r.cur.n) bad++; if (k.mlog.length < 300 && (r.cur.w !== a.w || r.cur.l !== a.l)) bad++; if (r.hist.some(h => h.id === r.cur.id)) bad++; }
      if (r.hist.length > 6 || new Set(r.hist.map(h => h.lvl)).size !== r.hist.length) bad++; } }
  if (bad) f.push('5 random careers broke ' + bad + ' invariants'); }

// ---- 6 text ----
{ W = 1; const k = mk(2); M(k, 'Hone Rata', 0, { rd: 'F', hc: 96 }); const seen = [], out = [];
  for (let i = 0; i < 12; i++) { const c = G.caption(k); out.push(c.text); if (seen.length && seen[seen.length - 1] === c.i) f.push('6 caption repeated in a row'); seen.push(c.i); G.used(k, c.i); M(k, 'Hone Rata', i % 2 ? 1 : 0, { rd: 'SF', hc: i % 3 ? 0 : 80 + i }); if (!k.rival.cur) { W = 1; M(k, 'Hone Rata', 0, { rd: 'F', lvl: 2 }); } }
  if (out.some(t => /["“”]/.test(t))) f.push('6 a quote mark in a caption');
  if (out.some(t => /\{|\}|undefined|NaN/.test(t))) f.push('6 a blank in a caption: ' + out.find(t => /\{|\}|undefined|NaN/.test(t)));
  if (out.some(t => /—/.test(t))) f.push('6 em dash in a caption');
  const k2 = mk(0); if (G.caption(k2) !== null || G.intro(k2) !== null) f.push('6 no rival, no text'); }

// ---- 7 build ----
{ const { spawnSync } = require('child_process'); const html = fs.existsSync(path.join(dir, 'build.js')) ? fs.readFileSync(path.join(dir, 'build.js'), 'utf8') : '';
  if (!/tc\/s4rivalgrow\.js/.test(html)) f.push('7 build.js does not inline tc/s4rivalgrow.js');
  const i = html.indexOf('s4rg'), j = html.indexOf('s4liv'); if (i < 0) f.push('7 no s4rg in build.js'); }

if (f.length) { console.log('s4-rivalgrow FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); }
console.log('s4-rivalgrow PASS');
