// S4 cast pins (tc/s4cast.js, DEFAULT OFF, ?faces=1 on, ?faces=0 off): every opponent name has a pinned, sex-matched Tripo model, spread across the tiers.
// usage: node tests/s4-faces.js [dir]     FACES_SHOTS=dir  also writes the 256 px contact sheet and the versus screens (browser part, one page, only when load is low)
const path = require('path'), fs = require('fs'), vm = require('vm'); const root = path.resolve(__dirname, '..'); const dir = path.resolve(process.argv[2] || root);
const f = []; const ok = (c, m) => { if (!c) f.push(m); };
const src = fs.readFileSync(path.join(root, 'game4.js'), 'utf8'), circ = fs.readFileSync(path.join(root, 'tc/circuit.js'), 'utf8');
const grab = (s, re) => { const m = s.match(re); if (!m) throw new Error('not found ' + re); return vm.runInNewContext('(' + m[1] + ')'); };
const AINAMES = grab(src, /const AINAMES=(\[\[.*?\]\]);/), EXTRA = grab(src, /const EXTRA_NAMES=(\[\[.*?\]\]);/), DPNZ_FIELD = grab(src, /const DPNZ_FIELD=(\[.*?\]);/), RIVALS = grab(circ, /const DPNZ_RIVALS = (\[\[.*?\]\]);/).map(r => r[0]);
const TRK = Object.keys(grab(src, /const TRK=(\{.*?\}),TRFRIEND/)), FRIEND = ['tdavid', 'tlee', 'tgene'];
const load = qs => { const w = { location: { search: qs }, sessionStorage: { getItem: () => null, setItem() {} } }; vm.runInNewContext(fs.readFileSync(path.join(root, 'tc/s4cast.js'), 'utf8'), { window: w, URLSearchParams, globalThis: w }); return w; };
const onW = load('?faces=1'), on = onW.TOPS_CASTPIN, offW = load('?faces=0'), off = offW.TOPS_CASTPIN, defW = load(''), def = defW.TOPS_CASTPIN;
ok(on.on() && !off.on() && !def.on(), 'flag: ?faces=1 on, ?faces=0 and the plain default off'); ok(defW.TOPS_CASTSTAND('tmatt', () => true, 'hayden') === null, 'default (off): no stand-in'); ok(offW.TOPS_CASTSTAND('tmatt', () => true, 'hayden') === null, '?faces=0: no stand-in');
const sex = id => (on.MODELS.find(m => m.id === id) || {}).sex; const women = new Set(['SHAZZA', 'LISA TANE', 'MERE HOHEPA', 'PANIA WALTERS', 'NGAIRE POU', 'MAIA TUHOE']);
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
const cm = on.MODELS.filter(m => m.sex === 'm').map(m => cAll[m.id] || 0); ok(Math.max(...cm) - Math.min(...cm) <= 2, 'male usage uneven ' + JSON.stringify(cAll));
// the player's own model is never an opponent
for (const me of TRK) for (const n of all) { const k = on.key(n, me); ok(k !== me || on.MODELS.filter(m => m.sex === sex(k)).length < 2, n + ' drew the player model ' + me); ok(sex(k) === sex(on.key(n, 'hayden')), n + ' lost its sex when the player model moved it'); }
ok(on.key('Nobody Known', 'hayden') === null, 'unknown name must fall back to the hash (null)');
// stand-in: Tripo only, sex matched, never the player when another is loaded
ok(on.stand('tshazza', k => k === 'hayden' || k === 'tpriya', 'hayden') === 'tpriya', 'stand-in prefers the same sex'); ok(on.stand('tmatt', k => k === 'hayden', 'hayden') === null, 'stand-in never the player model'); ok(on.stand('tmatt', () => false, 'hayden') === null, 'stand-in none loaded'); ok(offW.TOPS_CASTSTAND('tmatt', k => k === 'hayden', 'hayden') === null && onW.TOPS_CASTSTAND('tmatt', k => k === 'hayden', 'hayden') === 'hayden' && onW.TOPS_CASTSTAND('tmatt', k => k === 'hayden' || k === 'tgaz', 'hayden') === 'tgaz', 'CASTSTAND: non-player first, player last resort, off = null');
const report = { core: use(core), c32, all: cAll, tier3: AINAMES[3].map(n => n + ':' + on.key(n, 'hayden')) };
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
    // plain default (no flag) = the old game: the old hash mapping, TOPS_CASTPIN off, no sweep state touched
    { const pd = await page(''); const dflt = await pd.evaluate(n => ({ on: !!(window.TOPS_CASTPIN && TOPS_CASTPIN.on()), keys: n.map(x => [x, TOPS_DBG.trOppKey({}, x), TOPS_DBG.trOppKey({ sex: 'f' }, x)]), sweep: !!(window.FXP && FXP.n) }), all);
      ok(!dflt.on, 'default: faces is not on'); ok(!dflt.sweep, 'default: no portrait sweep ran');
      dflt.keys.forEach(([n, m, w], i) => { if (!['DAVID', 'LEE', 'GENE'].includes(n.toUpperCase())) { ok(m === old[i][1] && w === old[i][2], 'default ' + n + ' is not the old hash mapping: ' + m + '/' + w + ' vs ' + old[i][1] + '/' + old[i][2]); } }); await pd.close(); }
    const p = await page('?faces=1'); const live = await p.evaluate(n => n.map(x => TOPS_DBG.trOppKey({}, x)), all); all.forEach((n, i) => ok(live[i] === on.key(n, 'hayden'), 'page mapping differs from table for ' + n + ': ' + live[i]));
    // no toy: before a pinned file loads a portrait is withheld, then it lands as that Tripo model
    const first = await p.evaluate(() => { const a = TOPS_DBG.url('p', {}, 'Lisa Tane', 1); return a.slice(0, 5); });
    const ids = on.MODELS.map(m => m.id); await p.evaluate(ids => ids.forEach(i => window.TOPS_LOADCHAR(i)), ids); await p.waitForFunction(ids => ids.every(i => window.TOPS_RIGS().ids.includes(i)), ids, { timeout: 180000 });
    report.firstPortraitBeforeLoad = first; ok(first !== 'data:', 'a portrait was drawn before its Tripo file loaded (toy path)');
    const imgs = await p.evaluate(async core => { const out = []; for (const [n, t] of core) { let u = ''; for (let k = 0; k < 30 && !u.startsWith('data:'); k++) { u = TOPS_DBG.url('p', {}, n, t); if (!u.startsWith('data:')) await new Promise(r => setTimeout(r, 400)); } out.push([n, TOPS_DBG.trOppKey({}, n), u]); } return out; }, AINAMES.flatMap((t, i) => t.map(n => [n, i])).concat([['Gaz Tapsell', 0], ['Mere Hohepa', 0], ['Pania Walters', 1], ['Ngaire Pou', 1]]));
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
