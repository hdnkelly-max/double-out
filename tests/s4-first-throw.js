// S4 first run: the two first-throw prompts (Experience wip/s4/first-run), only in the camera pane, never on the board. usage: node tests/s4-first-throw.js [dir]
//  A new career's first match, your aim, no darts thrown: '↑ Drag the board to aim', a ring on your player and the coach line, all inside
//  the camera pane (#pullArea), the pad's own label hidden meanwhile. A touch on the board fades the chip; a touch on the pad fades the lot.
//  (Fading is CSS: the test reads the state classes.) One dart thrown: 'Aim higher for the big scores'. Two thrown: gone for good, the pad's label back. ?s4=0: none of it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const match = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) p._pe.push(e.message); });   /* a synthetic pointerdown has no live pointer to capture */
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; playNext(); });
    for (let i = 0; i < 120 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done && S.view === 0 && S.cur === 0 && !S.busy)); i++) await p.waitForTimeout(250);
    await p.waitForTimeout(800); return { p, ctx }; };
  const st = p => p.evaluate(() => { const e = document.getElementById('s4Ft'), pa = document.getElementById('pullArea').getBoundingClientRect(); if (!e) return { el: false, pal: getComputedStyle(document.getElementById('paLabel')).visibility };
    const kids = [...e.querySelectorAll('.ch,.rg,.co')].map(k => { const r = k.getBoundingClientRect(); return { k: k.className, o: +getComputedStyle(k).opacity, inPane: r.top >= pa.top - 1 && r.bottom <= pa.bottom + 1 }; });
    return { el: true, cls: e.className, t: e.textContent.replace(/\s+/g, ' ').trim(), kids, pal: getComputedStyle(document.getElementById('paLabel')).visibility }; });
  { const { p, ctx } = await match('?s4=1'); const o = out.on = {};
    o.d1 = await st(p); if (!o.d1.el || !/\bon\b/.test(o.d1.cls) || !/Drag the board to aim/.test(o.d1.t) || !/Hold your player to pull back/.test(o.d1.t) || o.d1.kids.length !== 3 || o.d1.kids.some(k => !k.inPane) || o.d1.pal !== 'hidden') fail.push('dart 1 ' + JSON.stringify(o.d1));
    await p.evaluate(() => { const c = document.querySelector('canvas'); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 195, clientY: 200 })); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 195, clientY: 200 })); }); await p.waitForTimeout(450);
    o.board = await st(p); if (!/f-ch/.test(o.board.cls) || /f-all/.test(o.board.cls)) fail.push('a board touch fades the chip only ' + JSON.stringify(o.board));
    await p.evaluate(() => { save.totThrows = 1; }); for (let i = 0; i < 20; i++) { await p.waitForTimeout(250); const k = await st(p); if (/\bn1\b/.test(k.cls || '') && /Aim higher/.test(k.t)) break; }   /* the prompt checks the count on its own timer (slow CI) */
    o.d2 = await st(p); if (!/\bn1\b/.test(o.d2.cls || '') || !/Aim higher for the big scores/.test(o.d2.t) || o.d2.kids.length !== 1 || !o.d2.kids[0].inPane) fail.push('dart 2 ' + JSON.stringify(o.d2));
    await p.evaluate(() => document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 195, clientY: 560 }))); await p.waitForTimeout(450);
    o.pad = await st(p); if (!/f-all/.test(o.pad.cls) || o.pad.pal !== 'visible') fail.push('a pad touch fades the lot ' + JSON.stringify(o.pad));
    await p.evaluate(() => { document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); save.totThrows = 2; }); for (let i = 0; i < 20; i++) { await p.waitForTimeout(250); const k = await st(p); if (!k.el) break; }   /* its own timer (slow CI) */
    o.gone = await st(p); if (o.gone.el || o.gone.pal !== 'visible') fail.push('after two darts ' + JSON.stringify(o.gone));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await match('?s4=0'); out.off = await st(p); if (out.off.el) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-first-throw'); })();
// ci compare 1796946315
