// Charcons (tc/s4charcons.js, backlog 56), DEFAULT ON, kill switch ?charcons=0.  node tests/charcons.js [dir]   (dir = built index.html + assets/; SHOTS=<dir> keeps a contact sheet)
//  A (no browser) the table: every key is one of the 28 Tripo models (never the reference hayden), has a file, hand scale in [0.75, 1], shirt multipliers sane.
//  B (browser, default) all 29 models loaded the way the game builds them: height within 1.5% of the cast height (TRH) and the cast ratio to the reference inside 0.90..1.08 (normalised scale);
//     hand length / height within 1.35x of Hayden's (it was 1.2 to 1.45x; the 0.91 floor from tests/charcons-anchor.js keeps the rest); chest of every shirt no brighter than 0.55 luminance under the venue light
//     (the grey polos measured 0.59..0.86 on the same render before, the reference black polo about 0.1); surface roughness .7 to .9 on every material; Hayden untouched (his hand bones the same on and off, roughness as before); every other model's hand bone scale on/off equals the table.
//  OFF (?charcons=0): TOPS_CC.on false, hand bones back to their own scale, roughness back to .86, chest of the grey polos as before.   no page errors, no request leaves for supabase.co
const {chromium} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.log('FAIL ' + m); } };
// ---------- A
global.window = undefined; delete global.window; require(path.join(dir, 'tc/s4charcons.js'));
const CC = globalThis.TOPS_CC; ck(CC && CC.on === true, 'default on'); ck(CC.cfg('hayden', null) === null && CC.hand('hayden') === 1 && CC.lit('hayden') === 1, 'the reference has no entry');
const files = fs.readdirSync(path.join(dir, 'assets/chars')).filter(f => /^t.*\.glb$/.test(f)).map(f => f.replace('.glb', ''));
ck(files.length >= 28, 'expected 28 Tripo files, found ' + files.length);
for (const k of CC.keys()) { ck(files.includes(k), k + ' has no file'); const e = CC.tbl[k]; ck(e.hand >= 0.91 && e.hand <= 1, k + ' hand ' + e.hand); if (e.shirt) ck(e.shirt.length === 3 && e.shirt.every(v => v >= 0 && v <= 1.5), k + ' shirt'); }
for (const k of files) ck(CC.keys().includes(k), k + ' has no charcons entry');
ck(!CC.keys().includes('hayden'), 'hayden must not be in the table');
// ---------- browser
const types = {'.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml'};
const bad = []; const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/index.html`;
const MEASURE = async (p, only) => p.evaluate(only => {
  const T = THREE, I = window.TOPS_CASTG_INFO, keys = only || ['hayden'].concat(I.trk.filter(k => k !== 'hayden'));
  const TW = 200, TH = 420, rr = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); rr.setSize(TW, TH); rr.setPixelRatio(1); if (T.sRGBEncoding) rr.outputEncoding = T.sRGBEncoding;
  const sc = new T.Scene(); sc.background = new T.Color(0x2a3040); const hemi = new T.HemisphereLight(0xffffff, 0x555566, 1.5); sc.add(hemi); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(1.5, 3, 3); sc.add(dl);
  const cam = new T.OrthographicCamera(-1.05 * TW / TH, 1.05 * TW / TH, 1.05, -1.05, .1, 20); cam.position.set(0, .95, -5); cam.lookAt(0, .95, 0); cam.updateProjectionMatrix();
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const cx = cv.getContext('2d', {willReadFrequently: true});
  const out = {};
  keys.forEach(k => {
    const base = TOPS_DBG.rigOf(k); if (!base) { out[k] = null; return; } base.position.set(0, 0, 0); base.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(base), bn = n => base.getObjectByName(k + '_' + n), wp = n => { const o = bn(n); return o ? o.getWorldPosition(new T.Vector3()) : null; };
    const H = box.max.y - box.min.y, LH = wp('LeftHand'), LM3 = wp('LeftHandMiddle3');
    const rough = [], hs = [];['LeftHand', 'RightHand'].forEach(n => { const b = bn(n); if (b) hs.push(b.scale.x); });
    base.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => rough.push(+m.roughness.toFixed(3))); });
    // chest luminance under the venue light, with the game's emissive lift (0.3 x the per-character multiplier), on temporary clones
    const saved = []; base.traverse(o => { if (o.isMesh && o.material) { saved.push([o, o.material]); const m = o.material.clone(); if (m.map && m.emissive) { m.emissive.setRGB(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = .3 * (window.TOPS_CC ? TOPS_CC.lit(k) : 1); } o.material = m; } });
    sc.add(base); rr.render(sc, cam); cx.drawImage(rr.domElement, 0, 0);
    let lum = 0, n = 0; [-.07, .07].forEach(dx => { const v = new T.Vector3(dx, .5 * H - .03, 0).project(cam), px = Math.round((v.x + 1) / 2 * TW), py = Math.round((1 - v.y) / 2 * TH), d = cx.getImageData(px - 3, py - 3, 6, 6).data; for (let i = 0; i < d.length; i += 4) { lum += (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; n++; } });
    sc.remove(base); saved.forEach(([o, m]) => { o.material = m; });
    out[k] = {H, hand: LH && LM3 ? LH.distanceTo(LM3) : null, rough, hs, chest: +(lum / n).toFixed(3), trh: I.trh[k]};
  });
  return out;
}, only);
(async () => {
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9, MAP cdn.jsdelivr.net 127.0.0.1:9, MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9']});
  const run = async (q) => {
    const p = await b.newPage({viewport: {width: 390, height: 844}}); p.on('pageerror', e => ck(false, 'pageerror ' + e.message)); p.on('request', r => { if (/supabase\.co/.test(r.url())) bad.push(r.url()); });
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_rebrand', '1'); localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    await p.goto(base + q + (q.includes('?') ? '&' : '?') + 'look=0');   /* the chest numbers are measured with the old emissive lift, which only ?look=0 still has */ await p.waitForFunction(() => window.TOPS_CASTG_INFO && window.TOPS_CASTG_INFO.trh && window.TOPS_LOADCHAR && window.TOPS_DBG && TOPS_DBG.rigOf, null, {timeout: 120000});
    const keys = await p.evaluate(() => TOPS_CASTG_INFO.trk);
    // texture isolation: Hayden's texture is hashed the moment he is in, before any other model loads or is recoloured, and again after all of them have
    const HASH = `(() => { const hb = TOPS_DBG.rigOf('hayden'), out = []; hb.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m.map || !m.map.image) return; const im = m.map.image, W = Math.min(512, im.width), c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0, W, W); const d = x.getImageData(0, 0, W, W).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0; out.push([m.uuid, m.map.uuid, h, m.color.getHex(), m.roughness]); }); }); return JSON.stringify(out); })()`;
    await p.evaluate(() => TOPS_LOADCHAR('hayden')); await p.waitForFunction(() => TOPS_DBG.rigOf('hayden'), null, {timeout: 120000}); const hBefore = await p.evaluate(HASH);
    await p.evaluate(ks => ks.forEach(k => TOPS_LOADCHAR(k)), keys);
    await p.waitForFunction(ks => ks.every(k => TOPS_DBG.rigOf(k)), keys, {timeout: 300000});
    // the game frees cast models nobody is using a few seconds after a load (evictChars): take the cheap snapshots first, then measure, and load again any model that was freed meanwhile
    const on = await p.evaluate(() => !!(window.TOPS_CC && TOPS_CC.on)), hAfter = await p.evaluate(HASH);
    const iso = await p.evaluate(() => { const hay = new Set(), seen = new Map(), dup = []; const H = TOPS_DBG.rigOf('hayden'); H.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { hay.add(m.uuid); if (m.map) { hay.add(m.map.uuid); hay.add(m.map.image); } }); });
      const canv = []; TOPS_CASTG_INFO.trk.forEach(k => { const b = TOPS_DBG.rigOf(k); if (!b || k === 'hayden') return; b.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (hay.has(m.uuid) || (m.map && (hay.has(m.map.uuid) || hay.has(m.map.image)))) dup.push(k + ' shares a material, texture or image with hayden'); if (m.map) { if (seen.has(m.map.uuid)) dup.push(k + ' shares a texture with ' + seen.get(m.map.uuid)); seen.set(m.map.uuid, k); if (m.map.isCanvasTexture) canv.push(k); } }); }); });
      return {dup, canv}; });
    let m = await MEASURE(p); for (let t = 0; t < 3; t++) { const miss = keys.filter(k => !m[k]); if (!miss.length) break; await p.evaluate(ks => ks.forEach(k => TOPS_LOADCHAR(k)), miss); await p.waitForFunction(ks => ks.every(k => TOPS_DBG.rigOf(k)), miss, {timeout: 120000}).catch(() => {}); Object.assign(m, await MEASURE(p, miss)); }
    await p.close(); return {on, m, keys, hBefore, hAfter, iso};
  };
  const A = await run('?s3=1&s4=1');
  ck(A.on, 'charcons on by default'); ck(A.keys.length === 29, 'expected 29 Tripo ids, got ' + A.keys.length);
  const ref = A.m.hayden, rr0 = ref.hand / ref.H;
  console.log('key        H/TRH   ratio  hand/Hay  chest   rough');
  for (const k of A.keys) {
    const r = A.m[k]; if (!r) { ck(false, k + ' did not load'); continue; }
    const ratio = r.trh / 1.78, hr = (r.hand / r.H) / rr0;
    console.log(k.padEnd(10), (r.H / r.trh).toFixed(3).padStart(7), ratio.toFixed(3).padStart(7), hr.toFixed(2).padStart(8), r.chest.toFixed(3).padStart(7), [...new Set(r.rough)].join('/'));
    ck(Math.abs(r.H / r.trh - 1) <= 0.015, `${k}: model height ${r.H.toFixed(3)} is not the cast height ${r.trh}`);
    ck(ratio >= 0.90 && ratio <= 1.08, `${k}: cast height ratio ${ratio.toFixed(3)} outside 0.90..1.08 of the reference`);
    ck(hr <= 1.35, `${k}: hand is ${hr.toFixed(2)}x the reference against height (limit 1.35)`);
    ck(r.chest <= 0.55, `${k}: chest luminance ${r.chest} (washed-out polo)`);
    r.rough.forEach(v => ck(v >= 0.7 && v <= 0.9, `${k}: roughness ${v}`));
    if (k === 'hayden') { ck(JSON.stringify([...new Set(r.rough)].sort()) === JSON.stringify([0.72, 0.75, 0.9]), 'hayden roughness changed: ' + r.rough); }
  }
  // texture isolation: nothing about Hayden's material or texture changed while 28 models loaded and recoloured, and no other model shares an object with him
  ck(A.hBefore === A.hAfter, "Hayden's texture or material changed while the other models loaded: " + A.hBefore + ' -> ' + A.hAfter); ck(A.hBefore.length > 5, "Hayden's texture was not hashed");
  ck(!A.iso.dup.length, 'shared objects: ' + A.iso.dup.slice(0, 3).join('; ')); ['tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya', 'tscott', 'tkane'].forEach(k => ck(A.iso.canv.includes(k), k + ' recolour is not its own canvas texture'));
  console.log('texture isolation: hayden hash unchanged', A.hBefore === A.hAfter, '; recoloured canvas textures', A.iso.canv.length);
  // OFF
  const O = await run('?s3=1&s4=1&charcons=0');
  ck(!O.on, 'charcons=0 did not turn it off');
  for (const k of O.keys) { const r = O.m[k], a = A.m[k]; if (!r || !a) continue; r.hs.forEach((v, i) => ck(Math.abs(a.hs[i] / v - CC.hand(k)) < 1e-6, `${k}: hand bone scale on/off ratio ${(a.hs[i] / v).toFixed(3)} is not the table's ${CC.hand(k)}`)); if (k !== 'hayden' && !/^t(shazza|dave|gaz|tama|bigmal|pete|benrobb|haupai|kayden|jonny|hone|pita|scott|josh|cody|kane|blair|rangi|fallon|maree)$/.test(k)) ck(r.rough.every(v => v === 0.86), k + ': roughness changed with charcons off ' + r.rough); }
  const greyOn = ['tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'].map(k => A.m[k].chest), greyOff = ['tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'].map(k => O.m[k].chest);
  console.log('grey polos chest on', greyOn.join(' '), 'off', greyOff.join(' '));
  ck(Math.min(...greyOff) > Math.max(...greyOn), 'the five grey polos are not darker with charcons on than off');
  { const b2 = bad.filter(u => !/\/rpc\/tops_season_now(\?|$)/.test(String(u))); ck(!b2.length, 'request to supabase.co: ' + b2[0]); }   // the page asks one word, which season is open (tc/s5/pick.js); blocked here like the rest
  await b.close(); srv.close();
  console.log(fail.length ? 'FAIL: ' + fail.length + ' problem(s)' : 'PASS charcons: 29 models normalised, kill switch works');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
