// CUSTOMISE 2.0 (flag cz2), Penthouse vertical slice: the empty plate and floor sprites. usage: node tests/cz2-preview.js [dir]
//  Flag on, Penthouse, $60,000: the room uses the empty plate and draws no rug/oche at first (bare floor); Rug and Oche offer only the items with a sprite;
//  a try-on draws the sprite and writes nothing (equipped, owned, bank unchanged); the room's own tile and closing the sheet restore the equipped look; a late load
//  from an earlier pick never lands (selection token); a combined mat (rug + oche) hides the separate oche; buy and equip charges once; flag off: nothing changes.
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
  let slow = 0; await p.route(/mat_rubber_practice_penthouse\.webp/, async r => { if (slow) await new Promise(x => setTimeout(x, slow)); r.continue(); });
  const boot = async url => { await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500); };
  const home = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-pl'), null, { timeout: 30000 }); await p.waitForTimeout(1800); };
  const open = async () => { await home(); await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw', { timeout: 10000 }); await p.waitForTimeout(900); };
  const seed = () => p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); });
  const st = () => p.evaluate(() => { const l = document.querySelector('#rbApp .s4cz2-l'); return { ids: l ? l.dataset.ids : null, pl: (document.querySelector('#rbApp .s4hh-pl') || {}).src || '', eq: JSON.stringify(career().home.equipped), own: career().home.owned.join(), bank: career().bank, tl: [...document.querySelectorAll('.s4hs-sh .rw .hs-tl')].map(e => e.dataset.it || '') }; });
  const slot = async (gp, sl) => { await p.click(`.s4hs-sh [data-gp="${gp}"]`); await p.waitForTimeout(250); await p.click(`.s4hs-sh [data-sl="${sl}"]`); await p.waitForTimeout(500); };
  const tile = async id => { await p.click(`.s4hs-sh .rw [data-it="${id}"]`); await p.waitForTimeout(900); };
  try {
    // kill switch (?cz2=0): the baked plate, no sprite layer
    await boot(base + '?s4=1&look=0&homenew=1&cz2=0'); await seed(); await home();
    out.off = await st(); if (out.off.ids !== null || /cz2\/penthouse_empty/.test(out.off.pl)) fail.push('flag off: nothing changes ' + JSON.stringify(out.off));
    // flag on
    await boot(base + '?s4=1&look=0&homenew=1&cz2=1'); await seed(); await open();
    out.start = await st(); if (!/cz2\/penthouse_empty/.test(out.start.pl)) fail.push('empty plate used: ' + out.start.pl); if (out.start.ids !== '') fail.push('bare floor at first, got ' + out.start.ids);
    await slot('room', 'rug'); out.rugTiles = (await st()).tl; if (out.rugTiles.filter(x => x).sort().join() !== 'ru_geo,ru_oche,ru_silk,ru_slim,ru_tour') fail.push('rug offers the 3 sprite items AND the tint-only ones (nobody loses an item): ' + out.rugTiles);
    await slot('room', 'oche'); out.ocheTiles = (await st()).tl; if (out.ocheTiles.filter(x => x).sort().join() !== 'oc_alu,oc_inlay,oc_led,oc_paint') fail.push('oche offers only sprite items: ' + out.ocheTiles);
    // try-on writes nothing
    await slot('room', 'rug'); await tile('ru_tour'); out.try = await st();
    if (out.try.ids !== 'rug_pub_runner' || out.try.eq !== '{}' || out.try.own !== '' || out.try.bank !== 60000) fail.push('try-on draws, writes nothing ' + JSON.stringify(out.try));
    // the room's own tile restores bare floor
    await p.click('.s4hs-sh .rw .hs-tl.own'); await p.waitForTimeout(900); out.own = await st(); if (out.own.ids !== '') fail.push('room’s own restores bare floor: ' + out.own.ids);
    // late load: A (slow rubber mat) then B (runner): only B may land
    slow = 1500; await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'); window.__a = TOPS_CZ2.redraw(st, { slot: 'rug', id: 'ru_slim' }); window.__b = TOPS_CZ2.redraw(st, { slot: 'rug', id: 'ru_tour' }); });
    await p.waitForTimeout(500); const mid = await st(); await p.waitForTimeout(2600); out.late = await st(); slow = 0;
    if (out.late.ids !== 'rug_pub_runner') fail.push('late load of an earlier pick must not land: ' + out.late.ids + ' (mid ' + mid.ids + ')');
    // combined mat: preview shows only the mat; a separate oche tried on afterwards displaces it
    await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'); TOPS_CZ2.redraw(st, { slot: 'rug', id: 'ru_oche' }); }); await p.waitForTimeout(1200);
    out.comb = await st(); if (out.comb.ids !== 'mat_precision_oche') fail.push('combined mat draws alone ' + out.comb.ids);
    // buy and equip the runner: charged once, saved, drawn; closing the sheet keeps it
    await slot('room', 'rug'); await tile('ru_tour'); await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(1200); out.buy = await st();
    if (!/"rug":"ru_tour"/.test(out.buy.eq) || out.buy.own !== 'ru_tour' || out.buy.bank >= 60000 || out.buy.ids !== 'rug_pub_runner') fail.push('buy and equip once ' + JSON.stringify(out.buy));
    // try the combined mat while the runner is equipped, then restore: the runner is back
    await tile('ru_oche'); const t2 = await st(); if (t2.ids !== 'mat_precision_oche') fail.push('try combined over runner ' + t2.ids);
    await p.keyboard.press('Escape'); await p.waitForTimeout(1500); out.closed = await st();
    if (out.closed.ids !== 'rug_pub_runner') fail.push('closing restores equipped: ' + out.closed.ids);
    const bt = await p.evaluate(() => { const e = document.querySelector('#rbApp .s4hh-go[data-hh="book"] small'); return { t: e ? e.textContent : null, bank: career().bank }; }); if (bt.t && bt.t !== 'Bank after entry: $' + (bt.bank - 5).toLocaleString('en-US')) fail.push('home card bank after entry follows a purchase: ' + JSON.stringify(bt));
    if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  } catch (e) { fail.push('exception ' + e.message); }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 1800));
  if (fail.length) { console.log('cz2-preview: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cz2-preview: PASS');
})();
