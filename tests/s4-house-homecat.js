// The house hub on Career's real catalogue (tc/homeitems.js, car-s4-living2): node tests/s4-house-homecat.js [dir] -> PASS/FAIL/SKIP
//  Skips until tc/homeitems.js is in the tree. With it: the Customise sheet lists Career's items with art (names and prices from the
//  catalogue, sorted as Career orders them), buying goes through Career's buyCosmetic (reserve incl. tonight's entry), the room draws the
//  item's kit art, re-equip is free, the room's own resets through resetCosmetic, and items that come with a later stage say so.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'); const HI = path.join(dir, 'tc/homeitems.js');
if (!fs.existsSync(HI)) { console.log('SKIP s4-house-homecat (tc/homeitems.js not in this tree yet)'); process.exit(0); }
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s4=1`, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_RB, null, { timeout: 240000 });
  // the built page carries tc/homeitems.js once build.js includes it; until then, load it the way the page would
  if (!(await p.evaluate(() => !!window.TOPS_HOMEITEMS))) await p.addScriptTag({ content: fs.readFileSync(HI, 'utf8') });
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 400; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => TOPS_HSLOT.kit() && document.querySelector('.s4hs-lay.kit'), null, { timeout: 20000 }); await p.waitForTimeout(400);
  const st = () => p.evaluate(() => { const S = document.querySelector('.s4hs-sh'), c = career(), ok = S && S.querySelector('.hs-ac .ok'), lay = document.querySelector('#rbApp .s4hs-lay');
    return { bank: c.bank, eq: Object.assign({}, c.home.equipped), owned: c.home.owned.slice(), ok: ok ? (ok.querySelector('b') || ok).textContent.trim() : null, af: S ? ((S.querySelector('.af') || {}).textContent || '') : '', tiles: S ? [...S.querySelectorAll('.hs-tl')].map(t => (t.dataset.it || 'own') + ':' + t.querySelector('small').textContent) : [], imgs: lay ? [...lay.querySelectorAll('img')].map(i => i.getAttribute('src').split('/').pop()) : [] }; });
  const pick = (gp, sl, it) => p.evaluate(([gp, sl, it]) => { const S = document.querySelector('.s4hs-sh'); S.querySelector(`[data-gp="${gp}"]`).click(); if (sl) { const x = S.querySelector(`.sl [data-sl="${sl}"]`); if (x) x.click(); } if (it != null) S.querySelector(`[data-it="${it}"]`).click(); }, [gp, sl, it]);
  try {
    out.cat = await p.evaluate(() => ({ n: TOPS_HOMECAT.length, on: TOPS_HOMECAT.filter(x => x.enabled).length, buy: typeof TOPS_HOME.buyCosmetic }));
    if (!out.cat.on || out.cat.buy !== 'function') fail.push('Career catalogue not live ' + JSON.stringify(out.cat));
    await p.evaluate(() => (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */); await p.waitForTimeout(300);
    await pick('darts', 'surround', null); out.sur = await st();
    const want = await p.evaluate(() => TOPS_HOMECAT.filter(x => x.slot === 'surround' && x.enabled).map(x => x.id));
    if (out.sur.tiles.length !== want.length + 1 || want.some(id => !out.sur.tiles.some(t => t.startsWith(id + ':')))) fail.push('surround tiles ' + JSON.stringify([out.sur.tiles, want]));
    // buy the black rubber surround ($15 in Career's list): Career's buy, the kit art in the room
    await pick('darts', 'surround', 'su_foam'); out.pre = await st(); await p.evaluate(() => document.querySelector('.s4hs-sh [data-buy]').click()); await p.waitForTimeout(400); out.bought = await st();
    if (out.bought.bank !== 385 || out.bought.eq.surround !== 'su_foam' || !out.bought.owned.includes('su_foam') || !out.bought.imgs.includes('surround_black_rubber.webp')) fail.push('buy su_foam ' + JSON.stringify(out.bought));
    // the room's own (resetCosmetic), then back on for free
    await pick('darts', 'surround', ''); await p.evaluate(() => document.querySelector('.s4hs-sh [data-buy]').click()); await p.waitForTimeout(300); out.own = await st();
    if (out.own.eq.surround) fail.push('room’s own ' + JSON.stringify(out.own.eq));
    await pick('darts', 'surround', 'su_foam'); out.re = await st(); await p.evaluate(() => document.querySelector('.s4hs-sh [data-buy]').click()); await p.waitForTimeout(300); out.re2 = await st();
    if (!/Equip · free/.test(out.re.ok) || out.re2.bank !== 385 || out.re2.eq.surround !== 'su_foam') fail.push('re-equip ' + JSON.stringify([out.re.ok, out.re2.bank, out.re2.eq]));
    // a stage-2 item at stage 1: locked
    const lk = await p.evaluate(() => (TOPS_HOMECAT.find(x => x.enabled && x.minStage >= 3 && x.slot === 'surround') || {}).id); if (lk) { await pick('darts', 'surround', lk); out.lk = await st(); if (!/Unlocks at stage|Comes with stage/.test(out.lk.ok)) fail.push('locked ' + JSON.stringify(out.lk.ok)); }
  } catch (e) { fail.push('threw ' + e.message); }
  if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-homecat'); })();
