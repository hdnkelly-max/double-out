// Day-2 return row model (doc 149 section 5): tc/s4return.js. Pure, not wired. Node only. usage: node tests/s4-return.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const R = require(path.join(dir, 'tc/s4return.js')), CIR = require(path.join(dir, 'tc/circuit.js')), LV = require(path.join(dir, 'tc/levelrewards.js')); const f = [];
const deps = { circuit: CIR, lvrew: LV }; const base = () => ({ tier: 0, wins: 1, losses: 1, circuit: { level: 0, week: 2, bank: 90, history: [{ id: 'pub_night', fin: 'W' }] }, v3: { lv: 3, xp: 42 } });
const need = fs.readFileSync(path.join(dir, 'career3.js'), 'utf8').match(/function lvNeed\(L\)\{([^}]*)\}/);
// 1. the three facts, in order, from data the save already holds
{ const v = R.view(base(), deps);
  if (!v.show) f.push('a career with a finished match is a return visit');
  if (!v.fixture || v.fixture.quiet || !v.fixture.name || v.fixture.id !== CIR.calendar(base().circuit)[0].id) f.push('fixture is the first event of TOPS_CIRCUIT.calendar: ' + JSON.stringify(v.fixture));
  if (!v.level || v.level.text !== 'Level 3 · 42/190 XP' || v.level.pct !== 22) f.push('level line: ' + JSON.stringify(v.level));
  const t = LV.teaser(3, 0, { noCash: true }); if (!v.next || v.next.lv !== 4 || !v.next.text.includes(t.next.n)) f.push('next unlock is the teaser\'s next reward: ' + JSON.stringify(v.next));
  if (v.row.length !== 3) f.push('row has three lines, got ' + v.row.length); }
// 2. the XP cost table matches career3.js (the module carries a copy); Levels 1 to 4 and a few high ones
{ const cl = new Function('L', (need ? need[1] : 'return -1;')); for (const L of [1, 2, 3, 4, 5, 12, 40, 99]) { const v = R.view(Object.assign(base(), { v3: { lv: L, xp: 1 } }), deps); if (v.level.need !== cl(L)) f.push('lvNeed copy drifted at level ' + L + ': ' + v.level.need + ' vs ' + cl(L)); } }
// 3. return visit only: a brand-new career shows nothing; one finished match shows it
{ const fresh = { tier: 0, circuit: { level: 0, week: 1, bank: 100, history: [] }, v3: { lv: 1, xp: 0 } }; if (R.view(fresh, deps).show) f.push('no finished match: no return row');
  const one = JSON.parse(JSON.stringify(fresh)); one.circuit.history.push({ id: 'pub_night', fin: 'L' }); if (!R.view(one, deps).show) f.push('history alone (one finished night) counts as a return visit');
  const w = Object.assign(JSON.parse(JSON.stringify(fresh)), { wins: 1 }); if (!R.view(w, deps).show) f.push('a win counts as a return visit'); }
// 4. a quiet week says so (no event this week), never blank
{ const c = base(); let found = false; for (let lv = 0; lv < 8 && !found; lv++) for (let wk = 1; wk < 120 && !found; wk++) { c.circuit.level = lv; c.circuit.week = wk; if (!CIR.calendar(c.circuit).filter(e => !e.invite).length) found = true; }
  if (!found) f.push('test needs a quiet week to exist at some level'); else { const v = R.view(c, deps); if (!v.fixture.quiet || v.fixture.text !== R.QUIET || v.row[0] !== R.QUIET) f.push('quiet week wording: ' + JSON.stringify(v.fixture)); } }
// 5. an invitation is not "next up" (the Q-School invite is a choice, not a fixture)
{ const c = base(); c.circuit.level = 3; c.circuit.week = 1; const cal = CIR.calendar(c.circuit); const v = R.view(c, deps); if (v.fixture.id && cal.find(e => e.id === v.fixture.id && e.invite)) f.push('an invite is never the fixture'); }
// 6. top level and bad input never throw; the row degrades to what exists
{ for (const bad of [null, undefined, {}, { v3: {} }, { v3: { lv: 100, xp: 0 }, circuit: {} }, { circuit: { level: 99, week: 1, history: [] }, v3: { lv: 2, xp: 9999 } }]) { try { const v = R.view(bad, deps); if (!Array.isArray(v.row) || typeof v.show !== 'boolean') f.push('shape on ' + JSON.stringify(bad)); } catch (e) { f.push('threw on ' + JSON.stringify(bad) + ': ' + e.message); } }
  const top = R.view({ tier: 0, wins: 1, circuit: base().circuit, v3: { lv: 100, xp: 0 } }, deps); if (top.next) f.push('no next unlock past level 100');
  const over = R.view({ wins: 1, v3: { lv: 2, xp: 9999 } }, deps); if (over.level.xp > over.level.need || over.level.pct > 100) f.push('xp is clamped to the level cost'); }
// 7. NO ADVANTAGE: the same career with or without anything bought gives the same row; the field list is pinned; nothing in it is a price or a payout
{ const a = base(), b = base(); b.owns = ['everything']; b.home = { alt: 'penthouse' }; b.card = true; b.sponsors = [1, 2, 3]; b.bought = 9; b.bank = 9e9; const A = R.view(a, deps), B = R.view(b, deps);
  if (JSON.stringify(A) !== JSON.stringify(B)) f.push('purchases, items and wealth must not change the row');
  if (JSON.stringify(Object.keys(A)) !== JSON.stringify(R.FIELDS)) f.push('field list pinned: ' + Object.keys(A).join(',')); const nx = R.view(base(), deps).next; if (nx && /\$\d/.test(nx.text)) f.push('the unlock line never quotes a payout'); }
// 8. pure: the career is not changed, nothing is stored, no globals needed with deps passed
{ const c = base(), s = JSON.stringify(c); R.view(c, deps); R.view(c, deps); if (JSON.stringify(c) !== s) f.push('view must not change the career');
  const src = fs.readFileSync(path.join(dir, 'tc/s4return.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/localStorage|sessionStorage|document\.|fetch\(|Date\.now|Math\.random|persist\(|setTimeout/.test(src)) f.push('pure: no storage, DOM, clock, network or timers'); }
// 9. dry run (doc 152): after every one of the first 20 matches, for the rough, typical and strong player, the row has a level line and a next unlock exactly one level away, and never quotes a dollar amount
{ const { out } = require(path.join(dir, 'tools/return-dry-run-152.js')); for (const p of out) for (const r of p.rows) { if (!r.show || !r.level || !r.next) f.push(p.n + ' match ' + r.m + ': the row is complete'); else { if (r.away !== 1) f.push(p.n + ' match ' + r.m + ': the next unlock is the next level'); if (/\$/.test(r.next)) f.push(p.n + ' match ' + r.m + ' quotes a payout: ' + r.next); } }
  const m5 = out.find(p => p.n === 'rough').rows.find(r => r.m === 8); if (m5.next !== 'Level 5 · Racing green shirt + 2 card picks') f.push('the milestone line drops the $ bonus: ' + m5.next); }
// 10. reward accuracy (ChatGPT 12:50): a no-repair home previews the flight it will get, not a working bee; an owned colour is never named; no payout; no colons stacked
{ const c = base(); const nr = R.view(c, Object.assign({ noRepair: true }, deps)).next.text; if (!/Level 4 · .*flights/.test(nr) || /Working bee/.test(nr)) f.push('a home with no quick repairs previews a flight colour: ' + nr);
  const c4 = Object.assign(base(), { v3: { lv: 4, xp: 5 } }); const os = R.view(c4, Object.assign({ ownsShirt: () => true }, deps)).next.text; if (!/Level 5 · a new shirt colour \+ 2 card picks/.test(os) || /Racing/.test(os)) f.push('an owned shirt colour is never named: ' + os);
  const c4b = Object.assign(base(), { v3: { lv: 4, xp: 5, unl: [{ k: 'shirt', v: '#0b3d2e' }] } }); if (/Racing/.test(R.view(c4b, deps).next.text)) f.push('a shirt already unlocked in this run is never named');
  const lv = R.view(base(), deps); if (/:\s/.test(lv.level.text) || /Level \d+:/.test(lv.next.text)) f.push('no repeated colons in the row: ' + lv.level.text + ' / ' + lv.next.text); }
if (f.length) { console.log('s4-return FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-return PASS');
