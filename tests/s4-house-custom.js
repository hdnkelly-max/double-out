// House hub small upgrades (tc/s4homeslots.js): the slot renderer + the Customise/Renovation sheet. node tests/s4-house-custom.js [dir]
//  The strip's Upgrade opens the sheet (two tabs; Darts, Decor, Lighting, Displays); a tap previews an item in the room without buying,
//  closing puts the room back; BUY & EQUIP takes the price and shows the bank after; the tour money always stays (an item that would
//  dip into it is off); owned items re-equip free; the room's own takes it off; a stage-locked item is off; the layers draw behind the
//  markers and take no touch; reduced motion = no sparkle; equipped items survive a reload; Escape closes; at 360x640 the room stays
//  visible above the sheet and the buy button is on screen.
//  Items and prices come from the catalogue the hub is running on (Career's TOPS_HOMECAT once tc/homeitems.js is in, else the placeholder),
//  so the test follows Career's prices instead of hard-coding them (src 30 Nov brought Career's catalogue in).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'); const SH = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const ready = () => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_HSLOT, null, { timeout: 240000 });
  await p.goto(base + '?s4=1', { timeout: 180000 }); await ready(); await p.waitForTimeout(1000);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 50; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => window.TOPS_HSLOT.kit() && document.querySelector('#rbApp .s4hs-lay.kit'), null, { timeout: 20000 }); await p.waitForTimeout(500);
  const st = () => p.evaluate(() => { const S = document.querySelector('.s4hs-sh'), c = career(), lay = document.querySelector('#rbApp .s4hs-lay');
    const ok = S && S.querySelector('.hs-ac .ok'); return { open: !!S, bank: c.bank, eq: Object.assign({}, (c.home || {}).equipped || {}), owned: ((c.home || {}).owned || []).slice(), lay: lay ? [...lay.querySelectorAll('[data-sl]')].map(e => e.dataset.sl) : null,
      ok: ok ? { t: (ok.querySelector('b') || ok).textContent.trim(), dis: ok.disabled } : null, af: S ? ((S.querySelector('.af') || {}).textContent || '') : '', hdr: (document.getElementById('rbBank') || {}).textContent || '', fx: !!document.querySelector('.s4hs-it.fx, .s4hs-k.fx, .s4hh-pl.fx'), pv: !!(S && S.querySelector('.hs-ln .pv')) }; });
  const pick = (gp, sl, it) => p.evaluate(([gp, sl, it]) => { const S = document.querySelector('.s4hs-sh'); S.querySelector(`[data-gp="${gp}"]`).click(); if (sl) { const x = S.querySelector(`.sl [data-sl="${sl}"]`); if (x) x.click(); } S.querySelector(`[data-it="${it}"]`).click(); }, [gp, sl, it]);
  const buy = () => p.evaluate(() => document.querySelector('.s4hs-sh [data-buy]').click());
  // the catalogue in play: items by slot, unlocked at stage 1, cheapest first; the tour money as the hub counts it
  const cat = () => p.evaluate(() => { const C = TOPS_HSLOT.catalogue(), c = career(), H = window.TOPS_HOME || {};
    try { const b = c.bank; c.bank = 1e6; (H.repairs ? H.repairs(c) : []).forEach(j => H.repair(c, j.id)); c.bank = b; persist(); TOPS_RB.render(); } catch (e) {}   /* move-in repairs done first: this test is about items (s4-house-repairs-ui covers repairs and Fix + buy) */
    const rs = typeof H.spendCosmetic === 'function' ? (H.spendCosmetic(c) || {}).reserve : TOPS_HOME.reserve(c.circuit);
    const by = sl => C.filter(i => i.slot === sl && i.price > 0 && !i.comes && !i.reward && (i.minStage || 1) <= 1).sort((a, b) => a.price - b.price).map(i => ({ id: i.id, price: i.price }));
    const locked = C.filter(i => i.slot === 'board' && (i.minStage || 1) > 1 && !i.comes).sort((a, b) => a.minStage - b.minStage).map(i => ({ id: i.id, minStage: i.minStage }))[0];
    return { rs: rs || 0, paint: by('paint'), rug: by('rug'), surround: by('surround'), all: C.filter(i => i.price > 0 && (i.minStage || 1) <= 1 && !i.comes && !i.reward).map(i => ({ id: i.id, slot: i.slot, price: i.price })), locked }; });
  const $$ = n => '$' + Math.round(n).toLocaleString('en-NZ'), GP = { paint: 'decor', rug: 'decor', plant_floor: 'decor', plant_shelf: 'decor', deco: 'decor', board: 'darts', surround: 'darts', oche: 'darts', light: 'light', frames: 'display', trophy: 'display' };
  try {
    const K = out.cat = await cat(); const P1 = K.paint[0], P2 = K.paint[1], RS = K.rs;
    const X = K.all.filter(i => i.price > P2.price && GP[i.slot]).sort((a, b) => a.price - b.price)[0];   /* an item the money left after P1 can't reach */
    const BANK = RS + P1.price + P2.price; await p.evaluate(B => { career().bank = B; persist(); }, BANK);
    // open: two tabs, four groups, the Darts slots
    await p.evaluate(() => (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */); await p.waitForTimeout(300);
    o = out.open = await p.evaluate(() => { const S = document.querySelector('.s4hs-sh'); return { tabs: [...S.querySelectorAll('[data-tb]')].map(x => x.textContent), sel: (S.querySelector('[data-tb][aria-selected="true"]') || {}).dataset.tb, groups: [...S.querySelectorAll('[data-gp]')].map(x => x.textContent), slots: [...S.querySelectorAll('.sl [data-sl]')].map(x => x.textContent) }; });
    if (!/^Repairs,Renovate( 🔒)?,Furnish,Move$/.test(o.tabs.join()) || o.sel !== 'cz' || o.groups.join() !== 'Darts,Decor,Lighting,Displays,Big items' || o.slots.join() !== 'Board,Surround,Oche') fail.push('sheet ' + JSON.stringify(o));
    // the room above the sheet, the buy button on screen
    out.geo = await p.evaluate(() => { const r = document.querySelector('#rbApp .s4hh-room').getBoundingClientRect(), bx = document.querySelector('.s4hs-sh .bx').getBoundingClientRect(), ok = document.querySelector('.s4hs-sh .hs-ac .ok').getBoundingClientRect(); return { roomB: Math.round(r.bottom), room60: Math.round(r.top + r.height * .6), sheetT: Math.round(bx.top), okB: Math.round(ok.bottom), H: innerHeight }; });
    if (out.geo.sheetT < out.geo.room60 - 2 || out.geo.okB > out.geo.H) fail.push('sheet covers the room or the button is off screen ' + JSON.stringify(out.geo));
    // preview: nothing bought, the room shows it; closing puts it back
    await pick('decor', 'paint', P1.id); await p.waitForFunction(() => document.querySelector('#rbApp .s4hs-lay [data-sl="paint"]'), null, { timeout: 4000 }).catch(() => {}); let s = out.prev = await st();   /* the paint is drawn on a canvas first */
    if (s.bank !== BANK || s.owned.length || !s.pv || s.lay.indexOf('paint') < 0 || s.ok.t !== `Buy & equip · ${$$(P1.price)}` || s.af.indexOf(`Bank after purchase: ${$$(BANK - P1.price)}`) < 0) fail.push('preview ' + JSON.stringify(s));
    if (SH) await p.screenshot({ path: path.join(SH, 'cz_preview_360.png') });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); s = out.closed = await st(); if (s.open || s.lay.indexOf('paint') >= 0) fail.push('close keeps the preview ' + JSON.stringify(s));
    // markers stay on top and the layers take no touch
    out.touch = await p.evaluate(() => { const m = document.querySelector('#rbApp .s4hh-board .rg').getBoundingClientRect(); const e = document.elementFromPoint((m.left + m.right) / 2, (m.top + m.bottom) / 2); return !!(e && e.closest('.s4hh-mk')); });
    // buy: bank - P1, owned + equipped, the header follows, the sheet stays
    await p.evaluate(() => (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */); await p.waitForTimeout(200); await pick('decor', 'paint', P1.id); await buy(); await p.waitForTimeout(300);
    s = out.bought = await st(); if (s.bank !== BANK - P1.price || s.eq.paint !== P1.id || s.owned.join() !== P1.id || !s.open || s.hdr.indexOf($$(BANK - P1.price)) < 0 || !s.fx || s.ok.t !== 'Currently on') fail.push('buy ' + JSON.stringify(s));
    // the tour money stays: P2 left to spend, so X is off and says how much more
    if (X) { await pick(GP[X.slot], X.slot, X.id); s = out.short = await st(); if (!s.ok.dis || s.ok.t !== `Need ${$$(X.price - P2.price)} more` || !/tour money/.test(s.af)) fail.push('reserve ' + JSON.stringify(s) + ' ' + JSON.stringify(X)); }
    // a second paint, then the first again: owned re-equips free
    await pick('decor', 'paint', P2.id); await buy(); await p.waitForTimeout(200); await pick('decor', 'paint', P1.id); s = out.own = await st();
    if (!/Equip · free/.test(s.ok.t)) fail.push('owned ' + JSON.stringify(s)); await buy(); await p.waitForTimeout(200); s = await st(); if (s.bank !== RS || s.eq.paint !== P1.id) fail.push('re-equip free ' + JSON.stringify(s));
    // the room's own takes it off (you keep it)
    await p.evaluate(() => document.querySelector('.s4hs-sh [data-it=""]').click()); await buy(); await p.waitForTimeout(200); s = out.stock = await st(); if (s.eq.paint || s.owned.indexOf(P1.id) < 0 || s.lay.indexOf('paint') >= 0) fail.push('room’s own ' + JSON.stringify(s));
    // stage-locked: a later board
    await p.evaluate(() => { career().bank = 5000; persist(); }); if (K.locked) { await pick('darts', 'board', K.locked.id); s = out.locked = await st(); if (!s.ok.dis || s.ok.t !== `Unlocks at stage ${K.locked.minStage}`) fail.push('locked ' + JSON.stringify(s)); }
    // reduced motion: an instant swap
    const SU = K.surround[0]; await p.emulateMedia({ reducedMotion: 'reduce' }); await pick('darts', 'surround', SU.id); await buy(); await p.waitForTimeout(200); s = out.rm = await st(); if (s.fx || s.eq.surround !== SU.id) fail.push('reduced motion ' + JSON.stringify(s));
    await p.evaluate(() => { const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-tb="rn"]').click(); }); await p.waitForTimeout(200);
    out.rn = await p.evaluate(() => document.querySelector('.s4hs-sh .bd').textContent.replace(/\s+/g, ' ')); if (!/Stage 2 of 7/.test(out.rn) || !/Renovate · \$\d/.test(out.rn)) fail.push('renovation tab ' + out.rn);
    // renovate: what you bought moves in with you
    await p.evaluate(() => document.querySelector('.s4hs-sh [data-reno]').click()); await p.waitForTimeout(600);
    s = out.moved = await st(); if (s.eq.surround !== SU.id || s.lay.indexOf('surround') < 0 || s.open) fail.push('moved house ' + JSON.stringify(s));
    // a reload keeps it
    await p.reload(); await ready(); await p.waitForTimeout(800); await p.evaluate(() => { $('login').hidden = true; showHub(); document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(1200);
    s = out.reload = await st(); if (s.eq.surround !== SU.id || !s.lay || s.lay.indexOf('surround') < 0) fail.push('reload ' + JSON.stringify(s));
    if (SH) await p.screenshot({ path: path.join(SH, 'cz_room_360.png') });
  } catch (e) { fail.push('threw ' + e.message); }
  if (!out.touch) fail.push('a layer takes the marker’s touch');
  if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-custom'); })();
let o;
