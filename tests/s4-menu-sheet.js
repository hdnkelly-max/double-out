// Menu sheet ways out (Producer 1 Dec 10:10, Hayden stuck on live 4.93): 390x844 touch. Main menu goes to the title screen (a tap on the row's text
// counts); the sheet closes with the X, a tap on the dimmed area, a swipe down on the handle, Escape and Back (history), and leaves no scrim or extra
// history step behind. usage: node tests/s4-menu-sheet.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.js$/.test(u) ? 'text/javascript' : /\.html$/.test(u) ? 'text/html' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()));
  const st = () => p.evaluate(() => ({ sheet: !!document.getElementById('rbMenuSheet'), scrim: !!document.getElementById('s4rScrim'), x: !!document.querySelector('#rbMenuSheet .s4r-x'), hist: history.length, title: !!document.getElementById('title') && !document.getElementById('title').hidden }));
  const open = async () => { await p.evaluate(() => { const s = document.getElementById('rbMenuSheet'); if (s) s.remove(); }); await p.waitForTimeout(200); await p.tap('#rbMenu'); await p.waitForFunction(() => !!document.querySelector('#rbMenuSheet .s4r-x'), null, { timeout: 5000 }); };
  const shut = async (name, fn) => { await open(); const h0 = (await st()).hist; await fn(); await p.waitForTimeout(500); const s = await st(); out[name] = s;
    if (s.sheet || s.scrim) fail.push(name + ' still open ' + JSON.stringify(s)); };
  await open(); out.open = await st(); if (!out.open.x || !out.open.scrim) fail.push('open ' + JSON.stringify(out.open));
  await shut('x', () => p.tap('#rbMenuSheet .s4r-x'));
  await shut('scrim', () => p.touchscreen.tap(195, 120));
  await shut('escape', () => p.keyboard.press('Escape'));
  await shut('back', () => p.evaluate(() => history.back()));
  await shut('swipe', async () => { const r = await p.evaluate(() => { const b = document.getElementById('rbMenuSheet').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 14 }; });
    const cdp = await ctx.newCDPSession(p); const tp = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r.x, y }] });
    await tp('touchStart', r.y); for (let i = 1; i <= 8; i++) await tp('touchMove', r.y + i * 22); await tp('touchEnd', r.y + 176); });
  await open(); { const r = await p.evaluate(() => { const b = document.getElementById('rbMenuSheet').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 14 }; }); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x, y: r.y + 14 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(500); const s = await st(); out.smallDrag = s; if (!s.sheet) fail.push('a short drag (under the flick distance) should snap back, not close'); }
  { const base0 = (await st()).hist; await open(); await p.tap('#rbMenuSheet .s4r-x'); await p.waitForTimeout(500); const h1 = (await st()).hist; out.hist = [base0, h1]; if (h1 > base0 + 1) fail.push('history grew ' + base0 + '->' + h1); }
  await open(); await p.tap('#rbMenuSheet .s4r-row:has-text("Main menu") b'); await p.waitForTimeout(1500); out.main = await st(); if (!out.main.title || out.main.sheet) fail.push('main menu ' + JSON.stringify(out.main));
  if (pe.length) fail.push('errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out)); console.log(fail.length ? 's4-menu-sheet FAIL\n - ' + fail.join('\n - ') : 'PASS s4-menu-sheet'); await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
