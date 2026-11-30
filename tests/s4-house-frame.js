// Customise sheet frames the slot being edited (Hayden 18:30, live 4.56: "I can't see the rug because I can't see the floor").
//  node tests/s4-house-frame.js [dir]. At 390x700 (the sheet over the room's floor, as on his iPhone) and 375x667:
//   - floor slots (rug, oche, floor plant): the slot's band is inside the room's part left above the sheet; wall slots (board, card frames):
//     same; the plate still covers that window (no gaps)
//   - the player and the tap markers fade out while customising, and come back (with the room's own pan) on close
//   - one chip row (the open group's slots inline), the preview line shows the item's name only
//   - a save named 'You' takes the signed-in account's first name (header follows); a typed name is never touched
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const [W, H] of [[390, 700], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4NAME, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 3000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hs-lay.kit'), null, { timeout: 20000 }); await p.waitForTimeout(1200);
    const pan0 = await p.evaluate(() => document.querySelector('#rbApp .s4hh-stage').style.getPropertyValue('--hs-pan'));
    await p.evaluate(() => (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */); await p.waitForTimeout(700);
    const look = sl => p.evaluate(sl => { const room = document.querySelector('#rbApp .s4hh-room'), R = room.getBoundingClientRect(), bx = document.querySelector('.s4hs-sh .bx').getBoundingClientRect(), pl = document.querySelector('#rbApp .s4hh-pl').getBoundingClientRect();
      const K = TOPS_HSLOT.kit(), st = K.stages[3], y = { rug: st.rug.y, oche: st.oche.y, plant_floor: st.plant_floor.y - .1, board: st.board.y, cards: (Math.min(...st.cards.rows) + Math.max(...st.cards.rows)) / 2 }[sl], py = pl.top + y * pl.height;
      const me = getComputedStyle(document.querySelector('#rbApp .s4hh-me')).opacity, mk = getComputedStyle(document.querySelector('#rbApp .s4hh-mk')).opacity;
      return { win: [Math.round(Math.max(R.top, 0)), Math.round(Math.min(R.bottom, bx.top))], py: Math.round(py), plate: [Math.round(pl.top), Math.round(pl.bottom), Math.round(pl.left), Math.round(pl.right)], room: [Math.round(R.left), Math.round(R.right)], me: +me, mk: +mk, sheetT: Math.round(bx.top), roomB: Math.round(R.bottom) }; }, sl);
    const pick = (g, sl) => p.evaluate(([g, sl]) => { const S = document.querySelector('.s4hs-sh'); S.querySelector(`[data-gp="${g}"]`).click(); const x = S.querySelector(`.sl [data-sl="${sl}"]`); if (x) x.click(); }, [g, sl]);
    const o = out[W] = {};
    for (const [g, sl] of [['decor', 'rug'], ['darts', 'oche'], ['decor', 'plant_floor'], ['darts', 'board'], ['display', 'cards']]) {
      await pick(g, sl); await p.waitForTimeout(700); const L = o[sl] = await look(sl); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '_' + W + '_' + sl + '.png' });
      if (L.py < L.win[0] + 4 || L.py > L.win[1] - 4) fail.push(`${W} ${sl}: the slot (y ${L.py}) is outside the room left above the sheet ${JSON.stringify(L.win)}`);
      if (L.plate[0] > L.win[0] + 1 || L.plate[1] < L.win[1] - 1 || L.plate[2] > L.room[0] + 1 || L.plate[3] < L.room[1] - 1) fail.push(`${W} ${sl}: the plate leaves a gap ${JSON.stringify(L)}`);
      if (L.me > .01 || L.mk > .01) fail.push(`${W} ${sl}: player/markers still showing ${L.me}/${L.mk}`); }
    o.sheetOverFloor = o.rug.sheetT < o.rug.roomB;
    // fast switching settles on the last pick; a resize while open re-frames; markers are out of the focus order
    await pick('decor', 'rug'); await pick('darts', 'board'); await pick('decor', 'rug'); await p.waitForTimeout(700); o.fast = await look('rug'); if (o.fast.py < o.fast.win[0] + 4 || o.fast.py > o.fast.win[1] - 4) fail.push(`${W} rug -> board -> rug ${JSON.stringify(o.fast)}`);
    o.inert = await p.evaluate(() => [...document.querySelectorAll('#rbApp .s4hh-mk')].every(m => m.inert)); if (!o.inert) fail.push(W + ' markers not inert while customising');
    await p.setViewportSize({ width: W, height: H - 60 }); await p.waitForTimeout(900); o.resized = await look('rug'); if (o.resized.py < o.resized.win[0] + 4 || o.resized.py > o.resized.win[1] - 4 || o.resized.plate[1] < o.resized.win[1] - 1) fail.push(`${W} resize while open ${JSON.stringify(o.resized)}`);
    await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(700);   // the case Hayden hit: the sheet covers the bottom of the room
    o.ui = await p.evaluate(async () => { const S = document.querySelector('.s4hs-sh'); const rows = S.querySelectorAll('.bd > .gp, .bd > .sl').length; S.querySelector('[data-gp="decor"]').click(); const sl = S.querySelector('.sl [data-sl="rug"]'); sl && sl.click();
      const t = [...S.querySelectorAll('.hs-tl[data-it]')].find(x => x.dataset.it); t && t.click(); await new Promise(r => setTimeout(r, 200)); const ln = S.querySelector('.hs-ln'); return { rows, pvl: !!(ln && ln.classList.contains('pvl')), small: !!(ln && ln.querySelector('small')), txt: ln && ln.textContent.trim() }; });
    if (o.ui.rows !== 1 || !o.ui.pvl || o.ui.small) fail.push(`${W} sheet rows / preview line ${JSON.stringify(o.ui)}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    o.closed = await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'); return { cz: document.querySelector('#rbApp .s4hh-room').classList.contains('cz'), cy: st.style.getPropertyValue('--hs-cy'), zs: st.style.getPropertyValue('--hs-cz'), pan: st.style.getPropertyValue('--hs-pan'), me: +getComputedStyle(document.querySelector('#rbApp .s4hh-me')).opacity }; });
    if (o.closed.cz || o.closed.cy || o.closed.zs || o.closed.pan !== pan0 || o.closed.me < .99) fail.push(`${W} close: room not back ${JSON.stringify(o.closed)} (pan was ${pan0})`);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '_' + W + '_closed.png' });
    if (W === 390) {   // the name, at the source
      o.name = await p.evaluate(() => { const keep = window.netUserName, ku = NET.user, kc = save.cloudUser; window.netUserName = () => 'Hayden';
        save.name = 'You'; delete save.s4nameFrom; NET.user = null; const none = TOPS_S4NAME.adopt(); const n0 = save.name;   /* not signed in: nothing */
        NET.user = { id: 'u1' }; save.cloudUser = { id: 'u2', name: 'Other' }; TOPS_S4NAME.adopt(); const other = save.name;     /* another account's save: nothing */
        save.cloudUser = { id: 'u1', name: 'Hayden' }; TOPS_S4NAME.adopt(); TOPS_RB.render(); const h1 = (document.getElementById('rbName') || {}).textContent;
        save.name = 'You'; TOPS_S4NAME.adopt(); const again = save.name;                                                           /* renamed to You afterwards: taken again (Producer 20:03, Experience: no once-only guard, YOU never comes back) */
        save.name = 'Kelz'; delete save.s4nameFrom; TOPS_S4NAME.adopt(); const typed = save.name;
        window.netUserName = keep; NET.user = ku; save.cloudUser = kc; return { n0, other, name: h1, again, typed }; });
      if (o.name.n0 !== 'You' || o.name.other !== 'You' || o.name.name !== 'Hayden' || o.name.again !== 'Hayden' || o.name.typed !== 'Kelz') fail.push('name ' + JSON.stringify(o.name)); }
    if (pe.length) fail.push(W + ' page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-frame');
})();
