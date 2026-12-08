// S4 first run: the two tutorial pills (tc/s4first.js section 5, redesigned 8 Dec after ChatGPT 8.2), one at a time on the bottom edge of the board pane. usage: node tests/s4-first-throw.js [dir]
//  Rewritten 9 Dec (Career): the old test still expected the pre-8-Dec design (a coach chip + ring + 'Aim higher' driven by save.totThrows < 2, classes n1/f-ch/f-all), which the game replaced: it failed on plain src for that reason, the game is right.
//  NOW: phase 'aim' ('Drag the board to aim', '3 to go'): a drag of more than 16 px on the board counts one; 3 counts and it moves on. Phase 'pull' ('Hold your player to pull back', with the ring): a hold on the pad that ends in a throw counts one (checked 1.8 s later); 3 counts and it is gone for good.
//  A touch on the pad hides the pill meanwhile (body.s4ft-on off, the pad's own label back), 0.4 s after release it returns. ?s4=0: none of it. Counters live in tops_ft_aim / tops_ft_pull.
//  (the next lines are the old header)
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
  const st = p => p.evaluate(() => { const e = document.getElementById('s4Ft'), pa = document.getElementById('pullArea').getBoundingClientRect(), pal = getComputedStyle(document.getElementById('paLabel')).visibility, on = document.body.classList.contains('s4ft-on'), ls = k => +localStorage.getItem(k) || 0, cnt = { aim: ls('tops_ft_aim'), pull: ls('tops_ft_pull') };
    if (!e) return { el: false, pal, on, cnt }; const pk = e.querySelector('.pk'), r = pk && pk.getBoundingClientRect();
    return { el: true, cls: e.className, t: e.textContent.replace(/\s+/g, ' ').trim(), ring: !!e.querySelector('.rg'), on, pal, cnt, shown: getComputedStyle(e).display !== 'none', inView: !!r && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= pa.top + 1 }; });
  const drag = p => p.evaluate(() => { const c = document.querySelector('canvas'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y })); ev('pointerdown', 195, 200); ev('pointermove', 195, 230); ev('pointerup', 195, 230); });
  const hold = (p, thrown) => p.evaluate(thrown => { const a = document.getElementById('pullArea'), ev = (t, y) => a.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: 195, clientY: y })); ev('pointerdown', 560); if (thrown) save.totThrows = (save.totThrows || 0) + 1; ev('pointerup', 560); }, thrown);
  const until = async (p, f, n = 24) => { let o; for (let i = 0; i < n; i++) { o = await st(p); if (f(o)) return o; await p.waitForTimeout(250); } return o; };
  { const { p, ctx } = await match('?s4=1'); const o = out.on = {};
    o.a1 = await until(p, k => k.el && /\baim\b/.test(k.cls || ''));
    if (!o.a1.el || !/\bon\b/.test(o.a1.cls) || !/Drag the board to aim/.test(o.a1.t) || !/3 to go/.test(o.a1.t) || o.a1.ring || !o.a1.on || !o.a1.inView || o.a1.pal !== 'hidden') fail.push('aim pill, 3 to go, above the pad, the pad label hidden ' + JSON.stringify(o.a1));
    await p.evaluate(() => { const c = document.querySelector('canvas'); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 195, clientY: 200 })); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 195, clientY: 200 })); }); await p.waitForTimeout(500);
    o.tap = await st(p); if (o.tap.cnt.aim !== 0 || !/3 to go/.test(o.tap.t)) fail.push('a tap on the board is not a drag: it does not count ' + JSON.stringify(o.tap));
    await drag(p); o.a2 = await until(p, k => /2 to go/.test(k.t || '')); if (!/2 to go/.test(o.a2.t || '') || o.a2.cnt.aim !== 1) fail.push('one drag counts: 2 to go ' + JSON.stringify(o.a2));
    await p.evaluate(() => document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 195, clientY: 560 }))); await p.waitForTimeout(300);
    o.pad = await st(p); if (o.pad.on || o.pad.pal !== 'visible') fail.push('a touch on the pad hides the pill and brings the pad label back ' + JSON.stringify(o.pad));
    await p.evaluate(() => document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 195, clientY: 560 }))); o.back = await until(p, k => k.on, 12); if (!o.back.on) fail.push('the pill comes back after the touch ' + JSON.stringify(o.back));
    await drag(p); await drag(p); o.pull = await until(p, k => /pull/.test(k.cls || '')); if (!/pull/.test(o.pull.cls || '') || !/Hold your player to pull back/.test(o.pull.t) || !/3 to go/.test(o.pull.t) || !o.pull.ring || o.pull.cnt.aim !== 3 || !o.pull.inView) fail.push('three drags move on to the pull-back pill with its ring ' + JSON.stringify(o.pull));
    await hold(p, false); await p.waitForTimeout(2300); o.noThrow = await st(p); if (o.noThrow.cnt.pull !== 0) fail.push('a hold that does not end in a throw does not count ' + JSON.stringify(o.noThrow));
    for (let i = 0; i < 3; i++) { await hold(p, true); await p.waitForTimeout(2300); } o.gone = await until(p, k => !k.el, 20);
    if (o.gone.el || o.gone.cnt.pull !== 3 || o.gone.pal !== 'visible') fail.push('three holds that end in a throw: the pill is gone for good, the pad label is back ' + JSON.stringify(o.gone));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await match('?s4=0'); out.off = await st(p); if (out.off.el) fail.push('?s4=0: none of it ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-first-throw'); })();
