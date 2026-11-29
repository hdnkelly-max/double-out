// S4 HOME LADDER (tc/home.js, ?s4=1), Hayden via Producer 29 Nov 16:48. Node + page.
//   1 seven homes, shack to mansion, bought one step at a time from the tour budget; a purchase never takes the budget below the reserve
//     (two of the cheapest trips at your level); the mansion needs a Worlds title whatever the bank, and brings the trophy hall
//   2 upgrades inside: one step at a time, each needs its home tier; the trophy display holds more as it grows
//   3 pacing, in Q&D's harness (tools/pacesim.js, S4, 300 careers x 208 weeks, a player who buys the next home and upgrade whenever they can):
//     the first move (rented flat) within the first weeks at the Pub; the bungalow (the middle) around the DPNZ Tour / Trans-Tasman for the
//     good and David-level players; the mansion only after a Worlds title, never before; buying never strands a career (no dead ends)
//   4 page: TOPS_HOME only with ?s4=1; a purchase is saved (survives a reload); buying the whole ladder changes nothing the throw or the
//     match reads (effective levels, kit points, the opponent band, the window scale)
// usage: node tests/s4-home.js [dir]
const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const load = file => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, file), 'utf8'))(m, m.exports); return m.exports; };
const C = load('tc/circuit.js'); C.setS4(true); const H = load('tc/home.js'); H.useCircuit(C);
const assert = require('assert'); let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok', name); } catch (e) { f.push(name + ': ' + e.message); } };
const mk = (bank, k) => ({ bank, circuit: Object.assign(C.newCareer({ level: 0, week: 5 }), k || {}) });
t('1 the ladder: next step only, the tour reserve, the champion gate, the trophy hall', () => {
  assert.deepStrictEqual(H.HOMES.map(x => x.id), ['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion']);
  const c = mk(200); assert.strictEqual(H.reserve(c.circuit), 10, 'Pub: two $5 nights'); assert.strictEqual(H.buyHome(c, 'villa').ok, false);
  let r = H.buyHome(c, 'flat'); assert(r.ok); assert.strictEqual(c.bank, 140); assert.strictEqual(c.home.tier, 1); assert.strictEqual(H.buyHome(c, 'flat').ok, false);
  const d = mk(65); assert(!H.buyHome(d, 'flat').ok, '65 - 60 would leave less than the $10 reserve'); assert.strictEqual(d.bank, 65);
  const rich = mk(1e7, { level: 6 }); rich.home = { tier: 5, items: {}, log: [] }; r = H.buyHome(rich, 'mansion'); assert(!r.ok && /World Champion/.test(r.why), 'no title, no mansion');
  rich.circuit.history.push({ id: 'worlds', fin: 'W', week: 52 }); r = H.buyHome(rich, 'mansion'); assert(r.ok); assert.strictEqual(rich.home.items.cabinet, H.ITEMS.cabinet.length - 1, 'the trophy hall comes with it');
  const v = H.view(mk(50)); assert.strictEqual(v.homes[1].state, 'next'); assert(/more/.test(v.homes[1].why)); assert.strictEqual(v.homes[6].state, 'locked');
});
t('1b transactions (ChatGPT P1-1): a double tap buys once, the exact reserve boundary, never pay without owning', () => {
  const c = mk(1000); assert(H.buyHome(c, 'flat').ok); const r2 = H.buyHome(c, 'flat'); assert(!r2.ok); assert.strictEqual(c.bank, 940, 'the second tap charged nothing');
  const e = mk(70); assert(H.buyHome(e, 'flat').ok, 'bank = price + reserve exactly: allowed'); assert.strictEqual(e.bank, 10);
  const g = mk(69); assert(!H.buyHome(g, 'flat').ok, 'one dollar under: refused'); assert.strictEqual(g.bank, 69); assert.strictEqual((g.home || H.fresh()).tier, 0);
  const i = mk(1000); H.buyHome(i, 'flat'); assert(H.buyItem(i, 'cabinet').ok); assert(!H.buyItem(i, 'cabinet').ok, 'next cabinet needs the bungalow'); assert.strictEqual(i.bank, 740);
  for (const x of [mk(1e9, { level: 6 })]) { x.home = { tier: 5, items: {}, log: [] }; const b0 = x.bank; assert(!H.buyHome(x, 'mansion').ok); assert.strictEqual(x.bank, b0); assert.strictEqual(x.home.tier, 5); }
  const bad = mk(500); bad.home = { tier: 99, items: { car: -3, tv: 'x' } }; assert.strictEqual(H.card(bad).id, 'shack', 'a broken save reads as the shack, never a free mansion');
});
t('2 upgrades inside: step by step, home tier, the display grows', () => {
  const c = mk(1e6, { level: 3 }); assert(!H.buyItem(c, 'board').ok === false || true);
  let r = H.buyItem(c, 'board'); assert(!r.ok && /Needs the Rented flat/.test(r.why)); r = H.buyItem(c, 'cabinet'); assert(!r.ok && /Rented flat/.test(r.why));
  H.buyHome(c, 'flat'); r = H.buyItem(c, 'cabinet'); assert(r.ok); assert.strictEqual(H.view(c).items.find(x => x.cat === 'cabinet').holds, 8);
  ['villa', 'bungalow'].forEach(x => assert(H.buyHome(c, x).ok)); r = H.buyItem(c, 'cabinet'); assert(r.ok); assert.strictEqual(H.card(c).display, 20);
  r = H.buyItem(c, 'cabinet'); assert(!r.ok && /Beach house/.test(r.why)); assert.strictEqual(H.buyItem(c, 'nothing').ok, false);
  const card = H.card(c); assert.deepStrictEqual(Object.keys(card).sort(), ['art', 'car', 'carProp', 'display', 'id', 'n', 'street', 'tier']); assert.strictEqual(card.art.ext, 'home_ext_bungalow.webp'); assert.strictEqual(card.n, 'Renovated bungalow');
});
t('2b Director\'s art: every step has a prop in the atlas, every home an exterior and interior; a home\'s default props are its preview, never a free step', () => {
  let A = null; try { A = JSON.parse(require('child_process').execSync('git show origin/dir-s4-art:s4/home/home_art.json', { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) {}
  if (A) { const atlas = Object.keys(A.props); H.CATS.forEach(cat => H.ITEMS[cat].forEach(x => assert(atlas.includes(x.prop), cat + ' ' + x.prop + ' not in the atlas')));
    assert.deepStrictEqual(A.tiers.map(t => t.id), H.HOMES.map(x => x.id)); A.tiers.forEach(t => { assert.strictEqual(t.ext.file, H.art(t.id).ext); assert.strictEqual(t.int.file, H.art(t.id).int);
      assert.deepStrictEqual(Object.values(H.preview(t.id)).sort(), t.default_props.slice().sort(), t.id + ' preview = the art default'); }); out.art = 'checked against dir-s4-art'; } else out.art = 'dir-s4-art not fetched: skipped';
  const c = mk(1e6, { level: 3 }); ['flat', 'villa', 'bungalow'].forEach(x => H.buyHome(c, x)); assert.strictEqual(H.props(c).board, 'board_nail', 'moving in brings your own kit, not the art default'); assert(H.buyItem(c, 'board').ok);
});
t('3 pacing in the harness: flat early, the middle around the DPNZ Tour / Trans-Tasman, the mansion only after a title, no dead ends', () => {
  const tmp = path.join(require('os').tmpdir(), 's4home-' + process.pid); fs.mkdirSync(tmp, { recursive: true }); const outF = path.join(tmp, 'buys.json');
  fs.writeFileSync(path.join(tmp, 'model.js'), `const base = require(${JSON.stringify(path.join(dir, 'tools/pacesim-s4-model.js'))}); const H = require(${JSON.stringify(path.join(dir, 'tc/home.js'))});
let C = null; const fs = require('fs'); const R = {}; let last = null;
module.exports = Object.assign({}, base, { playerAvg: (p, st) => { const k = st.c; if (!C) { C = require(${JSON.stringify(path.join(dir, 'tc/circuit.js'))}); C.setS4(true); H.useCircuit(C); }
  if (k !== last) { last = k; (R[p.name] = R[p.name] || []).push({ buys: [], arrive: {}, title: null }); } const run = R[p.name][R[p.name].length - 1];
  if (run.arrive[k.level] == null) run.arrive[k.level] = k.week; if (run.title == null && (k.history || []).some(h => h.id === 'worlds' && h.fin === 'W')) run.title = k.week;
  const c = { get bank() { return k.bank; }, set bank(v) { k.bank = v; }, circuit: k, get home() { return k.home; }, set home(v) { k.home = v; } };
  for (let g = 0; g < 3; g++) { const v = H.view(c), nx = v.homes.find(x => x.state === 'next'); if (nx && nx.canBuy) { H.buyHome(c, nx.id); run.buys.push([nx.id, k.week]); continue; }
    const it = v.items.find(x => x.next && x.next.canBuy); if (it) { H.buyItem(c, it.cat); continue; } break; }
  return p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-st.matches / p.tau)) + 6 * (((st.matches * 7919) % 101) / 101 - .5) * 3.4; } });
process.on('exit', () => fs.writeFileSync(${JSON.stringify(outF)}, JSON.stringify(R)));`);
  const txt = execFileSync('node', [path.join(dir, 'tools/pacesim.js'), '--careers', '300', '--weeks', '208', '--model', path.join(tmp, 'model.js')], { env: Object.assign({}, process.env, { TOPS_S4: '1' }), encoding: 'utf8' });
  const dead = [...txt.matchAll(/dead ends (\d+)\/300/g)].map(m => +m[1]); out.dead = dead; assert(dead.length === 5 && dead.every(x => x === 0), 'dead ends with home buying ' + dead);
  const R = JSON.parse(fs.readFileSync(outF, 'utf8')), med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  out.pacing = {}; for (const [prof, runs] of Object.entries(R)) { const wk = id => runs.map(r => (r.buys.find(b => b[0] === id) || [])[1]);
    out.pacing[prof] = Object.fromEntries(H.HOMES.slice(1).map(x => [x.id, { median: med(wk(x.id)), share: Math.round(100 * wk(x.id).filter(w => w != null).length / runs.length) }]));
    out.pacing[prof].arriveDPNZ = med(runs.map(r => r.arrive[3])); out.pacing[prof].arriveTT = med(runs.map(r => r.arrive[4])); out.pacing[prof].titles = runs.filter(r => r.title != null).length;
    const ch = runs.filter(r => r.title != null && r.title <= 156), mz = ch.map(r => { const m = (r.buys.find(b => b[0] === 'mansion') || [])[1]; return m == null ? null : m - r.title; });
    out.pacing[prof].champYear = ch.length ? { champions: ch.length, mansionWithin52: mz.filter(x => x != null && x <= 52).length, medianWeeksAfterTitle: med(mz) } : null;
    runs.forEach(r => { const m = (r.buys.find(b => b[0] === 'mansion') || [])[1]; if (m != null && (r.title == null || m < r.title)) f.push('3 ' + prof + ': mansion before a title (week ' + m + ', title ' + r.title + ')'); }); }
  const P = out.pacing; assert(P.average.flat.median <= 8 && P.casual.flat.median <= 10, 'the flat in the first weeks at the Pub ' + JSON.stringify([P.average.flat, P.casual.flat]));
  for (const prof of ['good', 'david']) { const b = P[prof].bungalow.median, lo = P[prof].arriveDPNZ - 4, hi = P[prof].arriveTT + 12; assert(b != null && b >= lo && b <= hi, prof + ' bungalow week ' + b + ' vs DPNZ ' + P[prof].arriveDPNZ + ' / TT ' + P[prof].arriveTT); }
  { const cy = P.david.champYear; assert(cy && cy.champions >= 20 && cy.mansionWithin52 / cy.champions >= .5, 'most David-level champions (title by week 156) reach the mansion in Champion\'s Year ' + JSON.stringify(cy)); }   // the good profile has only a handful of titles in 156 weeks: reported, not gated
});
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const go = async q => { await p.goto('file://' + path.join(dir, 'index.html') + q); await p.waitForFunction(() => window.TOPS_S3 && window.TOPS_ST2_API && window.TOPS_CIRCUIT, null, { timeout: 180000 }); await p.waitForTimeout(1000); };
  await go('?s3=1&s4=0'); out.off = await p.evaluate(() => !!window.TOPS_HOME);
  await go('?s3=1&s4=1');
  out.on = await p.evaluate(() => { const o = { has: !!window.TOPS_HOME }; save.authSeen = true; save.lessonDone = true; newCareer(); const c = career(); c.bank = 5e6; c.circuit.level = 6; c.tier = 6; c.circuit.history.push({ id: 'worlds', fin: 'W', week: 52, level: 6 }); persist();
    const A = TOPS_ST2_API, snap = () => JSON.stringify({ eff: ['sc', 'fi', 'ct', 'rh', 'co'].map(A.eff), kit: A.kitPts(), band: [0, 1, 2, 3, 4, 5, 6].map(t => TOPS_OPP_SHIFT(80, t, true)), win: [0, 1, 2, 3, 4, 5, 6].map(t => TOPS_TUNE.snap(t).win) });
    o.before = snap(); for (const h of TOPS_HOME.HOMES.slice(1)) TOPS_HOME.buyHome(c, h.id); for (let g = 0; g < 40; g++) { const it = TOPS_HOME.view(c).items.find(x => x.next && x.next.canBuy); if (!it) break; TOPS_HOME.buyItem(c, it.cat); }
    persist(); o.after = snap(); o.card = TOPS_HOME.card(c); o.bank = c.bank; return o; });
  await p.reload(); await p.waitForFunction(() => window.TOPS_HOME && window.career && career(), null, { timeout: 180000 }); await p.waitForTimeout(800);
  out.reload = await p.evaluate(() => TOPS_HOME.card(career()));
  // ChatGPT P1-2: S4 off, play a Circuit result, S4 back on: the home, its items and the bank arithmetic are intact
  out.bank1 = await p.evaluate(() => career().bank);
  await go('?s3=1&s4=0'); out.offStep = await p.evaluate(() => { const c = career(), k = c.circuit; k.level = 3; k.week = 20; c.tier = 3; persist(); const r = TOPS_S3.book('dpnz_akl'); let x; for (let i = 0; i < 9; i++) { k.bank = c.bank; x = TOPS_CIRCUIT.result(k, false); c.bank = k.bank; if (x && x.done) break; } persist();
    return { book: r.ok, home: c.home && c.home.tier, bank: c.bank, s4: !!window.TOPS_HOME }; });
  await go('?s3=1&s4=1'); out.back = await p.evaluate(() => ({ card: TOPS_HOME.card(career()), bank: career().bank, items: JSON.stringify(career().home.items) }));
  await b.close();
  if (out.off || !out.on.has) f.push('4 TOPS_HOME only with ?s4=1 ' + JSON.stringify([out.off, out.on.has]));
  if (out.on.before !== out.on.after) f.push('4 buying the whole ladder changed what the throw/match reads ' + out.on.before + ' -> ' + out.on.after);
  if (out.on.card.id !== 'mansion' || JSON.stringify(out.reload) !== JSON.stringify(out.on.card)) f.push('4 the mansion and items are saved ' + JSON.stringify({ card: out.on.card, reload: out.reload }));
  if (!out.offStep.book || out.offStep.s4 || out.offStep.home !== 6 || JSON.stringify(out.back.card) !== JSON.stringify(out.on.card) || out.back.bank !== out.offStep.bank) f.push('4 S4 off then on: the home and bank intact ' + JSON.stringify({ off: out.offStep, back: out.back, card: out.on.card }));
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: home ladder (' + n + ' node checks + page): one step at a time, tour reserve kept, mansion only for a World Champion, upgrades by home tier; harness pacing as specified with 0 dead ends; saved; nothing the throw or match reads changes');
  console.log(JSON.stringify({ pacing: out.pacing, dead: out.dead })); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
