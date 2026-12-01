// Move-in repairs, inside and outside (tc/home.js + tc/homeitems.js; wip/s4/house-repairs.md). Node only.
//  - every stage: 4-5 inside jobs and 4-6 outside jobs (the shack roughest); ONE cheap first job per house (the shack's lands with the
//    starting bank, reserve kept), then steep steps (Hayden: 'make repairs pricey, take a while to fully fix')
//  - one job = one charge, once; the condition line counts inside + outside; 'done up' logged once
//  - physical gates only, on NEW purchases (inside: paint -> walls, light -> power, rug/oche -> floor, plug-ins -> power; outside: house
//    colour -> facade, fence -> fence, path -> path, garden -> lawn); 'Fix + buy' = one charge; owned items never gated
//  - a view's jobs go live only when ALL that view's art has landed (one Career job can switch off several of Director's art pieces);
//    the list is fixed at move-in; old saves keep their room; styles drawn on a stage with open inside jobs only when their art covers them
//  - never blocks tonight: every charge keeps the reserve and tonight's entry
// usage: node tests/s4-home-repairs.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')), I = require(path.join(dir, 'tc/homeitems.js')); C.setS4(true); H.useCircuit(C); I.useHome(H); I.setArt(I.ITEMS.map(x => x.id));
const car = (bank, o) => Object.assign({ bank, circuit: C.newCareer({ week: 3, bank }) }, o || {});
const SID = ['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion'];
const jobs = (sid, v) => H.REPAIRS[sid].filter(x => !v || x[6] === v);
const artOf = (sid, v) => [...new Set(jobs(sid, v).flatMap(x => x[4]))];
const allArt = (sids, views) => Object.fromEntries(sids.map(s => [s, { classic: (views || ['inside', 'outside']).flatMap(v => artOf(s, v)) }]));
// shape: 4-5 inside everywhere, 4-6 outside, shack outside the roughest; one cheap first job; steep steps; prices climb by stage
ok(SID.every(s => jobs(s, 'inside').length >= 4 && jobs(s, 'inside').length <= 5), 'inside: 4-5 jobs at every stage', SID.map(s => jobs(s, 'inside').length));
ok(SID.every(s => jobs(s, 'outside').length >= 4 && jobs(s, 'outside').length <= 7) && jobs('shack', 'outside').map(x => x[0]).sort().join() === 'ex_fence,ex_lawn,ex_paint,ex_path,ex_roof,ex_rubbish', 'outside: Director\'s final exterior jobs', SID.map(s => jobs(s, 'outside').length));
const tot = s => H.REPAIRS[s].reduce((a, x) => a + x[3], 0);
ok(SID.every((s, i) => i === 0 || tot(s) > tot(SID[i - 1])), 'whole-house work climbs every stage', SID.map(tot));
ok(['shack', 'flat'].every(s => Math.min(...jobs(s, 'inside').map(x => x[3])) === 10), 'one $10 first job inside the shack and the flat');
ok(SID.every(s => { const p = jobs(s, 'inside').map(x => x[3]).sort((a, b) => a - b); return p[p.length - 1] >= 8 * p[0]; }), 'steep: the biggest inside job is 8x+ the first', SID.map(s => jobs(s, 'inside').map(x => x[3])));
ok(tot('mansion') >= 150000, 'Palace-level repairs properly expensive', tot('mansion'));
// before any art is known: no work, no gates
let c = car(60); ok(H.condition(c).total === 0 && H.repairs(c).length === 0 && !H.gateOf(c, 'pa_navy', 'paint'), 'art not known yet: no work, no gates');
// inside art for shack + flat lands (Director's dm_* pieces); outside art not yet: only the inside jobs go live
H.setRepairArt(Object.assign(allArt(['shack', 'flat'], ['inside']), { villa: { classic: artOf('villa', 'inside'), modern: artOf('villa', 'inside') } }));
ok(H.condition(c).total === 5 && H.condition(c).outside.total === 0 && H.condition(c).line === 'Rundown · 0/5 repairs', 'inside art in, outside not: the shack has its 5 inside jobs', H.condition(c));
ok(artOf('shack', 'inside').slice().sort().join() === 'dm_cobweb,dm_floor,dm_grime,dm_line,dm_paint,dm_roof,dm_rubbish,dm_window', 'the shack\'s jobs cover all 8 of Director\'s art pieces', artOf('shack', 'inside'));
const rs = H.reserveOf(c.circuit, { tonight: true }).rs; ok(rs <= 20, 'shack reserve small', rs);
let r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(r.ok && r.charged === 10 && c.bank === 50 && r.condition.line === 'Getting there · 1/5 repairs', 'first fix lands in the first minute', r);
r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(r.ok && r.already && c.bank === 50, 'a second tap charges nothing', r);
r = H.repair(c, 'dm_ceiling'); ok(!r.ok && c.bank === 50, 'another stage\'s job refused', r);
r = H.repair(c, 'dm_roof', { tonight: true }); ok(!r.ok && r.short && c.bank === 50 && /tour money stays/.test(r.why), 'the big jobs are real goals: short, nothing charged, reserve kept', r);
// gates (inside): paint -> the walls job, rug -> floor; no power job at the shack, so lights and plug-ins are free
ok(H.gateOf(c, 'pa_navy', 'paint').id === 'dm_line' && !H.gateOf(c, 'li_clamp', 'light') && H.gateOf(c, 'ru_flag', 'rug').id === 'dm_floor' && !H.gateOf(c, 'bt_arcade', 'entertainment'), 'inside gates', H.gateOf(c, 'pa_navy', 'paint'));
ok(!H.gateOf(c, 'pl_fern', 'plant_floor') && !H.gateOf(c, 'fr_gold', 'cards') && !H.gateOf(c, 'tr_rack', 'trophy') && !H.gateOf(c, 'db_pro', 'board'), 'plants, cards, trophies and the board are never gated');
const shackPaint = I.ITEMS.find(x => x.slot === 'paint' && x.minStage === 0 && x.price > 0 && !x.included && !x.comes && !x.reward);
const lineP = jobs('shack', 'inside').find(x => x[0] === 'dm_line')[3];
c.bank = 2000; let b0 = c.bank, d0 = H.condition(c).done; r = I.buy(c, shackPaint.id, { tonight: true });
ok(!r.ok && r.needsFix === 'dm_line' && c.bank === b0 && /Line and paint the walls first/.test(r.why), 'a gated new item says what to fix first, nothing charged', r);
const v = I.view(c, { tonight: true }).cats.find(x => x.slot === 'paint').items.find(x => x.id === shackPaint.id); ok(v.fix && v.fix.id === 'dm_line' && v.fix.price === lineP, 'the Customise view carries the fix', v);
r = I.buy(c, shackPaint.id, { tonight: true, fix: true }); ok(r.ok && r.charged === shackPaint.price + lineP && c.bank === b0 - shackPaint.price - lineP && r.fixed.join() === 'dm_line' && H.condition(c).done === d0 + 1, 'Fix + buy: one charge for both', { r, bank: c.bank });
// Fix + buy short by $1: nothing charged
c = car(60); const rug = I.ITEMS.find(x => x.slot === 'rug' && x.minStage === 0 && x.price > 0 && !x.comes && !x.reward), floorP = jobs('shack', 'inside').find(x => x[0] === 'dm_floor')[3];
const res = H.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res + rug.price + floorP - 1; r = I.buy(c, rug.id, { tonight: true, fix: true }); ok(!r.ok && r.short && c.bank === res + rug.price + floorP - 1 && H.condition(c).done === 0, 'Fix + buy short by $1: nothing charged', r);
// owned items are never gated
c = car(500); I.stateOf(c).owned.push(rug.id); r = I.buy(c, rug.id); ok(r.ok && r.already && r.charged === 0, 'owned item: equips, no gate', r);
// outside art lands: a NEW career gets both views; an existing shack keeps the list fixed at move-in
const fixedAtMoveIn = H.condition(c).total; H.setRepairArt(Object.assign(allArt(['shack', 'flat']), { villa: { classic: artOf('villa', 'inside'), modern: artOf('villa', 'inside') } }));
ok(H.condition(c).total === fixedAtMoveIn, 'outside art landing later never adds work to a room you live in', H.condition(c));
c = car(60); ok(H.condition(c).total === 11 && H.condition(c).inside.total === 5 && H.condition(c).outside.total === 6, 'a new career: 5 inside + 6 outside, one condition line', H.condition(c));
ok(H.repairs(c, { view: 'ext' }).length === 6 && H.repairs(c, { view: 'outside' }).length === 6 && H.repairs(c, { view: 'outside' }).every(x => x.view === 'outside'), 'repairs(c, {view}) filters');
// outside gates on the exterior slots
ok(['ext_colour', 'ext_door', 'ext_light', 'ext_porch'].every(sl => H.gateOf(c, 'x', sl).id === 'ex_paint') && ['ext_plants', 'ext_flag'].every(sl => H.gateOf(c, 'x', sl).id === 'ex_lawn') && H.gateOf(c, 'x', 'ext_path').id === 'ex_path' && ['ext_fence', 'ext_letterbox'].every(sl => H.gateOf(c, 'x', sl).id === 'ex_fence'), 'outside gates = Director\'s unlock map');
ok(H.gateOf(c, 'pa_white', 'paint').id === 'dm_line', 'inside walls gate on the inside job, never an outside one', H.gateOf(c, 'pa_white', 'paint'));
// a new fence or path IS the fix: the greater of the two, never both (ChatGPT r2)
{ const fJob = H.repairs(c, { view: 'outside' }).find(x => x.id === 'ex_fence'), picket = I.BY.xf_rail, slat = I.ITEMS.find(x => x.slot === 'ext_fence' && x.minStage === 0 && x.price > 0);
  c.bank = 5000; b0 = c.bank; r = I.buy(c, picket.id, { tonight: true }); const want = Math.max(picket.price, fJob.price);
  ok(r.ok && r.replaced && r.charged === want && c.bank === b0 - want && H.repairs(c, { view: 'outside' }).find(x => x.id === 'ex_fence').done, 'a new fence replaces the broken one: charged the greater, the job done', { r, want }); }
// finish the shack (both views): 'done up' once
c = car(1e6); H.repairs(c).forEach(j => H.repair(c, j.id, { tonight: true })); ok(H.condition(c).word === 'Done up' && c.home.log.filter(x => x.doneUp).length === 1, 'all eleven: Done up, logged once', H.condition(c));
// move: the flat brings its own work; the renovate card shows it
// (Hayden 7:21pm v5.03: cleared mess never comes back. A fully done-up shack hands the flat over done: nothing of the same rubbish, walls, floor, ceiling or outside work returns)
ok(H.nextWork(c).jobs === 0 && H.nextWork(c).total === 0, 'the renovate card shows no work for mess already cleared', H.nextWork(c));
r = H.renovate(c, { style: 'classic' }); ok(r.ok && r.work.jobs === 0 && H.condition(c).total === 8 && H.condition(c).done === 8 && H.condition(c).word === 'Done up', 'the flat arrives with the shack\'s cleared jobs kept done (8/8)', r);
{ const c2 = car(1e6); ['dm_rubbish', 'dm_line', 'ex_rubbish'].forEach(j => H.repair(c2, j, { tonight: true })); const nw = H.nextWork(c2); const r2 = H.renovate(c2, { style: 'classic' }); const ids = H.repairs(c2).filter(x => !x.done).map(x => x.id).sort();
  ok(r2.ok && nw.jobs === r2.work.jobs && H.condition(c2).done === 3 && !ids.includes('dm_rubbish') && !ids.includes('dm_walls') && !ids.includes('ex_rubbish') && ids.includes('dm_ceiling') && ids.includes('ex_path'), 'a part-cleared shack: the flat keeps only the cleared ones done, the rest are open', { nw, r2: r2.work, ids }); }
// styles: Modern's flat art missing -> Modern not offered while inside jobs are open; once done up, offered
c = car(1e6); H.repairs(c).forEach(j => H.repair(c, j.id, { tonight: true })); H.setStyleArt({ flat: ['modern'], villa: ['modern'] });
ok(!H.styles(c, 1).some(x => x.id === 'modern'), 'Modern not offered for a flat with open jobs its art doesn\'t cover', H.styles(c, 1));
r = H.renovate(c, { style: 'modern' }); ok(!r.ok && c.home.tier === 0, 'renovating into Modern refused for now', r);
r = H.renovate(c, { style: 'classic' }); ok(r.ok, 'classic flat ok'); H.repairs(c).forEach(j => H.repair(c, j.id, { tonight: true }));
ok(H.styles(c).some(x => x.id === 'modern' && x.art), 'once the flat is done up, Modern is offered there', H.styles(c));
ok(H.styles(c, 2).some(x => x.id === 'modern'), 'Modern villa offered (its art covers the inside work; outside art is style-free)');
// a stage whose art isn't all in: no work at move-in
c = car(1e6, { home: { tier: 2, rv: 1, repair: { villa: { jobs: [], done: [] } } } }); r = H.renovate(c, { style: 'classic' }); ok(r.ok && H.condition(c).total === 0, 'bungalow without its art: no move-in work', H.condition(c));
// old saves: the current room stays as it is
c = car(500, { home: { tier: 2, items: {}, log: [{ what: 'Do-up villa', price: 700 }] } }); ok(H.condition(c).total === 0 && !H.gateOf(c, 'pa_navy', 'paint') && c.home.rv === 1, 'old save at the villa: no work, no gates');
c = car(500, { home: { tier: 0, owned: ['pl_fern'], equipped: {} } }); ok(H.condition(c).total === 0, 'old save in the shack with a purchase: no work');
c = car(500, { home: { tier: 0 } }); ok(H.condition(c).total === 11, 'old save in the shack with nothing done: the shack is rundown');
// tonight is never blocked
c = car(60); const res2 = H.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res2 + 9; r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(!r.ok && r.short && c.bank === res2 + 9 && /tour money stays/.test(r.why), 'short by $1: refused, reserve kept, reason shown', r);
// setRepairArt also takes job ids (Engine's hub passes them): a job id stands for all its art pieces
H.setRepairArt(Object.fromEntries(SID.map(s => [s, { classic: jobs(s).map(x => x[0]) }]))); { const c2 = car(60); ok(H.condition(c2).total === 11, 'job ids passed to setRepairArt (Engine\'s way) cover their art', H.condition(c2)); }
// merge: a second caller adds, never wipes (Engine's inside + Career's outside)
H.setRepairArt({ villa: { classic: artOf('villa', 'inside') } }); H.setRepairArt({ villa: { classic: artOf('villa', 'outside') } }, { merge: true });
{ const c3 = car(1e6, { home: { tier: 1, rv: 1, repair: { flat: { jobs: [], done: [] } } } }); H.renovate(c3, { style: 'classic' }); ok(H.condition(c3).inside.total === 5 && H.condition(c3).outside.total === 5, 'merged art: the villa has both views', H.condition(c3)); }
// cosmetic only
const src = require('fs').readFileSync(path.join(dir, 'tc/home.js'), 'utf8'); ok(!/oppAvg|winProb|throwAvg|playerAvg/.test(src.slice(src.indexOf('MOVE-IN REPAIRS'))), 'repairs never read a throw or an opponent');
console.log(f.length ? 'FAIL s4-home-repairs\n - ' + f.join('\n - ') : 'PASS s4-home-repairs'); process.exit(f.length ? 1 : 0);
