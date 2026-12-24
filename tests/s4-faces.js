// S4 cast pins (tc/s4cast.js, DEFAULT ON, ?faces=0 off): every opponent name has a pinned, sex-matched Tripo model, spread across the tiers.
// usage: node tests/s4-faces.js [dir]     FACES_SHOTS=dir  also writes the 256 px contact sheet and the versus screens (browser part, one page, only when load is low)
const path = require('path'), fs = require('fs'), vm = require('vm'); const root = path.resolve(__dirname, '..'); const dir = path.resolve(process.argv[2] || root);
const report0 = {}; const f = []; const ok = (c, m) => { if (!c) f.push(m); };
const src = fs.readFileSync(path.join(root, 'game4.js'), 'utf8'), circ = fs.readFileSync(path.join(root, 'tc/circuit.js'), 'utf8');
const grab = (s, re) => { const m = s.match(re); if (!m) throw new Error('not found ' + re); return vm.runInNewContext('(' + m[1] + ')'); };
const AINAMES = grab(src, /const AINAMES=(\[\[.*?\]\]);/), EXTRA = grab(src, /const EXTRA_NAMES=(\[\[.*?\]\]);/), DPNZ_FIELD = grab(src, /const DPNZ_FIELD=(\[.*?\]);/), RIVALS = grab(circ, /const DPNZ_RIVALS = (\[\[.*?\]\]);/).map(r => r[0]);
const TRK = Object.keys(grab(src, /const TRK=(\{.*?\}),TRFRIEND/)), FRIEND = ['tdavid', 'tlee', 'tgene'];
const load = qs => { const w = { location: { search: qs }, sessionStorage: { getItem: () => null, setItem() {} } }; vm.runInNewContext(fs.readFileSync(path.join(root, 'tc/s4cast.js'), 'utf8'), { window: w, URLSearchParams, globalThis: w }); return w; };
const onW = load('?faces=1'), on = onW.TOPS_CASTPIN, offW = load('?faces=0'), off = offW.TOPS_CASTPIN, defW = load(''), def = defW.TOPS_CASTPIN;
ok(on.on() && def.on() && !off.on(), 'flag: default ON (rel9), ?faces=1 on, ?faces=0 off'); ok(offW.TOPS_CASTSTAND('tmatt', () => true, 'hayden') === null, '?faces=0: no stand-in'); ok(defW.TOPS_CASTSTAND('tmatt', k => k === 'tgraham', 'hayden') === 'tgraham', 'default (on): the same-sex stand-in works'); ok(offW.TOPS_CASTSTAND('tmatt', () => true, 'hayden') === null, '?faces=0: no stand-in');
const sex = id => (on.MODELS.find(m => m.id === id) || {}).sex; const women = new Set(['SHAZZA', 'LISA TANE', 'MERE HOHEPA', 'PANIA WALTERS', 'NGAIRE POU', 'MAIA TUHOE', 'BLAIR SIMMONS', 'RANGI MEIHANA']);   // wave 2 (Director doc 35) adds Blair and Rangi; Fallon Sherrock and Maree Cooper are pin-only slots
const core = AINAMES.flat(), all = [...new Set([...core, ...EXTRA.flat(), ...DPNZ_FIELD, ...RIVALS])];
ok(core.length === 28, 'AINAMES has 28 names, got ' + core.length);
for (const n of all) { const k = on.key(n, 'hayden'); ok(k, 'no pin: ' + n); if (!k) continue; ok(TRK.includes(k), n + ' -> ' + k + ' not in TRK'); ok(!FRIEND.includes(k) && k !== 'hayden', n + ' uses a friend/player model ' + k); ok((sex(k) === 'f') === women.has(n.toUpperCase()), n + ' sex mismatch (' + k + ')'); }
ok(on.MODELS.every(m => TRK.includes(m.id)), 'MODELS has a key missing from TRK');
// tiers: the four named core opponents of a tier never share a model; tier 3 (ProTour) shows four different faces
['hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'].forEach(me => AINAMES.forEach((t, i) => { const ks = t.map(n => on.key(n, me)); ok(new Set(ks).size === ks.length, 'me=' + me + ' tier ' + i + ' core shares a model: ' + ks); ok(!ks.includes(me), 'me=' + me + ' tier ' + i + ' drew the player model'); }));
// usage caps: the 28 core and the 32 (core + Gaz Tapsell, Mere Hohepa, Pania Walters, Ngaire Pou) at most 4 per model; the whole pool is spread evenly (max - min <= 2 within a sex)
const use = (names) => names.reduce((a, n) => { const k = on.key(n, 'hayden'); a[k] = (a[k] || 0) + 1; return a; }, {});
const c32 = use([...core, 'Gaz Tapsell', 'Mere Hohepa', 'Pania Walters', 'Ngaire Pou']), cAll = use(all);
ok(Math.max(...Object.values(c32)) <= 4, 'a model has more than 4 of the 32: ' + JSON.stringify(c32)); ok(Object.keys(use(core)).length >= 10, 'core uses fewer than 10 models');
const cm = on.MODELS.filter(m => m.sex === 'm').map(m => cAll[m.id] || 0); ok(Math.max(...cm) - Math.min(...cm) <= 3, 'male usage uneven ' + JSON.stringify(cAll));
// the player's own model is never an opponent
for (const me of TRK) for (const n of all) { const k = on.key(n, me); ok(k !== me || on.MODELS.filter(m => m.sex === sex(k)).length < 2, n + ' drew the player model ' + me); ok(sex(k) === sex(on.key(n, 'hayden')), n + ' lost its sex when the player model moved it'); }
ok(on.key('Nobody Known', 'hayden') === null, 'unknown name must fall back to the hash (null)');
// stand-in: same sex only, never the player's, null when none loaded (the figure is then held undrawn)
ok(on.stand('tshazza', k => k === 'hayden' || k === 'tpriya', 'hayden') === 'tpriya', 'stand-in prefers the same sex'); ok(on.stand('tshazza', k => k === 'hayden' || k === 'tmatt', 'hayden') === null, 'a male model never stands in for a woman'); ok(on.stand('tmatt', k => k === 'taroha', 'hayden') === null, 'a female model never stands in for a man');
ok(on.stand('tmatt', k => k === 'hayden', 'hayden') === null && on.stand('tmatt', k => k === 'tgraham', 'tgraham') === null, 'stand-in never the player model'); ok(on.stand('tmatt', () => false, 'hayden') === null, 'stand-in none loaded');
ok(onW.TOPS_CASTSTAND('tmatt', k => k === 'hayden', 'hayden') === null && offW.TOPS_CASTSTAND('tmatt', k => k === 'tgaz', 'hayden') === null && onW.TOPS_CASTSTAND('tmatt', k => k === 'hayden' || k === 'tgaz', 'hayden') === 'tgaz', 'CASTSTAND: same-sex non-player only, off = null');
// failed pin: the next same-sex model, not the player's, not itself failed, for every pin and every player model
for (const me of ['hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya']) for (const k of on.MODELS.map(m => m.id)) { const failed = new Set([k]), a = on.alt(k, me, c => failed.has(c)); ok(a !== k && a !== me && sex(a) === sex(k), 'alt(' + k + ',me=' + me + ')=' + a); }
ok(on.alt('tshazza', 'hayden', c => c !== 'tshazza') === 'tshazza', 'alt: everything failed returns the pin');
// WAVE 2 (Director doc 35, 11 Dec): 14 new Tripo models; every DPNZ ProTour rival has its own face, women are pinned to women, nobody is over-used
const W2 = ['tbenrobb', 'thaupai', 'tkayden', 'tjonny', 'thone', 'tblair', 'tpita', 'tscott', 'trangi', 'tjosh', 'tcody', 'tkane', 'tfallon', 'tmaree'];
const trh = grab(src, /TRH=(\{.*?\});const TRCAST/);
ok(W2.every(k => TRK.includes(k) && on.MODELS.some(m => m.id === k) && trh[k] > 1.5 && trh[k] < 1.95), 'wave 2: every new key is in TRK, MODELS and TRH (1.5 to 1.95 m)');
ok(TRK.every(k => trh[k] > 1.5 && trh[k] < 1.95), 'TRH has a plausible height for every TRK key');
const RIVAL_PIN = { 'Ben Robb': 'tbenrobb', 'Haupai Puha': 'thaupai', 'Kayden Milne': 'tkayden', 'Jonny Tata': 'tjonny', 'Hone Rata': 'thone', 'Blair Simmons': 'tblair', 'Pita Lelei': 'tpita', 'Scott Mabey': 'tscott', 'Rangi Meihana': 'trangi', 'Josh Teddy': 'tjosh', 'Cody Harwood': 'tcody', 'Kane Lister': 'tkane', 'Fallon Sherrock': 'tfallon', 'Maree Cooper': 'tmaree' };
for (const [n, k] of Object.entries(RIVAL_PIN)) ok(on.key(n, 'hayden') === k, n + ' should have its own model ' + k + ', got ' + on.key(n, 'hayden'));
ok(RIVALS.length === 12 && RIVALS.every(n => RIVAL_PIN[n]), 'every DPNZ rival is in the wave 2 table');
ok(on.key('Lisa Tane', 'hayden') === 'taroha' && on.key('Mere Hohepa', 'hayden') === 'tpriya' && on.key('Shazza', 'hayden') === 'tshazza', 'wave 1 women keep their models');
const OPPC = { 'Big Mal': 'tbigmal', 'Shazza': 'tshazza', 'Pete the Plumber': 'tpete', 'Dave Hurring': 'tdave', 'Gaz Tapsell': 'tgaz', 'Tama Rewiri': 'ttama' }; for (const [n, k] of Object.entries(OPPC)) ok(on.key(n, 'hayden') === k, n + ' keeps its designed model ' + k);
ok(!all.some(n => FRIEND.includes(on.key(n, 'hayden'))) && !on.MODELS.some(m => FRIEND.includes(m.id) || m.id === 'hayden'), 'tdavid, tlee, tgene and hayden are friends/player only: never in MODELS or a pin');
const useAll = use(all), mm = Object.entries(useAll); ok(Math.max(...mm.map(x => x[1])) <= 6, 'a model is used by more than 6 names: ' + JSON.stringify(useAll)); ok(on.MODELS.every(m => useAll[m.id] >= 1), 'a model has no pin');
// per tier: the names a player meets in one tier (AINAMES + EXTRA_NAMES; tier 3 is the DPNZ field plus its named rivals) never share a face (men and women), tier 3 field at most 2 per model
const tierNames = AINAMES.map((t, i) => i === 3 ? [...new Set([...t, ...EXTRA[3], ...DPNZ_FIELD, ...RIVALS])] : [...new Set([...t, ...(EXTRA[i] || [])])]);
const dupIn = (names, me, lim) => { const c = {}; names.forEach(n => { const k = on.key(n, me); c[k] = (c[k] || 0) + 1; }); return Object.entries(c).filter(x => x[1] > lim); };
['hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'].forEach(me => tierNames.forEach((t, i) => { const d = dupIn(t, me, i === 3 ? 2 : 1); ok(!d.length || (me !== 'hayden' && d.every(x => x[1] <= (i === 3 ? 3 : 2)) && d.length <= (i === 3 ? 2 : 1)), 'me=' + me + ' tier ' + i + ' repeats a face: ' + JSON.stringify(d)); }));
tierNames.forEach((t, i) => ok(!dupIn(t, 'hayden', i === 3 ? 2 : 1).length, 'tier ' + i + ' repeats a face (player hayden)'));
{ const pros = [...tierNames[4], ...tierNames[5], ...tierNames[6], 'Phil Taylor', 'Raymond van Barneveld']; for (const me of ['hayden', 'tmatt', 'tgraham', 'ttane']) for (const n of pros) ok(on.key(n, me) !== 'tbigmal', n + ' wears Big Mal\'s face (player ' + me + ')');
  for (const set of ['TOPS_FIELD_AUS', 'TOPS_FIELD_CHAMPS']) { const F = grab(src, new RegExp(set + '=(\\[.*?\\]);')); ok(!dupIn(F, 'hayden', 1).length, set + ' repeats a face'); }
  ok(on.own('Big Mal') && on.own('Ben Robb') && on.own('Gene') && !on.own('Dave Chisnall') && !on.own('Paul Lim') && !on.own('Nobody'), 'own(): only the person a model was made for'); }
ok(!dupIn([...AINAMES[3], ...EXTRA[3]], 'hayden', 1).length, 'tier 3: the 12 named ProTour names have 12 different faces (women need 2 of their own)');
ok(['Fallon Sherrock', 'Maree Cooper'].every(n => sex(on.key(n, 'hayden')) === 'f'), 'Fallon and Maree are women models');
// files, when present on disk (assets live on main, tests/setup.sh pulls them; FACES_NEED_FILES=1 makes a missing wave 2 file fatal, run it after the assets landed on main)
for (const k of W2) for (const d of ['assets/chars', 'assets/m/chars']) { const fp = path.join(dir, d, k + '.glb'); if (!fs.existsSync(fp)) { if (process.env.FACES_NEED_FILES) ok(false, 'missing file ' + d + '/' + k + '.glb'); else (report0.noFile = report0.noFile || []).push(d + '/' + k); continue; }
  const bf = fs.readFileSync(fp), jl = bf.readUInt32LE(12), j = JSON.parse(bf.slice(20, 20 + jl).toString()); ok(!(j.extensionsRequired || []).length && !(j.extensionsUsed || []).length, k + ' has glTF extensions'); ok((j.skins && j.skins[0].joints.length) >= 53, k + ' joints'); ok(bf.length < 1.5e6, k + ' is over 1.5 MB: ' + bf.length); ok((j.images || []).length === 2, k + ' should have 2 textures (colour, normal)');
  if (d === 'assets/chars') { const mp = path.join(dir, 'assets/m/chars', k + '.glb'); ok(fs.existsSync(mp) && Buffer.compare(bf, fs.readFileSync(mp)) === 0, k + ': the mobile copy (assets/m/chars) must be the same file'); } }
const report = { noFile: report0.noFile && report0.noFile.length, core: use(core), c32, all: cAll, tier3: AINAMES[3].map(n => n + ':' + on.key(n, 'hayden')) };
(async () => {
  if (process.env.FACES_SHOTS || process.env.FACES_BROWSER) {
    const { chromium } = require('playwright'), http = require('http'); const shots = process.env.FACES_SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
    const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(dir, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0); await new Promise(r => srv.on('listening', r));
    const base = 'http://127.0.0.1:' + srv.address().port + '/index.html'; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
    const page = async qs => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.pe = []; p.on('pageerror', e => p.pe.push(e.message)); await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase/, r => r.abort());
      await p.goto(base + qs); await p.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3 && window.TOPS_DBG, null, { timeout: 240000 }); await p.waitForTimeout(2500);
      await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.totThrows = 400; $('login').hidden = true; newCareer(); persist(); }); return p; };
    // ?faces=0 gives the old hash mapping (matt/tane/graham for men, aroha/priya for women)
    const p0 = await page('?faces=0'); const old = await p0.evaluate(n => n.map(x => [x, TOPS_DBG.trOppKey({}, x), TOPS_DBG.trOppKey({ sex: 'f' }, x)]), all);
    const OLD = { m: ['tmatt', 'ttane', 'tgraham'], f: ['taroha', 'tpriya'] }; const hashOld = (n, f) => { const u = n.toUpperCase(); let h = 0; for (let i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0; const pool = f ? OLD.f : OLD.m; let i0 = h % pool.length; if (pool[i0] === 'hayden' && pool.length > 1) i0 = (i0 + 1) % pool.length; return pool[i0]; };
    old.forEach(([n, m, w]) => { if (!['DAVID', 'LEE', 'GENE'].includes(n.toUpperCase())) { ok(m === hashOld(n, false), '?faces=0 ' + n + ' got ' + m + ' not the old ' + hashOld(n, false)); ok(w === hashOld(n, true), '?faces=0 (f) ' + n); } }); ok(!p0.pe.length, 'faces=0 page errors ' + p0.pe); await p0.close();
    const p = await page(''); const live = await p.evaluate(n => n.map(x => TOPS_DBG.trOppKey({}, x)), all); all.forEach((n, i) => ok(live[i] === on.key(n, 'hayden'), 'page mapping differs from table for ' + n + ': ' + live[i]));
    // cold start and a failed download (browser): opponent Haupai Puha is pinned to thaupai
    const pc = async (mode) => { const q = await b.newPage({ viewport: { width: 390, height: 844 } }); q.pe = []; q.on('pageerror', e => q.pe.push(e.message)); await q.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
      await q.route(/jsdelivr|googleapis|gstatic|supabase/, r => r.abort()); await q.route(/chars\/thaupai\.glb/, r => mode === 'fail' ? r.fulfill({ status: 404, body: '' }) : setTimeout(() => r.continue(), 5000));
      await q.goto(base); await q.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3 && window.TOPS_DBG, null, { timeout: 240000 }); await q.waitForTimeout(2500);
      await q.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.totThrows = 400; $('login').hidden = true; newCareer(); persist(); });
      await q.evaluate(() => beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppName: 'Haupai Puha', oppAvg: 60, legs: 3, purse: 50, local: true }));
      const snap = () => q.evaluate(() => { const o = TOPS_DBG.opp(); return { ck: o && o.userData.ck, hold: !!(o && o.userData.fxHold), vis: !!(o && o.visible), tier: o && o.userData.ck, key: TOPS_DBG.trOppKey({}, 'Haupai Puha'), rigs: TOPS_RIGS().ids.join(), stand: !!(o && o.userData.stand), s3: !!(o && o.userData.s3fig) }; });
      return { q, snap }; };
    { const { q, snap } = await pc('slow'); const seq = []; for (const ms of [200, 1000, 1500, 1500]) { await q.waitForTimeout(ms); seq.push(await snap()); } report.coldStart = seq; ok(seq.every(x => x.hold || x.ck === 'thaupai' || (x.ck && x.ck !== 'hayden' && x.ck !== 'tmatt' && /^t/.test(x.ck))), 'cold start drew a non-Tripo or wrong-sex or player model: ' + JSON.stringify(seq.map(x => x.ck)));
      ok(seq.every(x => !x.hold || !x.vis), 'a held figure was visible'); ok(seq.every(x => x.ck !== 'hayden'), 'the opponent used the player model'); ok(!seq.some(x => x.stand), 'the toy stand-in was used'); await q.close(); }
    { const { q, snap } = await pc('fail'); let s = null; for (let i = 0; i < 60; i++) { await q.waitForTimeout(500); s = await snap(); if (s.ck && s.ck !== 'hayden' && !s.hold && s.rigs.includes(s.ck)) break; } report.failed = s;
      ok(s && s.ck && s.ck !== 'thaupai' && s.ck !== 'hayden' && /^t/.test(s.ck) && sex(s.ck) === 'm' && !s.hold, 'failed thaupai: opponent should end on a loaded male Tripo that is not the player: ' + JSON.stringify(s)); await q.close(); }
    // P2-1: a friend (LEE) on a file that stalls past the 15 s rule stays held (never the toy, never alt), then lands as tlee
    { const q = await b.newPage({ viewport: { width: 390, height: 844 } }); q.pe = []; q.on('pageerror', e => q.pe.push(e.message)); await q.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
      await q.route(/jsdelivr|googleapis|gstatic|supabase/, r => r.abort()); await q.route(/chars\/tlee\.glb/, r => setTimeout(() => r.continue(), 19000));
      await q.goto(base); await q.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3 && window.TOPS_DBG, null, { timeout: 240000 }); await q.waitForTimeout(2500);
      await q.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.totThrows = 400; $('login').hidden = true; newCareer(); persist(); });
      await q.evaluate(() => beginMatch({ mode: 'career', tier: 0, p0: 'Hayden', oppName: 'Lee', oppAvg: 60, legs: 3, purse: 50, local: true }));
      const sn = () => q.evaluate(() => { const o = TOPS_DBG.opp(); return { ck: o && o.userData.ck, hold: !!(o && o.userData.fxHold), key: TOPS_DBG.trOppKey({}, 'Lee') }; });
      await q.waitForTimeout(17000); const mid = await sn(); await q.waitForFunction(() => TOPS_RIGS().ids.includes('tlee'), null, { timeout: 60000 }); let end = null; for (let i = 0; i < 40; i++) { await q.waitForTimeout(500); end = await sn(); if (end.ck === 'tlee') break; }
      report.friendSlow = { mid, end }; ok(mid.key === 'tlee' && mid.hold && mid.ck !== 'remy', 'friend on a slow file: expected held tlee, got ' + JSON.stringify(mid)); ok(end.ck === 'tlee' && !end.hold, 'friend did not land as tlee: ' + JSON.stringify(end)); await q.close(); }
    // P2-2: with the whole cast loaded (past the 7-model evict threshold) the file of the current opponent is not freed
    { const q = await page(''); await q.evaluate(() => beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppName: 'Kayden Milne', oppAvg: 60, legs: 3, purse: 50, local: true }));
      await q.evaluate(ids => ids.forEach(i => window.TOPS_LOADCHAR(i)), on.MODELS.map(m => m.id)); await q.waitForTimeout(20000);
      const ids2 = await q.evaluate(() => TOPS_RIGS().ids); report.evict = ids2.join(); ok(ids2.length >= 1 && ids2.includes('tkayden'), 'the current opponent model (tkayden) was evicted'); await q.close(); }
    // no toy: before a pinned file loads a portrait is withheld, then it lands as that Tripo model
    const first = await p.evaluate(() => { const a = TOPS_DBG.url('p', {}, 'Lisa Tane', 1); return a.slice(0, 5); });
    const ids = on.MODELS.map(m => m.id); await p.evaluate(ids => ids.forEach(i => window.TOPS_LOADCHAR(i)), ids); await p.waitForFunction(ids => ids.every(i => window.TOPS_RIGS().ids.includes(i)), ids, { timeout: 180000 });
    report.firstPortraitBeforeLoad = first; ok(first !== 'data:', 'a portrait was drawn before its Tripo file loaded (toy path)');
    const imgs = await p.evaluate(async core => { const out = []; for (const [n, t] of core) { let u = ''; for (let k = 0; k < 30 && !u.startsWith('data:'); k++) { u = TOPS_DBG.url('p', {}, n, t); if (!u.startsWith('data:')) await new Promise(r => setTimeout(r, 400)); } out.push([n, TOPS_DBG.trOppKey({}, n), u]); } return out; }, tierNames.flatMap((t, i) => t.map(n => [n, i])).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i));
    ok(imgs.every(x => x[2].startsWith('data:')), 'a portrait did not render'); report.distinct = new Set(imgs.map(x => x[1])).size; report.distinctTier3 = new Set(imgs.filter(x => AINAMES[3].includes(x[0])).map(x => x[1])).size;
    if (shots) {
      const sheet = await p.evaluate(async imgs => { const C = document.createElement('canvas'), cols = 8, rows = Math.ceil(imgs.length / cols); C.width = cols * 256; C.height = rows * 280; const x = C.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, C.width, C.height); x.fillStyle = '#fff'; x.font = '15px sans-serif';
        for (let i = 0; i < imgs.length; i++) { const im = new Image(); im.src = imgs[i][2]; await im.decode(); const cx = (i % cols) * 256, cy = Math.floor(i / cols) * 280; x.drawImage(im, cx, cy, 256, 256); x.fillText(imgs[i][0] + ' (' + imgs[i][1].slice(1) + ')', cx + 6, cy + 274); } return C.toDataURL('image/png'); }, imgs);
      fs.writeFileSync(path.join(shots, 'contact-sheet-256.png'), Buffer.from(sheet.split(',')[1], 'base64'));
      for (const n of ['Kayden Milne', 'Haupai Puha', 'Lisa Tane']) {
        await p.evaluate(n => { const t = AINAMES.findIndex(a => a.includes(n)); beginMatch({ mode: 'career', tier: t, p0: save.name || 'You', oppName: n, oppAvg: 60, legs: 3, purse: 50, local: true }); }, n);
        await p.waitForFunction(() => document.getElementById('intro').classList.contains('show'), null, { timeout: 60000 }).catch(() => {}); const filled = await p.waitForFunction(() => !!document.querySelector('#introPt1 img'), null, { timeout: 25000 }).then(() => true, () => false); report['intro_' + n] = filled; await p.waitForTimeout(800);
        await p.screenshot({ path: path.join(shots, 'versus-' + n.replace(/ /g, '-') + '.png') });
        await p.evaluate(() => { const it = document.getElementById('intro'); if (it) it.click(); try { S.done = true; } catch (e) {} try { show('home'); } catch (e) {} }); await p.waitForTimeout(800); }
    }
    ok(!p.pe.length, 'page errors ' + p.pe); await b.close(); srv.close();
  }
  console.log(JSON.stringify(report)); if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('s4-faces: ok');
})();
