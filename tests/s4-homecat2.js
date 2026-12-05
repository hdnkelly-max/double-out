// Catalogue 2 (tc/homecat2.js via tc/homeitems.js): the Shed / Penthouse / Lodge fit-out. Node only. usage: node tests/s4-homecat2.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 300) : '')); };
const X = require(path.join(dir, 'tc/homecat2.js')), I = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); I.useHome(HM);
const L = I.legacy(), legacyIds = new Set(L.ITEMS.map(x => x.id)), items = X.CATS.flatMap(c => c.items.map(i => Object.assign({ cat: c.cat }, i))), HOMES = X.HOMES;
// 1 data
ok(items.length >= 300 && X.CATS.length === 29, 'at least 300 items in 29 categories', [items.length, X.CATS.length]);
ok(new Set(items.map(i => i.id)).size === items.length && !items.some(i => legacyIds.has(i.id)) && items.every(i => /^[a-z0-9_]{3,30}$/.test(i.id)), 'ids unique, never a legacy id, tidy');
ok(items.every(i => i.stage >= 0 && i.stage <= 6 && i.size >= 1 && i.size <= 4 && ['t', 'g', 's', 'u'].includes(i.render) && i.homes.length >= 1 && i.homes.every(h => HOMES.includes(h))), 'stage, size, render, homes valid');
ok(items.every(i => i.price === X.price(i.stage, i.size) && i.price >= X.BAND[i.stage][0] * .5 && i.price <= X.BAND[i.stage][1]), 'price is a pure function of (stage, size) inside the stage band');
ok(items.every(i => i.price > 0), 'no free items: nothing "comes with" a stage by accident');
HOMES.forEach(h => { const mine = items.filter(i => i.homes.includes(h)); ok(mine.length >= 140, h + ' has 140+ items', mine.length); ok(X.CATS.every(c => c.items.some(i => i.homes.includes(h))), h + ' has something in every category', X.CATS.filter(c => !c.items.some(i => i.homes.includes(h))).map(c => c.cat));
  ok(mine.filter(i => i.stage === 0 && i.price <= 60).length >= 12, h + ': 12+ things to buy from stage 1 at $60 or less', mine.filter(i => i.stage === 0 && i.price <= 60).length);
  [0, 1, 2, 3, 4, 5, 6].forEach(s => ok(mine.some(i => i.stage === s), h + ' has something new at stage ' + (s + 1))); });
ok(X.STAGES.map(s => s.trophy).join() === '3,4,7,8,9,11,11' && X.STAGES.length === 7 && X.STAGES.every((s, i) => s.stage === i + 1 && s.hubFrames === 6), 'trophy slots 3,4,7,8,9,11,11 over 7 stages, 6 hub frames');
ok(X.STAGES.every((s, i, a) => !i || (s.roomFrames >= a[i - 1].roomFrames && s.binders >= a[i - 1].binders)) && X.STAGES[6].roomFrames === 24 && X.STAGES[6].binders * 72 >= 144 + 60, 'Card Room frames and binders only grow; 4 binders hold the 144 cards and the Home Sweet Home set');
ok(!items.some(i => /avg|accur|\bstats?\b|bonus|boost|skill|odds|%|luck|\bxp\b/i.test(i.name)), 'cosmetic only: no stat words in any name');
ok(items.filter(i => i.render === 't').length + items.filter(i => i.render === 'g').length >= 120, 'at least 120 items need no new sprite (tint or glow)');
// 2 wired into the catalogue
ok(I.ITEMS.filter(x => x.homes).length === items.length, 'every item is in homeitems with its homes');
ok(I.homecat().filter(x => x.homes).every(x => x.enabled === false && x.render && x.area && x.anchor && x.minStage >= 1 && x.minStage <= 7), 'for Engine: hidden until art (enabled false), render + area + anchor + minStage 1-7');
ok(I.homecat().filter(x => x.homes && x.render === 't').every(x => Array.isArray(x.rgb) && x.rgb.length === 3), 'every tint carries an rgb');
ok(I.stageInfo(2).trophy === 7 && I.stageInfo(99).trophy === 11 && I.stageInfo(-1).trophy === 3, 'stageInfo clamps');
const slotsOf = new Set(X.CATS.map(c => c.slot)); ok(['tro_style', 'tro_light', 'tro_world', 'tro_major', 'tro_plate', 'tro_back', 'floor', 'sign', 'window', 'ceil', 'wall', 'phone', 'deco2', 'cr_frame', 'cr_binder', 'cr_shelf', 'cr_table', 'cr_seat', 'cr_light', 'cr_floor', 'cr_rug', 'cr_wall', 'cr_sign', 'cr_case', 'cr_extra'].every(s => slotsOf.has(s) && I.ALLSLOTS.includes(s)), 'the new slots exist');
ok(L.ITEMS.length === 162 && L.CATS.length === 21 && L.ALLSLOTS.length === 22, 'the legacy catalogue is unchanged (162 items, 21 categories, 22 slots)', [L.ITEMS.length, L.CATS.length, L.ALLSLOTS.length]);
['rug', 'oche', 'surround', 'cards'].forEach(sl => ok(I.ITEMS.filter(x => x.slot === sl && x.included).length === 1 && !I.BY[I.DEFAULT[sl]].homes, 'shared slot ' + sl + ' keeps its one legacy default'));
// 3 behaviour: rooms, stage, once, reserve, equip
I.setArt(I.ITEMS.map(x => x.id));
const mk = (alt, tier, bank) => { const c = { bank: bank == null ? 1e6 : bank, circuit: C.newCareer ? C.newCareer() : { level: 0, week: 1, history: [], titles: [], bank: 0 }, home: { tier: tier || 0, alt: alt } }; c.circuit.bank = c.bank; return c; };
let c = mk(null, 6); const vNone = I.view(c); ok(!vNone.cats.some(k => /^x_/.test(k.cat)), 'no room picked (old ladder rooms): none of catalogue 2 shows');
c = mk('shed', 6); let v = I.view(c), shown = v.cats.filter(k => /^x_/.test(k.cat)).flatMap(k => k.items.filter(i => i.price > 0));
ok(shown.length > 100 && shown.every(i => items.find(x => x.id === i.id).homes.includes('shed')), 'in the Shed: only Shed items show', shown.length);
c = mk('lodge', 6); ok(I.view(c).cats.filter(k => /^x_/.test(k.cat)).flatMap(k => k.items).every(i => /_own$/.test(i.id) || items.find(x => x.id === i.id).homes.includes('lodge')), 'in the Lodge: only Lodge items show');
c = mk('shed', 6); ok(I.buy(c, 'ts_glassf').why === 'Not for this room' && c.bank === 1e6, 'a Penthouse item cannot be bought in the Shed, nothing charged');
c = mk('shed', 0); let r = I.buy(c, 'ts_rata'); ok(r.stage && !r.ok, 'stage-gated (a stage 4 item at stage 1)', r);
c = mk('shed', 0); r = I.buy(c, 'tl_clip'); ok(r.ok && r.charged === 10 && c.home.owned.includes('tl_clip') && c.home.equipped.tro_light === 'tl_clip', 'buy: charged once, owned, equipped', r);
r = I.buy(c, 'tl_clip'); ok(r.ok && r.already && r.charged === 0, 'a second tap charges nothing');
c = mk('shed', 0, 5); r = I.buy(c, 'tl_clip'); ok(!r.ok, 'the tour-money reserve is kept (fails when it would eat it)', r);
c = mk('shed', 0); I.buy(c, 'tl_clip'); I.buy(c, 'tp_tape'); ok(I.on(c, 'tro_light') === 'tl_clip' && I.on(c, 'tro_plate') === 'tp_tape', 'two slots hold two items'); I.reset(c, 'tro_light'); ok(I.on(c, 'tro_light') === 'tro_light_own' && !('tro_light' in c.home.equipped), 'reset puts the room\'s own look back (no key)');
// 4 migration / old saves
c = { bank: 500, circuit: { level: 0, week: 1, bank: 500, history: [], titles: [] }, home: { tier: 3, owned: ['db_fresh', 'zz_future', 'tl_clip', 'tl_clip'], equipped: { board: 'db_fresh', tro_light: 'tl_clip', future_slot: 'q9', cr_light: 'cl_lamp', tro_plate: 'tp_gold' }, alt: 'moon' } };
I.stateOf(c); ok(c.home.owned.includes('zz_future') && c.home.owned.filter(x => x === 'tl_clip').length === 1, 'old save: unknown ids kept, dupes gone');
ok(c.home.equipped.future_slot === 'q9' && c.home.equipped.board === 'db_fresh' && c.home.equipped.tro_light === 'tl_clip', 'old save: other keys and owned equips kept');
ok(!('cr_light' in c.home.equipped) && !('tro_plate' in c.home.equipped), 'old save: an equip you do not own is removed (the room\'s own)', c.home.equipped);
ok(I.on(c, 'tro_light') === 'tro_light_own', 'bad alt "moon" = no room: catalogue 2 items show as the room\'s own (nothing drawn from another room)');
c.home.alt = 'shed'; ok(I.on(c, 'tro_light') === 'tl_clip', 'pick the Shed and your Shed items are back'); c.home.alt = 'lodge'; ok(I.on(c, 'tro_light') === 'tl_clip', 'a "*" item follows you to the Lodge');
c.home.owned.push('ts_pine'); c.home.equipped.tro_style = 'ts_pine'; I.stateOf(c); c.home.alt = 'lodge'; ok(I.on(c, 'tro_style') === 'tro_style_own' && c.home.owned.includes('ts_pine') && c.home.equipped.tro_style === 'ts_pine', 'switch Shed to Lodge: a Shed item is not drawn but stays owned and equipped, and is back if you switch again');
const before = JSON.stringify(I.stateOf(mk('shed', 2))); ok(JSON.stringify(I.stateOf(JSON.parse(JSON.stringify({ home: JSON.parse(before), bank: 1, circuit: {} }))).owned) === JSON.stringify(JSON.parse(before).owned), 'stateOf is idempotent on its own output');
// 5 the build ships it before homeitems
const bj = fs.readFileSync(path.join(dir, 'build.js'), 'utf8'); ok(bj.indexOf("'tc/homecat2.js'") > -1 && bj.indexOf("'tc/homecat2.js'") < bj.indexOf("'tc/homeitems.js'"), 'build.js ships tc/homecat2.js before tc/homeitems.js');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: catalogue 2: ' + items.length + ' items in 29 categories for the Shed, Penthouse and Lodge; price = f(stage, size); hidden until art; room-gated, stage-gated, once, reserve kept; old saves safe'); process.exit(f.length ? 1 : 0);
