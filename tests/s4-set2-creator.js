// S4 older screens set 2 (Engine, behind ?s4=1): the Creator. usage: node tests/s4-set2-creator.js [dir]
//  360x640 and 390x844: the stage shows the player's still render with the highest point 56 px (±8) under the stage top; the name field is
//  on the stage and typing updates That's me's summary; a base pick updates the base line and the summary; the Game tab has the starter
//  darts card and the 4-column double grid, a double pick updates the summary; That's me is on screen; nothing wider than the screen; That's
//  me still starts the game's flow (Jonno's message). ?s4=0: none of it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.png$/.test(u) ? 'image/png' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async (W, H, qs) => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; $('login').hidden = true; showCreator(false); }); await p.waitForTimeout(1500); return { p, ctx }; };
  // the highest opaque row of the shown render, in px from the stage top
  const headTop = p => p.evaluate(() => new Promise(res => { const st = document.querySelector('#creator .cx-stage'), im = document.querySelector('#s4crFig img'); if (!im || !im.src) return res(null);
    const i2 = new Image(); i2.onload = () => { const w = 120, h = Math.round(120 * i2.height / i2.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i2, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let top = 0;
      find: for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { top = y / h; break find; }
      res(Math.round(im.getBoundingClientRect().top - st.getBoundingClientRect().top + top * im.getBoundingClientRect().height)); }; i2.src = im.src; }));
  for (const [W, H] of [[360, 640], [390, 844]]) { const k = W + 'x' + H; const { p, ctx } = await page(W, H, '?s4=1'); const o = out[k] = {};
    for (let i = 0; i < 40 && !(await p.evaluate(() => { const f = document.getElementById('s4crFig'); return !!(f && f.classList.contains('on')); })); i++) await p.waitForTimeout(300);
    o.shaped = await p.evaluate(() => document.getElementById('creator').classList.contains('s4cr')); o.head = await headTop(p);
    if (!o.shaped) fail.push(k + ': not reshaped'); const exp = (await p.evaluate(() => document.getElementById('creator').classList.contains('s4cr2'))) ? 92 : 56; /* creator v2 clears the step chip row */
    if (o.head == null || Math.abs(o.head - exp) > 8) fail.push(k + ': head top ' + o.head + ' expected ' + exp);
    o.nameOnStage = await p.evaluate(() => !!document.querySelector('#creator .cx-stage #cName'));
    await p.evaluate(() => { const i = document.getElementById('cName'); i.value = 'Tama Jr'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(900);
    o.sumName = await p.evaluate(() => document.getElementById('btnCreate').dataset.sum || '');
    if (!o.nameOnStage || !/^Tama Jr/.test(o.sumName)) fail.push(k + ': name ' + JSON.stringify([o.nameOnStage, o.sumName]));
    await p.evaluate(() => document.querySelector('#s3Cre [data-f="base"][data-v="kai"]').click()); await p.waitForTimeout(1200);
    o.base = await p.evaluate(() => [(document.getElementById('s4crBase') || {}).textContent, document.getElementById('btnCreate').dataset.sum]);
    if (!/^Kai/.test(o.base[0] || '') || !/Kai look/.test(o.base[1] || '')) fail.push(k + ': base pick ' + JSON.stringify(o.base));
    await p.evaluate(() => document.querySelector('#cxSteps [data-s="game"]').click()); await p.waitForTimeout(800);
    await p.evaluate(() => { const b = [...document.querySelectorAll('#prefDbl button')].find(x => x.textContent.trim() === 'D20'); b.click(); }); await p.waitForTimeout(600);
    o.game = await p.evaluate(() => { const bs = [...document.querySelectorAll('#prefDbl button')].map(b => Math.round(b.getBoundingClientRect().width)); return { dart: !!document.querySelector('#s4crDart b'), cols: new Set([...document.querySelectorAll('#prefDbl button')].map(b => Math.round(b.getBoundingClientRect().left))).size, w: bs[0], sum: document.getElementById('btnCreate').dataset.sum }; });
    if (!o.game.dart || o.game.cols !== 4 || !/prefers D20/.test(o.game.sum || '')) fail.push(k + ': game tab ' + JSON.stringify(o.game));
    o.btn = await p.evaluate(() => { const r = document.getElementById('btnCreate').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
    o.wide = await p.evaluate(() => [...document.querySelectorAll('#creator *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.s4cr-fig'); }).map(e => e.id || e.className).slice(0, 4));
    if (!o.btn) fail.push(k + ": That's me off screen"); if (o.wide.length) fail.push(k + ': wider than the screen ' + o.wide.join(','));
    await p.evaluate(() => document.getElementById('btnCreate').click()); await p.waitForTimeout(1200);
    o.flow = await p.evaluate(() => ({ msg: !document.getElementById('msg').hidden, name: save.name })); if (!o.flow.msg || o.flow.name !== 'Tama Jr') fail.push(k + ": That's me flow " + JSON.stringify(o.flow));
    if (p._pe.length) fail.push(k + ': page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page(390, 844, '?s4=0'); out.off = await p.evaluate(() => ({ s4cr: document.getElementById('creator').classList.contains('s4cr'), fig: !!document.getElementById('s4crFig') })); if (out.off.s4cr || out.off.fig) fail.push('off: creator reshaped with ?s4=0'); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-set2-creator'); })();
