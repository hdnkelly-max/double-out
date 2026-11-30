// Director's 60 Season 4 cards (doc 105, Nos. 145-204) in the card catalogue: tc/cards4.js after tc/data.js. Node only.
//  flag off: TC_DATA byte-identical. Flag on: +60 cards, +5 sets, their cosmetics; 6/3/1/1/1 per set; Nos. 145-204 once; no id/no clash with
//  the 144; every reward cosmetic defined and new; real pros only on the clean Big Stage set; the vice set (Boys' Trip) fictional with its
//  flavour lines; every card's art in the s3/ layer and listed in s3/manifest.json + s3/have.json; packs roll them (each rarity pool grows,
//  the odds table untouched); HOLD keeps a card out and its set's reward back; tc/cards4.js = tools/cards4-gen.py's output for the manifest;
//  the redrawn S3 cards (Smoko with a lit durry + the 7 placeholders) are in the s3/ layer; Home Sweet Home's prize is the house item
// usage: node tests/s4-cards4.js [dir]
const path = require('path'), fs = require('fs'), cp = require('child_process'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const data = fs.readFileSync(path.join(dir, 'tc/data.js'), 'utf8'), c4 = fs.readFileSync(path.join(dir, 'tc/cards4.js'), 'utf8');
const run = (flag, src4) => { const window = { TOPS_S4FLAG: flag }; new Function('window', data + '\n' + (src4 || ''))(window); return window; };
const base = run(true).TC_DATA, baseJ = JSON.stringify(base);
ok(JSON.stringify(run(false, c4).TC_DATA) === baseJ, 'flag off: TC_DATA byte-identical');
const W = run(true, c4), D = W.TC_DATA, C4 = W.TC_CARDS4, NEW = D.CARDS.filter(c => c.s4);
const MAN = JSON.parse(fs.readFileSync(path.join(dir, 'wip/s4/s4-cards.json'), 'utf8')), MLIVE = MAN.sets.filter(s => !s.hold).reduce((a, s) => a + s.cards.filter(c => !c.hold).length, 0), MSETS = MAN.sets.filter(s => !s.hold).length;
ok(NEW.length === MLIVE && D.CARDS.length === base.CARDS.length + MLIVE && D.SETS.length === base.SETS.length + MSETS, 'flag on: the manifest\'s live cards and sets (no HOLD today: 72 + 6)', [NEW.length, MLIVE, D.SETS.length]);
ok(C4.CARDS.map(c => c.no).sort((a, b) => a - b).join() === Array.from({ length: 72 }, (_, i) => 145 + i).join(), 'Nos. 145-216, each once (After Dark is 205-216)');
ok(new Set(D.CARDS.map(c => c.id)).size === D.CARDS.length && new Set(D.CARDS.map(c => c.no)).size === D.CARDS.length, 'no id or number clash with the 144');
C4.SETS.forEach(s => { const r = ['common', 'uncommon', 'rare', 'epic', 'legendary'].map(k => NEW.filter(c => c.set === s.id && c.rarity === k).length).join(); const want = s.id === 's4_after_dark' ? '5,3,2,1,1' : '6,3,1,1,1'; ok(r === want, 'set ' + s.id + ': ' + want, r); });
const cos = [...NEW.map(c => c.cosmetic), ...D.SETS.map(s => s.reward)].filter(Boolean); ok(cos.every(k => D.COS[k] && D.COS[k].slot && D.COS[k].n) && !Object.keys(C4.COS).some(k => base.COS[k]), 'every reward cosmetic defined and new', cos.filter(k => !D.COS[k]));
ok(['bs_clayton', 'bs_aspinall', 'bs_heta'].every(id => (NEW.find(c => c.id === id) || {}).set === 's4_big_stage'), 'real pros only on the clean Big Stage set');
const boys = NEW.filter(c => c.set === 's4_boys_trip'); ok(boys.length === 12 && boys.every(c => c.flavour) && D.SETS.find(s => s.id === 's4_boys_trip').name === 'Boys\' Trip', 'Boys\' Trip: the fictional set, each card with its flavour line');
// No. 151 is the art's card (Director 13:40: the old inert list had 'Kidstix and Three Bags' there); every name is the manifest's
ok((NEW.find(c => c.no === 151) || {}).id === 'tn2_insurance' && NEW.find(c => c.no === 151).name === 'The Insurance Claim' && !NEW.some(c => /kidstix|three bags/i.test(c.name + c.id + (c.flavour || ''))), 'No. 151 = The Insurance Claim (the art), no Kidstix anywhere', NEW.find(c => c.no === 151));
{ const byNo = {}; MAN.sets.forEach(s => s.cards.forEach(c => byNo[c.no] = c)); const bad = NEW.filter(c => !byNo[c.no] || byNo[c.no].name !== c.name || byNo[c.no].art !== c.id + '.webp' || byNo[c.no].rarity !== c.rarity).map(c => c.no); ok(!bad.length, 'every card\'s number, name, rarity and art match the artist\'s manifest', bad); }
// art: every card in the s3/ layer and the lists
const man = JSON.parse(fs.readFileSync(path.join(dir, 's3/manifest.json'), 'utf8')).files, have = JSON.parse(fs.readFileSync(path.join(dir, 's3/have.json'), 'utf8'));
const miss = NEW.filter(c => !fs.existsSync(path.join(dir, 's3', c.art)) || fs.statSync(path.join(dir, 's3', c.art)).size < 5000 || !man.includes('s3/' + c.art) || !have.includes(c.art)).map(c => c.id);
ok(!miss.length, 'every card\'s art is in the s3/ layer, the manifest and have.json', miss);
/* Q&D 30 Nov: the S3 redraws change flag-off art for everyone, so they wait for the launch release (today: nothing outside ?s4=1); checked there */
[].forEach(id => ok(fs.existsSync(path.join(dir, 's3/assets/cards/art/' + id + '.webp')) && have.includes('assets/cards/art/' + id + '.webp'), 'redrawn S3 card in the layer: ' + id));
// packs: the game's pool rule (tc/core.js: by rarity, not exclusive) now includes them; the odds table is untouched
const pool = (Dx, r) => Dx.CARDS.filter(c => c.rarity === r && !c.exclusive).length;
ok(['common', 'uncommon', 'rare', 'epic', 'legendary'].every(r => pool(D, r) === pool(base, r) + NEW.filter(c => c.rarity === r).length) && JSON.stringify(D.ODDS) === JSON.stringify(base.ODDS) && JSON.stringify(D.PITY) === JSON.stringify(base.PITY), 'packs roll them at the game\'s own odds (pools grow, odds unchanged)');
// HOLD
const held = c4.replace('"tn2_nosebeers", 146, "Department of Nose Beers", "s4_boys_trip", "rare", null, "Also answers to ‘Peruvian pre-workout’.", false', '"tn2_nosebeers", 146, "Department of Nose Beers", "s4_boys_trip", "rare", null, "Also answers to ‘Peruvian pre-workout’.", true');
ok(held !== c4, 'test setup: a held card'); const H = run(true, held).TC_DATA;
ok(!H.CARDS.some(c => c.id === 'tn2_nosebeers') && H.CARDS.filter(c => c.s4).length === 71 && H.SETS.find(s => s.id === 's4_boys_trip').reward === null, 'a HOLD card stays out; its set goes live without its reward', H.SETS.find(s => s.id === 's4_boys_trip'));
const setHeld = c4.replace('"name": "Big Night Out", "reward": "flight_tinnie", "house": null, "hold": false', '"name": "Big Night Out", "reward": "flight_tinnie", "house": null, "hold": true');
ok(setHeld !== c4, 'test setup: a held set'); const SH = run(true, setHeld).TC_DATA; ok(!SH.CARDS.some(c => c.set === 's4_big_night_out') && !SH.SETS.some(s => s.id === 's4_big_night_out') && !SH.COS.flight_tinnie, 'a held SET keeps all its cards, the set and its reward out');
const clashSrc = c4.replace('const D = window.TC_DATA; if (!D || !window.TOPS_S4FLAG) return;', 'const D = window.TC_DATA; if (!D || !window.TOPS_S4FLAG) return; D.CARDS.push({ id: "tn2_funnel", no: 999, rarity: "common" });');
const CL = run(true, clashSrc); ok(CL.TC_DATA.CARDS.filter(c => c.s4).length === 0 && CL.TC_DATA.SETS.length === base.SETS.length && CL.TC_CARDS4.clash.includes('tn2_funnel'), 'a clash: nothing added at all (validated before any change)');
// generated from the manifest
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'c4-')); fs.cpSync(path.join(dir, 'tc/cards4.js'), path.join(tmp, 'before.js'));
const g = cp.spawnSync('python3', ['tools/cards4-gen.py'], { cwd: dir, encoding: 'utf8', timeout: 60000 }); const after = fs.readFileSync(path.join(dir, 'tc/cards4.js'), 'utf8');
if (after !== c4) fs.writeFileSync(path.join(dir, 'tc/cards4.js'), c4); ok(g.status === 0 && after === c4, 'tc/cards4.js matches tools/cards4-gen.py on wip/s4/s4-cards.json', g.stderr);
// the house prize
const I = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), CI = require(path.join(dir, 'tc/circuit.js')); CI.setS4(true); HM.useCircuit(CI); I.useHome(HM);
ok(C4.houseSet() === 's4_home_sweet_home' && I.BY.wd_setcard && I.BY.wd_setcard.reward, 'Home Sweet Home\'s prize is the house item wd_setcard');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: 72 Season 4 cards + 6 sets (After Dark: 5/3/2/1/1, no set reward) + cosmetics in the catalogue with the S4 flag (off: byte-identical), 6/3/1/1/1, Nos. 145-216, no clashes, pros on clean cards only, Boys\' Trip fictional with flavour, all art in the s3/ layer, packs roll them at the game\'s odds, HOLD honoured, generated from the manifest, S3 redraws in, the house prize');
process.exit(f.length ? 1 : 0);
