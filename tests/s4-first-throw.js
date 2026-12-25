// S4 first run: the two first-throw prompts (Experience wip/s4/first-run), only in the camera pane, never on the board. usage: node tests/s4-first-throw.js [dir]
//  24 Dec (look-hud): rewritten to the coach as it has been since 8 Dec (tc/s4first.js: aim until you have done it 3 times, then pull until 3 throws, then gone).
//  The old checks (two chips at once, 'Aim higher', gone after two darts) had failed since then. A new career's first match, your aim, no darts thrown: one line,
//  'Drag the board to aim', in the dock (never on the board or on a person), the pad's own label hidden meanwhile; three drags later 'Hold your player to pull back'
//  with its frame inside the camera pane; a finger on the pad gives the label back; three throws later it is gone for good. ?s4=0: none of it.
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
    await p.evaluate(() => { if (S.bull) { S.bull = null; S.cur = 0; S.busy = false; startTurn(); } });   /* the coach starts with your first visit: at the bull the line says 'Nearest the bull throws first' (24 Dec) */
    await p.waitForTimeout(800); return { p, ctx }; };
  const st = p => p.evaluate(() => { const e = document.getElementById('s4Ft'), pa = document.getElementById('pullArea').getBoundingClientRect(); if (!e) return { el: false, pal: getComputedStyle(document.getElementById('paLabel')).visibility };
    const box = q => { const k = e.querySelector(q); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    return { el: true, cls: e.className, t: e.textContent.replace(/\s+/g, ' ').trim(), pk: box('.pk'), rg: box('.rg'), pane: [pa.top, pa.bottom].map(Math.round), pal: getComputedStyle(document.getElementById('paLabel')).visibility }; });
  { const { p, ctx } = await match('?s4=1'); const o = out.on = {}, until = async t => { for (let i = 0; i < 24; i++) { if (t(await st(p))) break; await p.waitForTimeout(250); } return st(p); };   /* the coach looks 5 times a second (slow CI: poll) */
    const inDock = k => k.pk && k.pk[1] >= k.pane[1] - 1 && k.pk[0] >= 0 && k.pk[2] <= 390;
    o.d1 = await until(k => /Drag the board/.test(k.t) && inDock(k) && k.pal === 'hidden');   /* the line shows once the pad is ready for you */ if (!/\bon\b/.test(o.d1.cls) || !/Drag the board to aim/.test(o.d1.t) || /Hold your player/.test(o.d1.t) || !inDock(o.d1) || o.d1.pal !== 'hidden') fail.push('aim first ' + JSON.stringify(o.d1));
    for (let n = 0; n < 3; n++) { await p.evaluate(() => { const c = document.querySelector('canvas'), ev = (t, y) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, clientX: 195, clientY: y })); ev('pointerdown', 200); ev('pointermove', 215); ev('pointermove', 232); ev('pointerup', 232); }); await p.waitForTimeout(500); if (n === 0) { o.one = await st(p); if (!/Drag the board to aim/.test(o.one.t || '')) fail.push('one drag is not enough ' + JSON.stringify(o.one)); } }
    o.pull = await until(k => /Hold your player/.test(k.t)); if (!/Hold your player to pull back/.test(o.pull.t || '') || /Drag the board/.test(o.pull.t) || !inDock(o.pull) || !o.pull.rg || o.pull.rg[1] < o.pull.pane[0] - 11 || o.pull.rg[3] > o.pull.pane[1] + 11 /* the pad is the player's pane less 10 px a side; the corners mark the pane */) fail.push('then the pull ' + JSON.stringify(o.pull));
    const pad = t => p.evaluate(t => document.getElementById('pullArea').dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, clientX: 195, clientY: 560 })), t);
    await pad('pointerdown'); await p.waitForTimeout(120); o.pad = await st(p); if (o.pad.pal !== 'visible') fail.push('a finger on the pad gives the label back ' + JSON.stringify(o.pad)); await pad('pointerup');
    for (let n = 0; n < 3; n++) { await p.waitForTimeout(300); await pad('pointerdown'); await p.waitForTimeout(60); await pad('pointerup'); await p.evaluate(() => { save.totThrows = (save.totThrows || 0) + 1; }); await p.waitForTimeout(2000); }
    o.gone = await until(k => !k.el); if (o.gone.el || o.gone.pal !== 'visible') fail.push('three throws later it is gone ' + JSON.stringify(o.gone));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await match('?s4=0'); out.off = await st(p); if (out.off.el) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-first-throw'); })();
