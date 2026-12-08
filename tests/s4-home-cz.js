// Customise sheet for the new rooms (Experience, behind ?homenew=1). usage: node tests/s4-home-cz.js [dir]
//  390x844, a career at house stage 4 in the Penthouse with $60,000. Flag on: the sheet is Customise + Move (no Repairs / Renovate), groups Room, Trophies and Sets, only tint and glow
//  items are offered, a tap tries one on in the room without saving it, Buy & equip charges the catalogue price once and saves it, Reset takes it off. Flag off: the legacy groups.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const boot = async url => { await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500); };
  const home = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-pl'), null, { timeout: 30000 }); await p.waitForTimeout(1800); };
  try {
  const open = async () => { await home(); await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw', { timeout: 10000 }); await p.waitForTimeout(900); };
  const seed = alt => p.evaluate(a => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; if (a) TOPS_HOME.setAlt(c, a); persist(); $('login').hidden = true; showHub(); }, alt);
    await boot(base + '?s4=1&homenew=1'); await seed('penthouse'); await open();
    out.tabs = await p.evaluate(() => { const v = e => !!e && getComputedStyle(e).display !== 'none'; const q = s => document.querySelector('.s4hs-sh ' + s); return { rp: v(q('[data-tb="rp"]')), rv: v(q('[data-tb="rv"]')), cz: (q('[data-tb="cz"]') || {}).textContent, mv: v(q('[data-tb="rn"]')), ph: v(q('.hs-phs')), gp: [...document.querySelectorAll('.s4hs-sh [data-gp]')].map(e => e.textContent), sl: [...document.querySelectorAll('.s4hs-sh [data-sl]')].map(e => e.textContent) }; });
    if (out.tabs.rp || out.tabs.rv || out.tabs.ph || out.tabs.cz !== 'Customise' || !out.tabs.mv) fail.push('new home tabs: Customise + Move only ' + JSON.stringify(out.tabs));
    if (out.tabs.gp.join() !== 'Room,Trophies,Room Packs' || out.tabs.sl.join() !== 'Walls,Floor,Rug,Oche,Ceiling light') fail.push('groups ' + JSON.stringify(out.tabs));
    // no repair banner inside Customise, and a locked item names a tour level (no house stages)
    out.nb = await p.evaluate(() => ({ bee: !!document.querySelector('.s4hs-sh [data-bee], .s4hs-sh .hs-bee0'), txt: document.querySelector('.s4hs-sh').innerText }));
    if (out.nb.bee) fail.push('no cleanup banner in new homes');
    if (/stage \d/i.test(out.nb.txt)) fail.push('no stage wording in new homes: ' + out.nb.txt.match(/.{0,20}stage \d.{0,20}/i));
    // every offered tile is a tint or a glow of this home, never a sprite or a unit
    out.kinds = await p.evaluate(() => { const bad = []; const slots = ['wall', 'floor', 'rug', 'oche', 'ceil', 'tro_back', 'tro_plate', 'tro_light', 'tro_major']; slots.forEach(s => TOPS_NHCZ.itemsOf('penthouse', s).forEach(x => { if (x.render !== 't' && x.render !== 'g' && !(window.TOPS_CZ2 && TOPS_CZ2.has('penthouse', x))) bad.push(x.id); if (!x.homes.includes('penthouse')) bad.push(x.id + ' home'); })); return { bad, n: slots.map(s => TOPS_NHCZ.itemsOf('penthouse', s).length) }; });
    if (out.kinds.bad.length) fail.push('only tints and glows: ' + out.kinds.bad.join());
    // try one on: the room changes, nothing is saved or charged
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(700);
    out.try = await p.evaluate(() => ({ l: document.querySelectorAll('#rbApp .s4fx-l').length, all: document.querySelectorAll('#rbApp .s4fx').length, pick: document.querySelector('.s4hs-sh .hs-tl.sel') && document.querySelector('.s4hs-sh .hs-tl.sel').dataset.it, fx: document.querySelectorAll('#rbApp .s4fx-t').length, eq: JSON.stringify(career().home.equipped), bank: career().bank, act: document.querySelector('.s4hs-sh .hs-ac .ok b').textContent }));
    if (out.try.fx < 1 || out.try.eq !== '{}' || out.try.bank !== 60000 || !/Buy/i.test(out.try.act)) fail.push('try-on draws, saves nothing ' + JSON.stringify(out.try));
    // buy and equip the cheapest light: charged once, saved, drawn
    await p.click('.s4hs-sh [data-gp="display"]'); await p.waitForTimeout(300); await p.click('.s4hs-sh [data-sl="tro_light"]'); await p.waitForTimeout(500); await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(500);
    await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(900);
    out.buy = await p.evaluate(() => ({ eq: career().home.equipped.tro_light, own: career().home.owned.slice(), bank: career().bank, glow: document.querySelectorAll('#rbApp .s4fx-g').length }));
    if (out.buy.eq !== 'tl_clip' || out.buy.own.join() !== 'tl_clip' || out.buy.bank !== 59990 || out.buy.glow < 1) fail.push('buy and equip once ' + JSON.stringify(out.buy));
    // Reset takes it off, keeps ownership
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(1)'); await p.waitForTimeout(400); await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(700);
    out.reset = await p.evaluate(() => ({ eq: JSON.stringify(career().home.equipped), own: career().home.owned.length, glow: document.querySelectorAll('#rbApp .s4fx-g').length, bank: career().bank }));
    if (out.reset.eq !== '{}' || out.reset.own !== 1 || out.reset.glow || out.reset.bank !== 59990) fail.push('reset keeps ownership ' + JSON.stringify(out.reset));
    // the shelf upgrade adds slots (doc 121/123): a Shelf slot under Trophies, the bar says what the wall holds, one buy adds a step (3 -> 4)
    await p.evaluate(() => { const a = document.querySelector('.s4hs-sh [data-gp="display"]'); a && a.click(); }); await p.waitForTimeout(300);
    await p.evaluate(() => { const b = document.querySelector('.s4hs-sh [data-sl="tro_style"]'); b && b.click(); }); await p.waitForTimeout(500);
    out.shelf0 = await p.evaluate(() => ({ bar: (document.querySelector('.nh-shelf .hd b') || {}).textContent, tiles: document.querySelectorAll('.s4hs-sh .rw .hs-tl').length, ups: TOPS_HOMEITEMS.shelfUps(career()) }));
    if (!/3 to 5/.test(out.shelf0.bar || '') || out.shelf0.tiles < 2 || out.shelf0.ups) fail.push('shelf bar before ' + JSON.stringify(out.shelf0));
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(400); await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(800);
    out.shelf1 = await p.evaluate(() => ({ bar: (document.querySelector('.nh-shelf .hd b') || {}).textContent, ups: TOPS_HOMEITEMS.shelfUps(career()), cap: TOPS_S4TVIEW.shelfSlots(TOPS_HOMEITEMS.shelfUps(career())) }));
    if (out.shelf1.ups !== 1 || out.shelf1.cap !== 5 || !/5 to 7/.test(out.shelf1.bar || '')) fail.push('shelf upgrade did not add a slot ' + JSON.stringify(out.shelf1));
    // flag off: the legacy sheet and groups
    await boot(base + '?s4=1&homenew=0'); await seed(null); await open();
    out.off = await p.evaluate(() => ({ gp: [...document.querySelectorAll('.s4hs-sh [data-gp]')].map(e => e.textContent), rp: getComputedStyle(document.querySelector('.s4hs-sh [data-tb="rp"]')).display !== 'none' }));
    if (!out.off.gp.includes('Darts') || !out.off.rp) fail.push('flag off: the legacy sheet ' + JSON.stringify(out.off));
  } catch (e) { fail.push('threw: ' + (e && e.message || e).slice(0, 300)); }
  if (pe.length) fail.push('page errors ' + JSON.stringify(pe.slice(0, 3)));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: Customise for the new rooms: Customise + Move, Room and Trophies, tints and glows only, try-on saves nothing, buy once, reset keeps it, flag off is the legacy sheet');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
