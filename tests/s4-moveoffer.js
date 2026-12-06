// Sponsor move-out offer trigger (tc/s4moveoffer.js) and its wiring in tc/s4house.js. Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const M = require(path.join(dir, 'tc/s4moveoffer.js')); const base = { here: 'shed', io: 'int', level: 2, sponsorId: 'shank', sheetOpen: false, midMatch: false };
const t = (ctx, want, msg) => { M.reset(); const r = M.due(Object.assign({}, base, ctx)); if (r.offer !== want) f.push(msg + ' (got ' + r.offer + ': ' + r.why + ')'); return r; };
t({}, true, 'level 2 with a sponsor offers'); t({ level: 1 }, false, 'level 1 no'); t({ level: 0 }, false, 'level 0 no');
t({ sponsorId: null, level: 2 }, false, 'level 2 with no sponsor waits'); t({ sponsorId: null, level: 3 }, true, 'level 3 fallback with no sponsor offers'); t({ sponsorId: '' , level: 3 }, true, 'empty sponsor = none');
t({ here: 'lodge' }, false, 'only from the shed'); t({ here: 'penthouse' }, false, 'never from the penthouse'); t({ io: 'ext' }, false, 'indoors only'); t({ midMatch: true }, false, 'never mid match'); t({ sheetOpen: true }, false, 'not over another sheet');
// not now: not asked again for the same level and sponsor, asked again after a promotion or a new sponsor
M.reset(); let r = M.due(base); if (!r.offer) f.push('first ask'); M.shown(r.key); if (M.due(base).offer) f.push('asked again after Not yet');
if (!M.due(Object.assign({}, base, { level: 3 })).offer) f.push('a promotion asks again'); if (!M.due(Object.assign({}, base, { sponsorId: 'other' })).offer) f.push('a new sponsor asks again');
if (M.due(Object.assign({}, base, { level: 3 })).key === r.key) f.push('key changes with level');
// junk never throws, never offers
for (const j of [undefined, null, 5, 'x', [], {}, { here: 'shed', io: 'int', level: 'abc' }, { here: 'shed', io: 'int', level: NaN, sponsorId: 7 }, { here: 'shed', io: 'int', level: Infinity, sponsorId: {} }]) { M.reset(); let x; try { x = M.due(j); } catch (e) { x = null; } if (!x || typeof x.offer !== 'boolean') f.push('junk threw ' + JSON.stringify(j)); else if (j && j.level === 'abc' && x.offer) f.push('junk level offered'); }
M.shown(5); M.shown(undefined);
// no save writes and no stat words in the module
const src = fs.readFileSync(path.join(dir, 'tc/s4moveoffer.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/localStorage|persist|\.bank|average|avg/.test(src)) f.push('module must not touch saves, money or averages');
// wiring: s4house asks the module, keeps the old rule when it is missing, marks shown
const h = fs.readFileSync(path.join(dir, 'tc/s4house.js'), 'utf8'); if (!/TOPS_MOVEOFFER/.test(h) || !/MO\.due\(/.test(h) || !/MO\.shown\(moKey\)/.test(h) || !/lv0 < MOVE_LV/.test(h)) f.push('s4house moveOffer not wired to TOPS_MOVEOFFER with the old rule as fallback');
const b = fs.readFileSync(path.join(dir, 'build.js'), 'utf8'); if (!/s4moveoffer\.js/.test(b) || !/\+s4mo\b/.test(b)) f.push('build.js does not include s4moveoffer');
if (f.length) { console.log('s4-moveoffer FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-moveoffer PASS');
